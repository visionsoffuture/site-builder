import gsap from 'gsap';
import { icons } from './icons.js';
import { codeLines, createWriter } from '../engine/hud.js';
import { SITES } from '../sites/registry.js';
import './app.css';

// Each route owns its original, branded components. Only the current screen scrolls.
const routes = {
  noir: [['Home','home','hero'], ['Explore','compass','filters','collection'], ['Notes','leaf','pyramid'], ['Atelier','sparkle','atelier','fitting']],
  atlas: [['Explore','compass','hero','featured'], ['Places','map','destinations'], ['Trips','plane','upcoming trip']],
  aura: [['Home','home','hero'], ['Shop','bag','concerns','bestsellers'], ['Ritual','sparkle','ritual','quiz']],
  bloom: [['Shop','flower','hero','occasions'], ['Bouquets','bag','bouquets'], ['Delivery','pin','delivery']],
  forma: [['Home','home','hero'], ['Shop','sofa','categories','product'], ['Craft','leaf','craft']],
  koyo: [['Home','home','hero'], ['Brew','timer','brew timer'], ['Teas','cup','teas'], ['Ceremony','leaf','ceremony']],
  lumen: [['Overview','grid','greeting','kpis'], ['Reports','chart','chart','insight'], ['Alerts','bell','alerts']],
  nova: [['Home','home','balance'], ['Cards','card','cards'], ['Vaults','grid','vaults'], ['Activity','swap','activity']],
  offset: [['Studio','home','hero','band'], ['Work','grid','work'], ['Services','sparkle','services'], ['Talk','send','contact']],
  pixel: [['Play','gamepad','hero','daily quest'], ['Games','grid','games'], ['Scores','star','leaderboard']],
  pulse: [['Today','flame','rings','coach'], ['Trends','chart','metrics','streak'], ['Workouts','dumbbell','workouts']],
  qvevri: [['მთავარი','home','მთავარი'], ['ღვინოები','wine','ღვინოები'], ['ტური','calendar','ჯავშანი'], ['მარანი','leaf','პროცესი']],
  solstice: [['Home','home','hero'], ['Plan','calendar','my plan'], ['Stages','music','stages'], ['Pass','ticket','wallet']],
  terra: [['Home','home','hero'], ['Work','grid','work'], ['Studio','leaf','principles'], ['Contact','send','contact']],
  volt: [['Car','bolt','hero','controls'], ['Charge','chart','battery'], ['Specs','settings','specs','configure']],
};

// Small, project-specific shortcuts connect dashboard summaries to the corresponding detail view.
const shortcuts = {
  noir: [[2,'N°07 · Fragrance notes','Bergamot, pink pepper, saffron'], [3,'Private fitting','Paris · Grasse · Tbilisi']],
  nova: [[1,'Everyday card','EUR  •••• 4417'],[2,'Japan 2027','€2,140 of €3,500'],[3,'Coffee Lab','Today  ·  − €4.20']],
  lumen: [[1,'Revenue vs forecast','12% ahead of plan'],[2,'3 new alerts','Checkout conversion down 18%']],
  volt: [[1,'82%  ·  524 km','Charging at 11 kW  ·  Full by 06:40'],[2,'Your configuration','VOLT R  ·  Inferno Orange']],
  pulse: [[1,'8,412 steps','46-day streak'],[2,'HIIT Ignite','20 min  ·  High intensity']],
  forma: [[1,'Oslo lounge chair','Oak  ·  €1,290']],
  qvevri: [[2,'დეგუსტაცია','5 ღვინო  ·  90 წუთი']],
  koyo: [[1,'Start brewing','Matcha Hikari  ·  90 sec']],
};

