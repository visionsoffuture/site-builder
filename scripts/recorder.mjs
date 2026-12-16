import { spawn, execFile } from 'node:child_process';
import { availableParallelism, homedir, tmpdir } from 'node:os';
import { promisify } from 'node:util';
import { randomUUID } from 'node:crypto';
import { mkdir, mkdtemp, rm, copyFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import ffmpeg from '@ffmpeg-installer/ffmpeg';
import { SITES } from '../src/sites/registry.js';
import { dimensions, modes, rates, sizes, speeds, sceneURL } from '../src/stage/formats.js';

const binary = process.env.FFMPEG_BINARY || ffmpeg.path;
const output = join(homedir(), process.platform === 'darwin' ? 'Movies' : 'Videos', 'Site Builder');
const run = promisify(execFile);

// Adapted from visionsoffuture/4k-recorder v7.2 capture.py: encoder_args and detect_encoders.
// The source here is the isolated browser stage, so no desktop or microphone permission is required.
export function encoderArgs(enc, kbps) {
  const b = kbps + 'k', buffer = ['-maxrate', b, '-bufsize', kbps*2 + 'k'];
  const codec = ['-c:v',enc];
  if (enc.endsWith('_videotoolbox')) return [...codec,'-realtime','1','-b:v',b];
  if (enc.endsWith('_nvenc')) return [...codec,'-preset','p4','-rc','cbr','-b:v',b,...buffer];
  if (enc.endsWith('_amf')) return [...codec,'-quality','balanced','-rc','cbr','-b:v',b,...buffer];
  if (enc.endsWith('_qsv')) return [...codec,'-preset','medium','-b:v',b,'-maxrate',b];
  return ['-c:v','libx264','-preset','ultrafast','-tune','zerolatency','-threads:v',
    String(Math.max(1,Math.min(6,availableParallelism()-2))),'-crf','19',...buffer];
}

async function detectEncoder({width,height}, kbps) {
  const candidates = process.platform === 'darwin' ? ['h264_videotoolbox'] : ['h264_nvenc','h264_amf','h264_qsv'];
  for (const name of candidates) {
    try {
      await run(binary,['-v','error','-f','lavfi','-i','color=s='+width+'x'+height,
        '-frames:v','2',...encoderArgs(name,kbps),'-f','null','-'],{windowsHide:true,timeout:6000});
      return name;
    } catch { /* The next candidate can work even if this GPU is not available. */ }
  }
  return 'libx264';
}

export async function launchBrowser() {
  for (const channel of process.platform === 'win32' ? ['msedge','chrome',undefined] : ['chrome','msedge',undefined]) {
    try { return await chromium.launch({channel,headless:true}); } catch { /* Try the next installed browser. */ }
  }
  throw Error('Install Chrome or Edge, or run npx playwright-core install chromium.');
}

function valid(o) {
  return o && Object.hasOwn(modes,o.mode) && typeof o.mode==='string'
    && SITES.some(s => s.id===o.site && (o.mode!=='crowd' || s.crowd))
    && sizes.includes(o.size) && rates.includes(o.fps) && speeds.includes(o.speed)
    && Number.isInteger(o.kbps) && o.kbps>=2000 && o.kbps<=100000
    && typeof o.hud==='boolean' && ['auto','cpu'].includes(o.encoder);
}

async function record(origin, config, report, signal) {
  const {site,mode,size,fps,kbps} = config;
  const dim = dimensions(mode,size);
  const {width,height,viewport,scale} = dim;
  const temp = await mkdtemp(join(tmpdir(),'site-builder-'));
  let browser, proc, exit, log = '';
  function cancel() {
    proc?.kill();
    browser?.close().catch(()=>{});
  }
  signal.addEventListener('abort',cancel,{once:true});
  try {
    await mkdir(output,{recursive:true});
    const encoder = config.encoder==='cpu' ? 'libx264' : await detectEncoder(dim,kbps);
    signal.throwIfAborted();
    browser = await launchBrowser();
    signal.throwIfAborted();
    const page = await browser.newPage({viewport,deviceScaleFactor:scale});
    await page.goto(origin+sceneURL(config,true),{waitUntil:'load'});
    const frame = mode==='device' ? page.frames().find(f=>f.url().includes('/phone/')) : page.mainFrame();
    if (!frame) throw Error('App preview did not load.');
    await frame.waitForFunction(()=>!!window.__renderFrame);
    await page.evaluate(()=>document.fonts.ready.then(()=>true));
    const duration = await frame.evaluate(()=>window.__builder.duration()/window.__builder.timeScale());
    const total = Math.ceil((duration+.95)*fps);
    const raw = join(temp,'video.mkv');
    const name = [site,mode,width+'x'+height,fps+'fps',Date.now()].join('-')+'.mp4';
    const file = join(output,name);
    signal.throwIfAborted();
    proc = spawn(binary,['-v','error','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','pipe:0',
      '-an','-vf','scale='+width+':'+height+':flags=lanczos,setsar=1,format=yuv420p',
      ...encoderArgs(encoder,kbps),raw],{windowsHide:true,stdio:['pipe','ignore','pipe']});
    proc.stderr.on('data',chunk=>{log=(log+chunk).slice(-600)});
    proc.stdin.on('error',()=>{}); // Errors are reported with the encoder's exit status.
    exit = new Promise(resolve=>{
      proc.on('error',e=>{log=e.message;resolve(-1)});
      proc.on('close',resolve);
    });
    const client = await page.context().newCDPSession(page);
    const failure = () => Error(log || 'Encoding failed. Try CPU or lower resolution.');
    for (let i=0;i<total;i++) {
      signal.throwIfAborted();
      if (i%5===0) report({frame:i,total,encoder});
      await frame.evaluate(t=>window.__renderFrame(t),i/fps);
      const {data} = await client.send('Page.captureScreenshot',{format:'jpeg',quality:96,fromSurface:true});
      if (!proc.stdin.writable) throw failure();
      await new Promise((resolve,reject) => {
        proc.stdin.write(Buffer.from(data,'base64'),err=>err ? reject(failure()) : resolve());
      });
    }
    proc.stdin.end();
    if (await exit !== 0) throw failure();
    signal.throwIfAborted();
    report({frame:total,total,encoder});
    // Preserve the MKV if MP4 remux fails, like 4K Screen Recorder.
    try {
      await run(binary,['-v','error','-i',raw,'-c','copy','-movflags','+faststart',file],{windowsHide:true,signal});
    } catch (err) {
      if (signal.aborted) {await rm(file,{force:true}); throw err}
      const backup = file.replace(/\.mp4$/,'.mkv');
      await copyFile(raw,backup);
      await rm(file,{force:true});
      throw Error('MP4 conversion failed. MKV saved at '+backup);
    }
    return {file,name};
  } finally {
    signal.removeEventListener('abort',cancel);
    if (proc && proc.exitCode===null) proc.kill();
    await exit;
    await browser?.close();
    await rm(temp,{recursive:true,force:true});
  }
}

// Only the loopback Vite server exposes recording. The client cannot supply a path, URL or command.
function attach(server) {
  let busy = false;
  const videos = new Map();
  server.middlewares.use('/__recorder',async (req,res)=>{
    const {remoteAddress:ip,localPort:port} = req.socket;
    const host = req.headers.host;
    if (!['::1','127.0.0.1','::ffff:127.0.0.1'].includes(ip)
        || !['localhost','127.0.0.1','[::1]'].some(h=>host===h+':'+port)) {
      res.writeHead(403).end(); return;
    }
    if (req.method==='GET' && videos.has(req.url)) {
      const {file,name}=videos.get(req.url);
      const {createReadStream}=await import('node:fs');
      res.setHeader('Content-Disposition','attachment; filename="'+name+'"');
      res.setHeader('Content-Type','video/mp4');
      createReadStream(file).on('error',()=>res.destroy()).pipe(res);
      return;
    }
    const origin = 'http://'+host;
    if (req.method!=='POST' || req.headers.origin!==origin || req.headers['content-type']!=='application/json') {
      res.writeHead(403).end(); return;
    }
    let config;
    try {
      let body='';
      for await (const chunk of req) {
        body+=chunk;
        if (body.length>1024) throw Error();
      }
      config=JSON.parse(body);
      if (!valid(config)) throw Error();
    } catch {res.writeHead(400).end('Invalid recording options.'); return}
    if (busy) {res.writeHead(409).end('Another export is in progress.'); return}
    busy=true;
    const controller = new AbortController();
    res.on('close',()=>controller.abort());
    res.writeHead(200,{'Content-Type':'application/x-ndjson','Cache-Control':'no-store'});
    const report = data => res.write(JSON.stringify(data)+'\n');
    report({preparing:true});
    try {
      const video = await record(origin,config,report,controller.signal);
      const key = '/'+randomUUID();
      videos.set(key,video);
      if (videos.size>12) videos.delete(videos.keys().next().value);
      report({file:video.file,url:'/__recorder'+key});
    } catch (e) {
      if (!controller.signal.aborted) report({error:e.message});
    } finally {
      busy=false;
      res.end();
    }
  });
}
export const recorder = {name:'local-4k-recorder',configureServer:attach,configurePreviewServer:attach};
