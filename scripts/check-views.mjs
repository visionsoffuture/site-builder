import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { SITES } from '../src/sites/registry.js';
import { dimensions, sceneURL } from '../src/stage/formats.js';
import { launchBrowser } from './recorder.mjs';

const server = await createServer({server:{open:false,host:'127.0.0.1',port:5188}});
await server.listen();
const origin = new URL(server.resolvedUrls.local[0]).origin;
const browser = await launchBrowser();
const errors = [];
try {
  const page = await browser.newPage();
  page.on('pageerror', e=>errors.push(page.url()+' '+e.stack));
  for (const mode of ['app','reel','desktop','device','crowd']) {
    await page.setViewportSize(dimensions(mode,1080).viewport);
    const list = mode==='crowd' ? SITES.filter(s=>s.crowd) : mode==='device' ? SITES.slice(0,1) : SITES;
    for (const {id:site} of list) {
      try {
        await page.goto(origin+sceneURL({site,mode,speed:2,hud:true},true));
        const frame = mode==='device' ? page.frames()[1] : page.mainFrame();
        await frame.waitForFunction(()=>!!window.__renderFrame,null,{timeout:6000});
        const result = await frame.evaluate(mode=>{
          const tl=window.__builder;
          const duration=tl.duration()/tl.timeScale();
          const doc = window.parent.document;
          const pre = doc.querySelector('.sb-code__pre');
          if (!pre) throw Error('Missing editor');
          const pending = () => document.querySelectorAll('[data-sb-pending]').length;
          const initial = pending();
          if (!initial) throw Error('Preview started without source gates');
          if (mode==='app') {
            const [first,second] = document.querySelectorAll('.p-tab');
            let typing = false, revealed = false;
            for (let t=.1; t<duration*.42; t+=.06) {
              window.__renderFrame(t);
              const nav = pre.innerText.split('<nav')[1];
              if (!nav?.includes('<button')) continue;
              if (!nav.includes('</button>')) {
                if (+getComputedStyle(first).opacity>0) throw Error('Tab appeared before its code');
                typing = true;
              } else if (+getComputedStyle(first).opacity>0 && +getComputedStyle(second).opacity===0) {
                revealed = true;
                break;
              }
            }
            if (!typing || !revealed) throw Error('Expected individual tabs to follow their code');
          }
          let typed = 0;
          for (const t of [.42,.75,1]) {
            window.__renderFrame(t*duration+.01);
            if (t===.42) {
              if (!pre.querySelector('.sb-caret') || pending()===0 || pending()>=initial) throw Error('Typing and preview did not advance together');
            }
            if (mode==='app' && t===1 && document.querySelector('.sb-hud--app')?.offsetHeight) throw Error('Editor did not close');
            if ((mode==='app'||mode==='device') && (t===.42||t===.75)) {
              const editor = (mode==='app'?document:parent.document).querySelector('.sb-code');
              const current = editor.querySelector('.sb-caret');
              const count = editor.querySelectorAll('.sb-code__pre .on').length;
              if (!current || !editor.offsetHeight || count<=typed) throw Error('Code not advancing');
              const root = editor.ownerDocument.documentElement;
              const box = editor.getBoundingClientRect();
              const first = t===.42;
              if (mode==='app') {
                const header = document.querySelector('.p-top').getBoundingClientRect();
                const tabs = document.querySelector('.p-tabs').getBoundingClientRect();
                if (first ? box.bottom > header.top || box.top!==0 : box.top < tabs.bottom || box.bottom!==innerHeight)
                  throw Error('Editor misplaced in App reel');
                if (first) root.dataset.codePosition = 'bottom';
              } else {
                const phone = parent.document.querySelector('.dv-device').getBoundingClientRect();
                if (first ? box.right > phone.left : box.left < phone.right)
                  throw Error('Editor misplaced in App + code');
                if (first) root.dataset.codePosition = 'right';
              }
              typed=count;
            }
          }
          if (pending()) throw Error('Unfinished preview');
          if (pre.querySelector('span:not(.on)')) throw Error('Incomplete code');
          const clipped = [...document.querySelectorAll('h1,h2,h3,.nav,.p-tabs,.btn,.p-btn,.footer__word')].filter(el=>{
            const r=el.getBoundingClientRect();
            return r.width && !el.closest('.p-scroll,.p-chips') && (r.right>innerWidth+2 || r.left < -2 || el.scrollWidth>el.clientWidth+3 && el.clientWidth>0)
          }).map(el=>el.tagName+'.'+el.className+':'+el.scrollWidth+'/'+el.clientWidth);
          return {built:document.documentElement.classList.contains('is-built'),clipped,overflow:document.documentElement.scrollWidth-innerWidth};
        },mode);
        assert.ok(result.built);
        assert.deepEqual(result.clipped,[]);
        assert.ok(result.overflow<=1,'Horizontal overflow: '+result.overflow+'px');
        if (mode==='app'||mode==='device') {
          const tabs = frame.locator('.p-tab');
          assert.ok(await tabs.count()>=3);
          for (const tab of await tabs.all()) {
            await tab.click();
            assert.equal(await tab.getAttribute('aria-controls'),await frame.locator('.app-screen.active').getAttribute('id'));
          }
          assert.equal(await frame.locator('body > section').count(),0);
        }
      } catch(e) { errors.push(site+' '+mode+' '+e.message.slice(0,300)) }
    }
    console.log(mode,list.length,'checked');
  }
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
  await server.close();
}