function connectActions(id, screens, select) {
  const go = i => select(i, true);
  const action = (el,run) => {
    if (!el) return;
    el.setAttribute('role','button');
    el.tabIndex = 0;
    el.onclick = run;
    el.onkeydown = event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        event.stopPropagation();
        run();
      }
    };
  };
  const links = shortcuts[id];
  if (links) {
    const group = document.createElement('div');
    group.className = 'app-links';
    for (const [index,title,subtitle] of links) {
      const button = document.createElement('button');
      button.className = 'p-row';
      button.dataset.b = 'box';
      button.innerHTML = '<span class="p-ico"><i data-i="' + routes[id][index][1] + '"></i></span><span><b>'+title+'</b><small>'+subtitle+'</small></span><i data-i="chevron"></i>';
      button.onclick = () => go(index);
      group.append(button);
    }
    icons(group);
    screens[0].append(group);
  }
  action(document.querySelector('.p-top__brand'),()=>go(0));
  action(document.querySelector('.solstice .p-top .btn'),()=>go(3));
  action(document.querySelector('.lumen .p-top .p-iconbtn'),()=>go(2));
  action(document.querySelector('.aura .app-screen .p-btn, .aura .app-screen .btn'),()=>go(1));
  action(document.querySelector('.at-search'),()=>go(1));
  action(document.querySelector('.forma .app-screen .fo-room'),()=>go(1));
  for (const el of document.querySelectorAll('.p-iconbtn:has([data-i="heart"]), .volt .p-action')) {
    el.setAttribute('aria-label',el.textContent.trim() || 'Favorite');
    const toggle = el.querySelector('.v-ico') || el;
    action(el,()=>el.setAttribute('aria-pressed',String(toggle.classList.toggle('is-on'))));
  }
  const add = document.querySelector('.n-buy .btn, .fo-add');
  const count = document.querySelector('.p-top .p-badge');
  if (add && count) {
    const initial = add.textContent;
    action(add,()=>{
      const added = add.classList.toggle('added');
      add.textContent = added ? '✓ Added · Undo' : initial;
      count.textContent = String(Number(count.textContent) + (added?1:-1));
    });
  }
  if (id==='koyo') {
    const start = document.querySelector('.k-start');
    const time = document.querySelector('.k-brew__t strong');
    let seconds = 90, timer;
    start.textContent = 'Start';
    action(start,()=>{
      if (timer) {
        clearInterval(timer);
        timer = null;
        start.textContent = 'Resume';
        return;
      }
      start.textContent = 'Pause';
      if (!seconds) seconds=90;
      const tick = () => {time.textContent = Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')};
      tick();
      timer = setInterval(()=>{
        seconds--;
        tick();
        if (!seconds) {
          clearInterval(timer);
          timer = null;
          start.textContent = 'Restart';
        }
      },1000);
    });
  }
}

export function createApp(id) {
  const site = SITES.find(s => s.id === id);
  const header = document.querySelector('.p-top');
  const nav = document.querySelector('.p-tabs');
  const parts = new Map([...document.querySelectorAll('body > section')].map(s => [s.dataset.scene, s]));
  const main = document.createElement('main');
  main.className = 'app-deck';
  header.after(main);
  nav.replaceChildren();
  nav.style.setProperty('--n', routes[id].length);
  const screens = [], tabs = [];
  function select(index, animate = false) {
    const previous = tabs.findIndex(tab => tab.classList.contains('is-on'));
    for (const [i, tab] of tabs.entries()) {
      tab.classList.toggle('is-on', i === index);
      tab.setAttribute('aria-pressed', String(i === index));
      screens[i].inert = i !== index;
      screens[i].classList.toggle('active', i === index);
    }
    if (animate) {
      if (previous === index) screens[index].scrollTo({ top: 0, behavior: 'smooth' });
      else screens[index].animate([{opacity:0,transform:'translateX(' + Math.sign(index - previous)*32 + 'px)'}, {opacity:1,transform:'none'}], {duration:290, easing:'ease-out'});
    }
  }
  routes[id].forEach(([label, icon, ...names], i) => {
    const screen = document.createElement('div');
    screen.className = 'app-screen';
    screen.id = 'screen-' + i;
    screen.setAttribute('aria-label', label);
    screen.setAttribute('role','region');
    for (const name of names) {
      const part = parts.get(name);
      if (!part) throw Error('Missing app section: ' + id + '/' + name);
      screen.append(part);
    }
    const tab = document.createElement('button');
    tab.className = 'p-tab';
    tab.dataset.b = 'pop';
    tab.setAttribute('aria-controls', screen.id);
    tab.innerHTML = '<i data-i="' + icon + '"></i>' + label;
    tab.onclick = () => select(i, true);
    nav.append(tab);
    main.append(screen);
    screens.push(screen);
    tabs.push(tab);
  });
  icons(nav);
  connectActions(id,screens,select);
  select(0);
  let start;
  main.addEventListener('touchstart', e => {
    start = e.target.closest('.p-scroll,.p-chips,input') ? null : e.touches[0];
  }, {passive:true});
  main.addEventListener('touchend', e => {
    if (!start) return;
    const dx = start.clientX - e.changedTouches[0].clientX;
    const dy = start.clientY - e.changedTouches[0].clientY;
    if (Math.abs(dx) > Math.max(60, Math.abs(dy)*1.6)) {
      const next = screens.findIndex(s => !s.inert) + Math.sign(dx);
      if (screens[next]) select(next, true);
    }
  });
  main.querySelectorAll('.p-seg,.p-chips').forEach(group => {
    group.addEventListener('click', e => {
      const item = e.target.closest('.p-chip,.p-seg > span');
      if (item) for (const el of group.children) el.classList.toggle('is-on', el === item);
    });
  });
  return { site, screens, tabs, header, nav, select };
}

