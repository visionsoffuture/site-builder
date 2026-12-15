import '../stage/fonts.js';
import '../sites/base.css';
import './launcher.css';
import { SITES } from '../sites/registry.js';
import { build } from '../engine/builder.js';

// ?v=web (default) | ?v=phone | ?v=crowd — three separate galleries
const q = new URLSearchParams(location.search).get('v');
const v = q === 'phone' || q === 'crowd' ? q : 'web';
document.body.classList.add('is-' + v);
const LIST = v === 'crowd' ? SITES.filter((s) => s.crowd) : SITES;
const n = LIST.length;
const pad = (i) => String(i + 1).padStart(2, '0');

document.querySelectorAll('.l-tabs a').forEach((a) => {
  a.href = a.dataset.v === 'web' ? '/' : '/?v=' + a.dataset.v;
  if (a.dataset.v === v) a.classList.add('is-on');
});
document.querySelector('.l-lead').textContent = v === 'crowd'
  ? `${n} multiplayer builds. A crowd of named cursors on a design canvas drags every block into place, one by one, while the code writes itself in Dev Mode — then the finished page.`
  : v === 'web'
  ? `${n} desktop sites. Each one assembles live — grid, wireframe, designer cursor, paint, type, motion — then zooms out to show the whole page.`
  : `${n} phone versions, designed as apps: sticky bars, floating tab bars, swipeable cards. Watch them build inside an iPhone with the code beside it, or full-screen at 9:16 for reels.`;
document.querySelector('.l-play').innerHTML = v === 'crowd'
  ? `<a class="l-btn l-btn--hot" href="/crowd/${LIST[0].id}.html" data-b="pop">▶ Start with ${LIST[0].name}</a>
     <a class="l-btn" href="/" data-b="pop">Web versions →</a>`
  : v === 'web'
  ? `<a class="l-btn l-btn--hot" href="/web/${SITES[0].id}.html" data-b="pop">▶ Start with ${SITES[0].name}</a>
     <a class="l-btn" href="/?v=phone" data-b="pop">Phone versions →</a>`
  : `<a class="l-btn l-btn--hot" href="/device.html?site=all" data-b="pop">▶ Play all ${n} — iPhone</a>
     <a class="l-btn" href="/reel.html?site=all" data-b="pop">▶ Play all — 9:16</a>
     <a class="l-btn" href="/reel.html?site=all&amp;record" data-b="pop"><i class="rec"></i>Record montage</a>`;

const photos = document.createElement('a');
photos.className = 'l-btn';
photos.href = '/photos.html';
photos.dataset.b = 'pop';
photos.textContent = 'Photos';
document.querySelector('.l-play').append(photos);

const grid = document.querySelector('.l-grid');
grid.innerHTML = LIST.map((s, i) => {
  const vars = `--a:${s.bg};--b:${s.accent};--c:${s.ink};--f:${s.font.replace(/"/g, "'")}`;
  const prev = v === 'crowd'
    ? `<a class="l-prev l-prev--web l-prev--crowd" href="/crowd/${s.id}.html" data-b="media"><span class="l-chrome"><i></i><i></i><i></i></span><span class="l-txt">${s.a}<br><i>${s.b}</i></span><span class="l-mice"><i style="--c:#f24e1e;--x:18%;--y:30%"></i><i style="--c:#a259ff;--x:64%;--y:22%"></i><i style="--c:#0acf83;--x:42%;--y:70%"></i><i style="--c:#ffcd29;--x:80%;--y:62%"></i></span><b></b><em>${pad(i)}</em></a>`
    : v === 'web'
    ? `<a class="l-prev l-prev--web" href="/web/${s.id}.html" data-b="media"><span class="l-chrome"><i></i><i></i><i></i></span><span class="l-txt">${s.a}<br><i>${s.b}</i></span><b></b><em>${pad(i)}</em></a>`
    : `<a class="l-prev l-prev--phone" href="/device.html?site=${s.id}" data-b="media"><span class="l-handset"><span class="l-island"></span><span class="l-txt">${s.a}<br><i>${s.b}</i></span><span class="l-tabbar"><i></i><i></i><i></i><i></i></span><b></b></span><em>${pad(i)}</em></a>`;
  const actions = v === 'crowd'
    ? `<a href="/crowd/${s.id}.html">▶ Build</a><a href="/web/${s.id}.html" title="Single-cursor web build">Web</a><a href="/device.html?site=${s.id}" title="Phone version">Phone</a>`
    : v === 'web'
    ? `<a href="/web/${s.id}.html">▶ Build</a><a href="/web/${s.id}.html?static" title="Finished site, no animation">◇ Static</a><a href="/device.html?site=${s.id}" title="Phone version">Phone</a>`
    : `<a href="/device.html?site=${s.id}">▶ iPhone</a><a href="/reel.html?site=${s.id}" title="Full-screen 9:16">9:16</a><a href="/reel.html?site=${s.id}&amp;record" title="Record a 9:16 reel"><i class="rec"></i>Rec</a><a href="/phone/${s.id}.html?static" title="Finished app, no animation">◇</a>`;
  return `<article class="l-card" data-b="box" style="${vars}">${prev}<h2 data-b="type">${s.name}</h2><p>${s.kind} · <b class="l-sty">${v === 'crowd' ? 'multiplayer' : s.style || 'blueprint'}</b></p><div class="l-actions" data-b="stagger">${actions}</div></article>`;
}).join('');

document.documentElement.dataset.style = 'code';
build({ file: v === 'web' ? 'index.html' : 'index.html?v=' + v, speed: 1.6 });
