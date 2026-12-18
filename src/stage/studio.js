import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import '@fontsource/jetbrains-mono/400.css';
import './studio.css';
import { SITES } from '../sites/registry.js';
import { presets, modes, rates, sizes, speeds, dimensions, sceneURL } from './formats.js';

const ui = Object.fromEntries([...document.querySelectorAll('[id]')].map(el=>[el.id,el]));
const query = new URLSearchParams(location.search);
const form = document.querySelector('form');
const canvas = document.querySelector('.canvas');
const fill = (select, entries) => select.replaceChildren(...entries.map(([v,label])=>new Option(label,v)));
fill(ui.mode,Object.entries(modes));
fill(ui.site,SITES.map(s=>[s.id,s.name]));
fill(ui.speed,speeds.map(s=>[s,s+'×']));
fill(ui.fps,rates.map(f=>[f,f+' fps']));
fill(ui.preset,[...Object.entries(presets).map(([k,[name,h,f]])=>[k,name+' · '+h+'p / '+f+' fps']),['custom','Custom']]);
ui.mode.value = Object.hasOwn(modes,query.get('mode')) ? query.get('mode') : 'desktop';
ui.site.value = SITES.find(s=>s.id===query.get('site'))?.id || 'noir';
ui.speed.value = speeds.includes(+query.get('speed')) ? query.get('speed') : '1';
ui.preset.value = 'daily';
const sides = {app:['top','bottom'], device:['left','right']};
const position = {app:'top', device:'left'};
const requested = query.get('codePosition');
if (sides[ui.mode.value]?.includes(requested)) position[ui.mode.value] = requested;
const positionButtons = [...ui.placement.querySelectorAll('button')];

function config() {
  return {site:ui.site.value, mode:ui.mode.value, speed:+ui.speed.value, hud:ui.hud.checked,
    codePosition:position[ui.mode.value],
    size:+ui.size.value, fps:+ui.fps.value, kbps:Math.round(+ui.bitrate.value*1000), encoder:ui.encoder.value};
}
function summary() {
  const {mode,size,fps} = config();
  const {width,height} = dimensions(mode,size);
  ui.summary.textContent = width+' × '+height+'  ·  '+fps+' fps  ·  '+(width>height?'16:9':'9:16');
}
function preset() {
  const p = presets[ui.preset.value];
  if (p) {
    ui.size.value = p[1];
    ui.fps.value = p[2];
    ui.bitrate.value = p[3]/1000;
  }
  summary();
}
function layout() {
  const {mode,size} = config();
  for (const [i,opt] of [...ui.site.options].entries()) opt.disabled = mode==='crowd' && !SITES[i].crowd;
  if (ui.site.selectedOptions[0]?.disabled) ui.site.value = 'noir';
  fill(ui.size,sizes.map(n=>{
    const {width,height} = dimensions(mode,n);
    return [n,width+' × '+height];
  }));
  ui.size.value = size || 1080;
  ui.hud.checked = true;
  ui.back.href = '/?v='+({app:'phone',device:'phone',desktop:'web'}[mode]||mode);
  summary();
}
function fit() {
  const {viewport:{width,height}} = dimensions(ui.mode.value,1080);
  const scale = Math.min((canvas.clientWidth-28)/width,(canvas.clientHeight-28)/height);
  Object.assign(ui.view.style,{width:width+'px',height:height+'px',transform:'scale('+scale+') translate(-50%, -50%)'});
}
function syncControls(opts) {
  const {mode,site,speed,codePosition,hud} = opts;
  const params = new URLSearchParams({mode,site,speed});
  ui.placement.hidden = !hud || !codePosition;
  if (codePosition) {
    params.set('codePosition',codePosition);
    if (!hud) params.set('hud','0');
    positionButtons.forEach((button,i) => {
      const side = sides[mode][i];
      button.dataset.side = side;
      button.textContent = side[0].toUpperCase()+side.slice(1);
      button.setAttribute('aria-pressed',String(side===codePosition));
    });
  }
  history.replaceState(null,'','?'+params);
  ui.open.href = opts.mode==='reel'||opts.mode==='app'
    ? '/reel.html?'+new URLSearchParams({site,v:mode==='app'?'phone':'web',speed,hud:Number(hud),...(codePosition && {codePosition})})
    : sceneURL(opts);
}
// Switching sides changes the layout only. Keep the current frame and playback state.
function applyPosition() {
  const side = position[ui.mode.value];
  if (side && ui.hud.checked) ui.view.contentDocument.documentElement.dataset.codePosition = side;
}
ui.view.onload = applyPosition;
for (const button of positionButtons) button.onclick = () => {
  position[ui.mode.value] = button.dataset.side;
  syncControls(config());
  applyPosition();
};
function preview() {
  const opts = config();
  syncControls(opts);
  ui.view.src = sceneURL(opts);
  fit();
}
const clock = t => String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0');
function timeline() {
  const w = ui.view.contentWindow;
  return (ui.mode.value==='device'? w.frames[0] : w)?.__builder;
}
setInterval(()=>{
  const t = timeline();
  ui.pause.disabled = !t || t.progress()===1;
  ui.pause.textContent = t?.paused() ? 'Play' : 'Pause';
  ui.timeline.value = t?.progress() || 0;
  ui.clock.textContent = clock(t?t.time()/t.timeScale():0);
},150);
ui.pause.onclick = () => {const t=timeline(); if (t) t.paused(!t.paused())};
ui.replay.onclick = preview;
ui.preset.onchange = preset;
ui.mode.onchange = () => {layout();preview()};
for (const el of [ui.site,ui.speed,ui.hud]) el.onchange = preview;
for (const el of [ui.size,ui.fps,ui.bitrate]) el.onchange = () => {ui.preset.value='custom';summary()};
new ResizeObserver(fit).observe(canvas);
layout();
if (query.get('hud')==='0' && position[ui.mode.value]) ui.hud.checked = false;
preset();
preview();

function busy(value) {
  form.querySelectorAll('fieldset').forEach(el=>el.disabled=value);
  ui.start.hidden=value;
  ui.cancel.hidden=ui.progress.hidden=!value;
}
form.onsubmit = async e => {
  e.preventDefault();
  const controller = new AbortController();
  ui.cancel.onclick = () => controller.abort();
  busy(true);
  ui.download.hidden=true;
  ui.progress.removeAttribute('value');
  ui.status.textContent='Preparing browser and encoder…';
  try {
    const res = await fetch('/__recorder',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(config()),signal:controller.signal});
    if (!res.ok) throw Error(res.status===409 ? 'A recording is already running.' : 'Open Studio on localhost using npm run dev or npm run preview.');
    let pending='';
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
    while (true) {
      const {value,done}=await reader.read();
      if (done) break;
      pending+=value;
      const lines=pending.split('\n');
      pending=lines.pop();
      for (const line of lines) {
        const msg=JSON.parse(line);
        if (msg.error) throw Error(msg.error);
        if (msg.total) {
          ui.progress.value=msg.frame/msg.total;
          ui.status.textContent=msg.frame===msg.total?'Finalizing MP4…':Math.floor(ui.progress.value*100)+'% · '+msg.frame+' / '+msg.total+' frames · '+msg.encoder;
        }
        if (msg.file) {
          ui.status.textContent='Saved to '+msg.file;
          ui.download.href=msg.url;
          ui.download.hidden=false;
        }
      }
    }
    if (ui.download.hidden) throw Error('Recording interrupted. Check the local server.');
  } catch (err) {
    ui.status.textContent=controller.signal.aborted ? 'Export cancelled.' : err.message;
  } finally { busy(false) }
};