// App launch, navigation and screen assembly use a single, seekable clock, including the code dock.
export function appTimeline(app, hud, opts, rate, { countUp, drawStrokes, makeWire, drawWires, inline }) {
  const { site, screens, tabs, header, nav, select } = app;
  const tl = gsap.timeline({paused:true});
  const root = document.documentElement;
  if (inline) {
    const height = Math.round(Math.min(218, innerHeight * .25));
    root.dataset.codePosition ||= opts.codePosition === 'bottom' ? 'bottom' : 'top';
    root.style.setProperty('--editor-inset', height+'px');
    hud.root.style.setProperty('--editor-height', height+'px');
  }
  const splash = document.createElement('div');
  splash.className = 'app-launch';
  splash.style.setProperty('--brand', site.font);
  splash.innerHTML = '<i data-i="' + routes[site.id][0][1] + '"></i><strong></strong><span></span>';
  splash.querySelector('strong').textContent = site.name;
  icons(splash);
  for (const child of splash.children) child.dataset.b = 'pop';
  document.body.append(splash);
  const tap = document.createElement('i');
  tap.className = 'app-tap';
  if (opts.cursor) document.body.append(tap);
  const panels = [splash, header, nav, ...screens];
  const coding = hud && opts.code;
  const isItem = el => el.matches('[data-b], [data-scene], [data-photo], [data-b="stagger"] > *');
  const parts = panels.map(panel => {
    const part = codeLines(panel, isItem, 42);
    // The scrolling container also owns the sketch. Gate its contents individually.
    if (screens.includes(panel)) part.lineOf.delete(panel);
    return part;
  });
  const writer = createWriter(tl, coding ? hud : null, parts);
  const { ends } = writer;
  let t = hud && !inline && opts.intro ? hud.intro(tl, 0.05) : 0;
  let homeSketchAt;
  if (inline) tl.fromTo(hud.root, {'--editor-shift':'100%'}, {'--editor-shift':'0%', duration:.48, ease:'power3.out'}, t);
  hud?.show(tl,t);
  t += .2;
  // Keep placeholders in the same scrolling container as their components.
  function sketchScreen(panel, items, top, at) {
    const layer = document.createElement('div');
    layer.className = 'sb-layer';
    layer.setAttribute('aria-hidden', 'true');
    layer.style.top = -top + 'px';
    layer.style.height = panel.scrollHeight + top + 'px';
    const tags = [];
    const wires = [];
    for (const item of items) {
      const el = item.el;
      if (!el.dataset.b || el.parentElement.closest('[data-b]')) continue;
      item.wires = makeWire(layer, el, el.dataset.b, false, tags, 'full');
      wires.push(...item.wires);
    }
    panel.append(layer);
    drawWires(tl, wires, at);
    return layer;
  }
  function touch(index, at) {
    if (!opts.cursor) return;
    tl.call(() => {
      const r = tabs[index].getBoundingClientRect();
      gsap.set(tap, {left:r.left+r.width/2, top:r.top+r.height/2});
    }, null, at);
    tl.fromTo(tap, {opacity:.85,scale:.35}, {scale:1.45,opacity:0,duration:.48,immediateRender:false}, at);
  }
  function switchTo(index) {
    touch(index,t);
    tl.to(tabs[index], {scale:.84, yoyo:true, repeat:1, duration:.14}, t);
    tl.call(() => select(index), null, t+.13);
    t += .16;
  }
  function reveal(el, at) {
    const type = el.dataset.b || (el.dataset.photo ? 'media' : 'fade');
    const enter = (from, duration, ease = 'power3.out') =>
      tl.from(el, { ...from, duration, ease, clearProps:'opacity,transform,clipPath' }, at);
    if (type === 'count' && !el.children.length && /\d/.test(el.textContent)) {
      countUp(tl, el, at, .56);
    } else if (type === 'draw') {
      enter({opacity:0}, .2);
      drawStrokes(tl, el, at, .58);
    } else if (type === 'grow' && el.children.length) {
      enter({opacity:0}, .18);
      tl.from(el.children, {scaleY:0, transformOrigin:'50% 100%', stagger:{amount:.24},
        duration:.54, ease:'power3.out', clearProps:'transform,transformOrigin'}, at);
    } else if (type === 'media' || type === 'title' || type === 'type') {
      const mask = type === 'media' ? 'inset(0% 0% 100% 0%)' : 'inset(0% 100% 0% 0%)';
      tl.fromTo(el, {clipPath:mask}, {clipPath:'inset(0% 0% 0% 0%)', duration:type==='media' ? .62 : .39,
        ease:'power2.inOut', clearProps:'clipPath'}, at);
    } else if (type === 'pop') {
      enter({opacity:0,scale:.72,y:5},.4,'back.out(1.65)');
    } else {
      enter({opacity:0,y:type==='box'?14:7},.39);
    }
  }
  panels.forEach((panel, i) => {
    const screen = screens.indexOf(panel);
    const label = screen >= 0 ? tabs[screen].textContent : panel === splash ? 'Launch' : panel === nav ? 'Tab bar' : 'App bar';
    if (screen > 0) switchTo(screen);
    const panelStart = t;
    if (hud) tl.call(() => hud.status(label,i+1,panels.length),null,t);
    // Measure before any entrance transform. Bring each component into view
    // as its markup is typed, including nested labels and individual list rows.
    const bounds = panel.getBoundingClientRect();
    const triggers = new Map([[parts[i].lineOf.get(panel) ?? 0, panel]]);
    for (const [el, line] of parts[i].lineOf) {
      if (isItem(el) && el.getClientRects().length) triggers.set(line, el);
    }
    const items = [...triggers].map(([line, el]) => ({line,el,rect:el.getBoundingClientRect()}));
    const dy = Math.max(0, panel.scrollHeight-panel.clientHeight);
    const visible = panel.clientHeight-96;
    const sketch = screen >= 0 && coding && opts.wire
      ? sketchScreen(panel, items, bounds.top, screen===0 ? homeSketchAt : t) : null;
    let scroll = 0;
    let written = writer.ranges[i][0];
    function typeThrough(line) {
      const end = ends[i][line];
      if (end === written) return;
      const span = coding ? gsap.utils.clamp(.17,.88,(end-written)/(screen < 0 ? 155 : 112)) : .14;
      writer.typeTo(end,t,span);
      written = end;
      t += span;
    }
    for (const {line,el,rect,wires} of items) {
      if (screen >= 0 && dy > 0 && el !== panel && rect.height <= visible) {
        const bottom = rect.bottom - bounds.top;
        if (bottom > scroll + visible) {
          const next = Math.min(dy, bottom-visible+Math.min(55,visible-rect.height));
          const span = Math.min(.56,.22+(next-scroll)/950);
          tl.to(panel,{scrollTop:next,duration:span,ease:'power2.inOut'},t);
          scroll = next;
          t += span*.55;
        }
      }
      typeThrough(line);
      if (wires?.length) tl.to(wires, {opacity:0,duration:.22},t);
      if (el === panel) {
        if (!sketch || screen>0) {
          tl.from(panel, {opacity:0,y:panel===header?-25:panel===nav?48:0,x:screen>0?36:0,duration:.38,ease:'power3.out',clearProps:'transform,opacity'},sketch ? panelStart : t);
        }
      } else if (el === splash.lastChild) {
        tl.from(el,{scaleX:0,duration:.6},t);
      } else reveal(el,t);
      t += coding ? .065 : .02;
    }
    typeThrough(ends[i].length-1);
    t += .16;
    if (sketch) tl.call(() => sketch.remove(),null,t+.1);
    if (panel === splash) {
      tl.to(splash,{autoAlpha:0,scale:1.08,duration:.38},t+.42);
      t += .8;
      homeSketchAt = t+.12;
    }
    if (screen < 0) return;
    if (dy-scroll>12) {
      const span = Math.min(1.6,.4+(dy-scroll)/540);
      tl.to(panel,{scrollTop:dy,duration:span,ease:'power2.inOut'},t+.15);
      t += span+.25;
    }
    const row = [...panel.querySelectorAll('.p-scroll')].find(el => el.scrollWidth > el.clientWidth+15);
    if (row) {
      tl.set(row,{scrollSnapType:'none'},t);
      tl.to(row,{scrollLeft:Math.min(row.clientWidth*.67,row.scrollWidth-row.clientWidth),duration:.86,ease:'power2.inOut'},t+.1);
      tl.set(row,{clearProps:'scrollSnapType'},t+1);
      t += 1;
    }
    t += .78;
  });
  tl.set(screens[0],{scrollTop:0},t);
  switchTo(0);
  tl.fromTo(screens[0], {x:-32,opacity:0}, {x:0,opacity:1,immediateRender:false,duration:.45,clearProps:'transform,opacity'},t);
  const total = t+.6;
  if (hud) {
    tl.call(() => hud.done(panels.length,total/rate),null,total);
    tl.eventCallback('onUpdate',() => hud.progress(Math.min(1,tl.time()/total)));
  }
  if (inline) {
    const close = total+.5;
    tl.to(hud.root, { '--editor-shift':'100%', ease:'power3.inOut', duration:.62 }, close);
    tl.to(root, { '--editor-inset':'0px', ease:'power3.inOut', duration:.62 }, close);
    tl.set(hud.root, {display:'none'}, close+.62);
  }
  tl.call(() => {
    root.classList.remove('is-building');
    root.classList.add('is-built');
    splash.remove();
    tap.remove();
  },null,inline ? total+1.13 : total);
  return tl;
}
