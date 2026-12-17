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
export function appTimeline(app, hud, opts, rate) {
  const { site, screens, tabs, header, nav, select } = app;
  const tl = gsap.timeline({paused:true});
  const root = document.documentElement;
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
  const panels = [splash, header, screens[0], nav, ...screens.slice(1)];
  const blocks = panels.map(panel => codeLines(panel, el => el.hasAttribute('data-b')));
  const writer = createWriter(tl, opts.code ? hud : null, blocks);
  const embedded = root.classList.contains('app-coding');
  let t = hud && opts.intro ? hud.intro(tl, .05) : 0;
  hud?.show(tl,t);
  t += .2;

  function touch(index, at) {
    if (!opts.cursor) return;
    const r = tabs[index].getBoundingClientRect();
    tl.set(tap, {left:r.left+r.width/2, top:r.top+r.height/2}, at);
    tl.fromTo(tap, {opacity:.85,scale:.35}, {scale:1.45,opacity:0,duration:.48,immediateRender:false}, at);
  }
  function switchTo(index) {
    touch(index,t);
    tl.to(tabs[index], {scale:.84, yoyo:true, repeat:1, duration:.14}, t);
    tl.call(() => select(index), null, t+.13);
    t += .16;
  }

  panels.forEach((panel, i) => {
    const screen = screens.indexOf(panel);
    const label = screen >= 0 ? tabs[screen].textContent : panel === splash ? 'Launch' : panel === nav ? 'Tab bar' : 'App bar';
    if (screen > 0) switchTo(screen);
    if (hud) tl.call(() => hud.status(label,i+1,panels.length),null,t);
    const {lineOf} = blocks[i];
    const targets = [...lineOf.keys()].filter(el => el === panel || el.hasAttribute('data-b'));
    const [start,end] = writer.ranges[i];
    let offset = start;
    const cps = Math.min(155,Math.max(85,(end-start)/(1+targets.length*.23)));
    function typeThrough(to) {
      const duration = Math.max(.13,(to-offset)/cps);
      writer.typeTo(to,t,duration);
      t += duration;
      offset = to;
    }
    let top = 0;
    const bounds = panel.getBoundingClientRect();
    const overflow = Math.max(0,panel.scrollHeight-panel.clientHeight);
    for (const el of targets) {
      if (screen >= 0 && el !== panel && overflow) {
        const rect = el.getBoundingClientRect();
        const bottom = Math.min(rect.bottom,rect.top+panel.clientHeight*.7) - bounds.top;
        if (bottom > top+panel.clientHeight-86 && top<overflow) {
          top = Math.min(overflow,Math.max(top,Math.round(bottom-panel.clientHeight*.64)));
          tl.to(panel,{scrollTop:top,duration:.52,ease:'power2.inOut'},t);
          t += .27;
        }
      }
      typeThrough(writer.ends[i][lineOf.get(el)]);
      const isPanel = el === panel;
      tl.from(el, {opacity:0, y:isPanel ? 0 : 9, x:isPanel && screen>0 ? 28 : 0,
        duration:.32, ease:'power2.out', clearProps:'transform,opacity'},t);
      if (el === splash.lastChild) tl.from(el,{scaleX:0,duration:.6},t);
      t += .055;
    }
    if (offset < end) typeThrough(end);
    if (panel === splash) {
      tl.to(splash,{autoAlpha:0,scale:1.08,duration:.38},t+.42);
      t += .8;
    }
    if (screen < 0) return;
    const row = [...panel.querySelectorAll('.p-scroll')].find(el => el.scrollWidth > el.clientWidth+15);
    if (row) {
      tl.set(row,{scrollSnapType:'none'},t);
      tl.to(row,{scrollLeft:Math.min(row.clientWidth*.67,row.scrollWidth-row.clientWidth),duration:.86,ease:'power2.inOut'},t+.1);
      tl.set(row,{clearProps:'scrollSnapType'},t+1);
      t += 1;
    }
    t += .65;
  });
  tl.set(screens[0],{scrollTop:0},t);
  switchTo(0);
  tl.fromTo(screens[0], {x:-32,opacity:0}, {x:0,opacity:1,immediateRender:false,duration:.45,clearProps:'transform,opacity'},t);
  if (embedded) {
    hud.hideCode(tl,t+.15);
    hud.hideStatus(tl,t+.15);
    tl.to(nav,{bottom:16,duration:.55,ease:'power2.inOut',clearProps:'bottom'},t+.18);
    tl.to('.app-deck',{bottom:0,duration:.55,ease:'power2.inOut',clearProps:'bottom'},t+.18);
    tl.call(()=>root.classList.remove('app-coding'),null,t+.73);
    t += .75;
  } else if (hud && !opts.hudParent) hud.hideStatus(tl,t+.2);
  const total = t+.6;
  if (hud) {
    tl.call(() => hud.done(panels.length,total/rate),null,total);
    tl.eventCallback('onUpdate',() => hud.progress(Math.min(1,tl.time()/total)));
  }
  tl.call(() => {
    root.classList.remove('is-building');
    root.classList.add('is-built');
    splash.remove();
    tap.remove();
  },null,total);
  return tl;
}
