/**
 * Site Builder — makes a page "assemble itself" on load, driven by (fast-forwarded) live code.
 *
 * The code panel types the page's HTML at high speed; every element appears the moment its own line
 * has been typed. Six build styles change how things appear (see STYLES).
 *
 * Markup API
 *   <section data-scene="hero">          a build step (built top → bottom, camera follows)
 *     data-b="box" | "title" | "text" | "type" | "media" | "pop" | "line" | "fade" | "stagger" | "grow" | "draw" | "count"
 *   Optional: data-from="top|left|right|bottom|center", data-dur="1.5", data-gap="0.4", data-nosplit,
 *             data-p="0.8" (partial stroke in draw), data-sticky="top", data-fixed="bottom"
 *
 * Style:  <html data-style="glitch"> (set from the registry) or ?style=blueprint|code|ink|glitch|stack|devtools
 * URL:    ?speed=1.5 ?hud=0 ?code=0 ?intro=0 ?wire=0 ?cursor=0 ?name=Tornike ?overview=0 ?record ?static ?loop
 *         (?hold = wait for postMessage {type:'sb:start'}; ?hud=parent = HUD drawn by the parent page)
 * Keys:   Space pause · R restart · H hide HUD · S skip to end
 */
import gsap from 'gsap';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import './builder.css';
import { createHud, codeLines, snippetLayout, introEnd, launchCommand } from './hud.js';
import { createCursor } from './cursor.js';
import { recordGate } from './recorder.js';
import { applyPhotos } from '../photos/apply.js';
import { createApp, appTimeline } from '../phone/app.js';
import '../stage/portrait.css';

gsap.registerPlugin(ScrollToPlugin);

const P = new URLSearchParams(location.search);
export const opts = {
  speed: Number.isFinite(+P.get('speed')) && +P.get('speed') > 0 ? +P.get('speed') : 1,
  hud: P.get('hud') !== '0',
  hudParent: P.get('hud') === 'parent',
  code: P.get('code') !== '0',
  intro: P.get('intro') !== '0',
  wire: P.get('wire') !== '0',
  cursor: P.get('cursor') !== '0',
  name: P.get('name') || '',
  overview: P.get('overview') !== '0',
  style: P.get('style') || '',
  record: P.has('record'),
  hold: P.has('hold'),
  static: P.has('static'),
  loop: P.has('loop'),
};

/** Build styles. wire: full | skeleton | false · cursor: design | inspect | false · pace: >1 slower */
export const STYLES = {
  blueprint: { label: 'Blueprint', wire: 'full', guides: true, cursor: 'design', paint: 'wipe', pace: 1.1, skin: 'corner' },
  code: { label: 'Live code', wire: false, guides: false, cursor: false, paint: 'flash', pace: 0.95, skin: 'editor', split: true },
  ink: { label: 'Ink', wire: 'skeleton', guides: false, cursor: false, paint: 'wipeLeft', pace: 1.3, skin: 'corner' },
  glitch: { label: 'Glitch', wire: false, guides: false, cursor: false, paint: 'glitch', pace: 0.8, skin: 'terminal' },
  stack: { label: 'Stack', wire: false, guides: true, cursor: false, paint: 'rise', pace: 0.95, skin: 'corner' },
  devtools: { label: 'DevTools', wire: false, guides: false, cursor: 'inspect', paint: 'fade', pace: 1.05, skin: 'devtools' },
  // v3 behaviour: wireframe → paint → elements cascade on a fixed rhythm while the code types alongside
  classic: { label: 'Classic', wire: 'full', guides: true, cursor: 'design', paint: 'wipe', pace: 1, skin: 'corner', timing: 'cascade' },
  // multiplayer canvas: a crowd of named cursors carries every element into place
  crowd: { label: 'Multiplayer', wire: false, guides: false, cursor: false, paint: 'frame', pace: 1.45, skin: 'figma', crowd: true },
};
const STEP = { box: 0.16, title: 0.34, text: 0.2, type: 0.22, media: 0.3, pop: 0.09, line: 0.06, fade: 0.1, stagger: 0.32, grow: 0.34, draw: 0.3, count: 0.1 };
const CREW = [['Ana', '#f24e1e'], ['Giorgi', '#a259ff'], ['Mariam', '#0acf83'], ['Luka', '#ff7262'], ['Tamar', '#ffcd29'], ['Sandro', '#ff2ec4'], ['Elene', '#1abcfe'], ['Dato', '#9747ff'], ['Salome', '#14ae5c']];

/* ── multiplayer canvas chrome (toolbar, layers, frame label) ── */
function crowdChrome(root, { file, names, crew, FX, FY, S }) {
  const top = make('div', 'fg-top', root);
  const title = file.replace(/^.*\//, '').replace(/\.html$/, '');
  top.innerHTML = `<div class="fg-top__l"><span class="fg-logo"></span><b>${title}</b><span class="fg-dim">/ Website — Multiplayer</span></div>
    <div class="fg-tools"><i class="is-on">➤</i><i>#</i><i>▢</i><i>✎</i><i>T</i><i>💬</i></div>
    <div class="fg-top__r"><div class="fg-pile">${crew.slice(0, 6).map((c) => `<i style="background:${c.color}">${c.name[0]}</i>`).join('')}<i class="fg-more">+${Math.max(0, crew.length - 6)}</i></div><span class="fg-btn">▶</span><span class="fg-btn fg-btn--blue">Share</span><span class="fg-zoom">${Math.round(S * 100)}%</span></div>`;
  const left = make('div', 'fg-left', root);
  left.innerHTML = `<div class="fg-left__h"><b>Layers</b><span>Assets</span></div><div class="fg-page">▾ Page 1</div><div class="fg-frame"># Desktop</div>` +
    names.map((n, i) => `<div class="fg-layer" data-i="${i}"><i>▢</i><span>${n}</span><em></em></div>`).join('');
  const label = make('div', 'fg-label', root);
  Object.assign(label.style, { left: FX + 'px', top: FY - 24 + 'px' });
  label.innerHTML = `<b>Desktop</b> ${innerWidth} × ${Math.round(root.scrollHeight)}`;
  const layers = [...left.querySelectorAll('.fg-layer')];
  gsap.set([top, left, label], { opacity: 0 });
  return {
    els: [top, left, label],
    set(i) { layers.forEach((l, k) => { l.classList.toggle('is-on', k === i); l.classList.toggle('is-done', k < i); }); },
    done() { layers.forEach((l) => { l.classList.remove('is-on'); l.classList.add('is-done'); }); },
  };
}

const SELECTABLE = new Set(['box', 'media', 'title', 'pop', 'grow', 'draw', 'stagger']);
const OUTLINE = new Set(['box', 'media', 'pop', 'fade', 'stagger', 'grow', 'draw']);
const SKELETON = new Set(['title', 'text', 'type', 'count']);
const TAGGED = new Set(['box', 'media', 'stagger', 'grow', 'draw']);
const GLYPHS = '!<>-_/[]{}=+*^?#%&$01';

const make = (tag, cls, parent) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (parent) parent.appendChild(e);
  return e;
};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const docRect = (el) => {
  const r = el.getBoundingClientRect();
  return { left: r.left + scrollX, top: r.top + scrollY, width: r.width, height: r.height };
};
const radius = (el) => (getComputedStyle(el).borderTopLeftRadius || '0px').split(' ')[0];
const CLIP = {
  top: 'inset(0% 0% 100% 0%',
  bottom: 'inset(100% 0% 0% 0%',
  left: 'inset(0% 100% 0% 0%',
  right: 'inset(0% 0% 0% 100%',
  center: 'inset(50% 50% 50% 50%',
};
const clipFrom = (dir, r) => `${CLIP[dir] || CLIP.top} round ${r})`;
const clipTo = (r) => `inset(0% 0% 0% 0% round ${r})`;

/* ── text splitting ── */
function splitText(el, mode) {
  const units = [];
  const walk = (node) => {
    for (const n of [...node.childNodes]) {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        for (const part of n.textContent.split(/(\s+)/)) {
          if (!part) continue;
          if (/^\s+$/.test(part)) { frag.append(part); continue; }
          const w = make('span', mode === 'chars' ? 'sb-w sb-mask' : 'sb-w');
          if (mode === 'words') { w.textContent = part; units.push(w); }
          else for (const ch of part) { const c = make('span', 'sb-c', w); c.textContent = ch; units.push(c); }
          frag.append(w);
        }
        n.replaceWith(frag);
      } else if (n.nodeType === 1) {
        if (n.hasAttribute('data-nosplit')) {
          const m = make('span', mode === 'chars' ? 'sb-w sb-mask' : 'sb-w');
          n.replaceWith(m);
          m.append(n);
          n.classList.add('sb-unit');
          units.push(n);
        } else if (n.tagName !== 'BR' && n.tagName.toLowerCase() !== 'svg') walk(n);
      }
    }
  };
  walk(el);
  return units;
}

/* ── skeleton line boxes for text ── */
function lineRects(el) {
  const range = document.createRange();
  range.selectNodeContents(el);
  const lines = [];
  for (const r of range.getClientRects()) {
    if (r.width < 2 || r.height < 2) continue;
    const top = r.top + scrollY, bottom = r.bottom + scrollY;
    const mid = (top + bottom) / 2;
    const l = lines.find((x) => mid > x.top && mid < x.bottom);
    if (l) {
      l.left = Math.min(l.left, r.left); l.right = Math.max(l.right, r.right);
      l.top = Math.min(l.top, top); l.bottom = Math.max(l.bottom, bottom);
    } else lines.push({ top, bottom, left: r.left, right: r.right });
  }
  return lines;
}

/* ── wireframe overlays (blueprint: everything, ink: text skeletons only) ── */
function makeWire(layer, el, type, isScene, tags, mode) {
  const nodes = [];
  if (!opts.wire || !mode) return nodes;
  const rect = docRect(el);
  if (rect.width < 2 || rect.height < 2) return nodes;
  if (mode === 'full' && (isScene || OUTLINE.has(type))) {
    const o = make('div', `sb-wire sb-wire--${isScene ? 'scene' : type}`, layer);
    Object.assign(o.style, {
      left: rect.left + 'px', top: rect.top + 'px', width: rect.width + 'px', height: rect.height + 'px',
      borderRadius: getComputedStyle(el).borderRadius,
    });
    if (type === 'media') o.innerHTML = '<svg viewBox="0 0 100 100" preserveAspectRatio="none"><line x1="0" y1="0" x2="100" y2="100"/><line x1="100" y1="0" x2="0" y2="100"/></svg>';
    o.dataset.kind = 'outline';
    nodes.push(o);
    const crowded = tags.some((t) => Math.abs(t.top - rect.top) < 26 && Math.abs(t.left - rect.left) < 170);
    if (isScene || (TAGGED.has(type) && rect.width > 110 && rect.height > 44 && !crowded)) {
      tags.push(rect);
      const t = make('div', 'sb-tag' + (isScene ? ' sb-tag--scene' : ''), layer);
      const cls = [...el.classList].find((c) => !c.startsWith('sb-'));
      t.textContent = el.tagName.toLowerCase() + (cls ? '.' + cls : '') + (isScene ? `  ${Math.round(rect.width)} × ${Math.round(rect.height)}` : '');
      Object.assign(t.style, { left: rect.left + 'px', top: rect.top + 'px' });
      t.dataset.kind = 'tag';
      nodes.push(t);
    }
  } else if (!isScene && SKELETON.has(type)) {
    for (const l of lineRects(el)) {
      const h = l.bottom - l.top;
      const bh = Math.max(6, h * 0.55);
      const b = make('div', 'sb-bar', layer);
      Object.assign(b.style, { left: l.left + scrollX + 'px', top: l.top + (h - bh) / 2 + 'px', width: l.right - l.left + 'px', height: bh + 'px' });
      b.dataset.kind = 'bar';
      nodes.push(b);
    }
  }
  return nodes;
}

function drawWires(tl, nodes, at, spread = 1) {
  const outlines = nodes.filter((n) => n.dataset.kind === 'outline');
  const tags = nodes.filter((n) => n.dataset.kind === 'tag');
  const bars = nodes.filter((n) => n.dataset.kind === 'bar');
  const s = (n) => Math.min(0.05, spread / Math.max(1, n));
  if (outlines.length) tl.fromTo(outlines, { clipPath: 'inset(0% 100% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.7, ease: 'expo.inOut', stagger: s(outlines.length) }, at);
  if (tags.length) tl.fromTo(tags, { opacity: 0 }, { opacity: 1, duration: 0.3, stagger: s(tags.length) }, at + 0.25);
  if (bars.length) tl.fromTo(bars, { scaleX: 0, transformOrigin: '0% 50%' }, { scaleX: 1, duration: 0.7, ease: 'expo.out', stagger: s(bars.length) }, at + 0.15);
}

/* ── DevTools-style inspect overlay: margin / padding / content + tooltip ── */
function makeInspect(layer, el, rect) {
  const cs = getComputedStyle(el);
  const side = (p) => ['Top', 'Right', 'Bottom', 'Left'].map((k) => Math.max(0, parseFloat(cs[p + k]) || 0));
  const m = side('margin');
  const pd = side('padding');
  const box = make('div', 'sb-insp', layer);
  Object.assign(box.style, { left: rect.left - m[3] + 'px', top: rect.top - m[0] + 'px', width: rect.width + m[1] + m[3] + 'px', height: rect.height + m[0] + m[2] + 'px' });
  box.innerHTML = `<i class="sb-insp__p" style="left:${m[3]}px;top:${m[0]}px;width:${rect.width}px;height:${rect.height}px"><i class="sb-insp__c" style="left:${pd[3]}px;top:${pd[0]}px;right:${pd[1]}px;bottom:${pd[2]}px"></i></i>`;
  const tip = make('div', 'sb-insp__tip', layer);
  const cls = [...el.classList].find((c) => !c.startsWith('sb-'));
  tip.innerHTML = `<b>${el.tagName.toLowerCase()}</b>${cls ? `<i>.${cls}</i>` : ''}<span>${Math.round(rect.width)} × ${Math.round(rect.height)}</span>`;
  const below = rect.top + rect.height + 8;
  Object.assign(tip.style, { left: Math.max(4, rect.left) + 'px', top: below + 'px' });
  gsap.set([box, tip], { opacity: 0 });
  return [box, tip];
}

/* ── text scramble (glitch) ── */
function scramble(tl, units, at, dur) {
  units.forEach((u) => { u._t = u.textContent; });
  const n = units.length;
  const o = { p: 0 };
  tl.fromTo(units, { opacity: 0 }, { opacity: 1, duration: 0.01, stagger: (dur * 0.45) / n, ease: 'none' }, at);
  tl.fromTo(o, { p: 0 }, {
    p: 1, duration: dur, ease: 'none',
    onUpdate: () => units.forEach((u, i) => {
      const loc = (o.p - (i / n) * 0.5) / 0.5;
      if (loc >= 1) { if (u.textContent !== u._t) u.textContent = u._t; }
      else if (loc > 0) u.textContent = [...u._t].map((c) => (c === ' ' ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0])).join('');
    }),
    onComplete: () => units.forEach((u) => { u.textContent = u._t; }),
  }, at);
}

/* ── "hot reload" flash (live code) ── */
function flash(tl, el, at, color) {
  tl.fromTo(el, { outlineStyle: 'solid', outlineWidth: 2, outlineOffset: 3, outlineColor: color }, { outlineColor: 'rgba(0,0,0,0)', duration: 0.8, ease: 'power2.out', clearProps: 'outline,outlineOffset,outlineColor,outlineStyle,outlineWidth' }, at);
}

/* ── count-up helper ── */
function countUp(tl, el, at, d) {
  const src = el.textContent;
  const m = src.match(/[\d,.]+/);
  if (!m) return;
  const target = parseFloat(m[0].replace(/,/g, ''));
  const dec = (m[0].split('.')[1] || '').length;
  const comma = m[0].includes(',');
  const o = { v: 0 };
  const fmt = (v) => (comma ? v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : v.toFixed(dec));
  tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.3 }, at);
  tl.fromTo(o, { v: 0 }, { v: target, duration: 1.4 * d, ease: 'expo.out', onUpdate: () => { el.textContent = src.replace(m[0], fmt(o.v)); } }, at);
}

function drawStrokes(tl, el, at, d, ease = 'power2.inOut') {
  const strokes = [...el.querySelectorAll('path,line,polyline,polygon,circle,rect,ellipse')].filter((s) => !s.classList.contains('fill') && !s.closest('.fill'));
  const fills = el.querySelectorAll('.fill');
  strokes.forEach((s) => s.setAttribute('pathLength', '1'));
  const pOf = (i, e) => parseFloat(e.dataset.p) || 1; // data-p="0.8" draws part of the path (progress rings)
  if (strokes.length) tl.fromTo(strokes, { strokeDasharray: (i, e) => (pOf(i, e) < 1 ? `${pOf(i, e)} 1` : 1), strokeDashoffset: pOf }, { strokeDashoffset: 0, duration: 1.5 * d, ease, stagger: Math.min(0.08, 0.8 / strokes.length) }, at);
  if (fills.length) tl.fromTo(fills, { opacity: 0 }, { opacity: 1, duration: 0.6, stagger: 0.04 }, at + 0.6 * d);
}

/* ── per-element reveal: base (blueprint) + per-style overrides ── */
const BASE = {
  box: (tl, { el }, at, d) => { const r = radius(el); tl.fromTo(el, { clipPath: clipFrom(el.dataset.from || 'center', r) }, { clipPath: clipTo(r), duration: 0.95 * d, ease: 'expo.inOut', clearProps: 'clipPath' }, at); },
  media: (tl, { el }, at, d) => { const r = radius(el); tl.fromTo(el, { clipPath: clipFrom(el.dataset.from || 'bottom', r) }, { clipPath: clipTo(r), duration: 1.2 * d, ease: 'expo.inOut', clearProps: 'clipPath' }, at); },
  title: (tl, it, at, d) => tl.fromTo(it.units, { yPercent: 115, opacity: 0, rotate: 5 }, { yPercent: 0, opacity: 1, rotate: 0, duration: 1.1 * d, ease: 'expo.out', stagger: Math.min(0.03, 0.8 / it.units.length), clearProps: 'transform' }, at),
  text: (tl, it, at, d) => tl.fromTo(it.units, { opacity: 0, y: '0.45em', filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.8 * d, ease: 'power3.out', stagger: Math.min(0.025, 0.9 / it.units.length), clearProps: 'filter,transform' }, at),
  type: (tl, it, at) => tl.fromTo(it.units, { opacity: 0 }, { opacity: 1, duration: 0.01, ease: 'none', stagger: Math.min(0.025, 1 / it.units.length) }, at),
  pop: (tl, { el }, at, d) => tl.fromTo(el, { scale: 0.5, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.7 * d, ease: 'back.out(2.2)', clearProps: 'transform' }, at),
  line: (tl, { el }, at, d) => { const y = el.dataset.axis === 'y'; tl.fromTo(el, y ? { scaleY: 0, transformOrigin: '50% 0%' } : { scaleX: 0, transformOrigin: '0% 50%' }, y ? { scaleY: 1, duration: d, ease: 'expo.inOut' } : { scaleX: 1, duration: d, ease: 'expo.inOut' }, at); },
  fade: (tl, { el }, at, d) => tl.fromTo(el, { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: 0.9 * d, ease: 'power3.out', clearProps: 'transform' }, at),
  stagger: (tl, { el }, at, d) => tl.fromTo(el.children, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.85 * d, ease: 'power3.out', stagger: 0.06, clearProps: 'transform' }, at),
  grow: (tl, { el }, at, d) => tl.fromTo(el.children, { scaleY: 0, transformOrigin: '50% 100%' }, { scaleY: 1, duration: d, ease: 'expo.out', stagger: 0.04 }, at),
  draw: (tl, { el }, at, d) => drawStrokes(tl, el, at, d),
  count: (tl, { el }, at, d) => countUp(tl, el, at, d),
};

const quick = (tl, el, at) => tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.22, ease: 'power1.out' }, at);
const REVEAL = {
  code: {
    box: (tl, { el }, at) => quick(tl, el, at),
    media: (tl, { el }, at) => tl.fromTo(el, { opacity: 0, scale: 0.97 }, { opacity: 1, scale: 1, duration: 0.35, ease: 'power2.out', clearProps: 'transform' }, at),
    title: (tl, it, at) => tl.fromTo(it.units, { opacity: 0 }, { opacity: 1, duration: 0.01, ease: 'none', stagger: Math.min(0.018, 0.5 / it.units.length) }, at),
    text: (tl, it, at) => tl.fromTo(it.units, { opacity: 0 }, { opacity: 1, duration: 0.01, ease: 'none', stagger: Math.min(0.02, 0.45 / it.units.length) }, at),
    pop: (tl, { el }, at) => tl.fromTo(el, { opacity: 0, scale: 0.92 }, { opacity: 1, scale: 1, duration: 0.25, ease: 'power2.out', clearProps: 'transform' }, at),
    fade: (tl, { el }, at) => quick(tl, el, at),
    stagger: (tl, { el }, at) => tl.fromTo(el.children, { opacity: 0 }, { opacity: 1, duration: 0.15, stagger: 0.04 }, at),
    grow: (tl, { el }, at) => tl.fromTo(el.children, { scaleY: 0, transformOrigin: '50% 100%' }, { scaleY: 1, duration: 0.6, ease: 'power3.out', stagger: 0.025 }, at),
    draw: (tl, { el }, at) => drawStrokes(tl, el, at, 0.6, 'power1.inOut'),
  },
  stack: {
    box: (tl, { el }, at, d) => tl.fromTo(el, { opacity: 0, y: -90, rotate: () => gsap.utils.random(-4, 4) }, { opacity: 1, y: 0, rotate: 0, duration: 0.85 * d, ease: 'bounce.out', clearProps: 'transform' }, at),
    media: (tl, { el }, at, d) => tl.fromTo(el, { opacity: 0, y: -120 }, { opacity: 1, y: 0, duration: 0.95 * d, ease: 'bounce.out', clearProps: 'transform' }, at),
    title: (tl, it, at, d) => tl.fromTo(it.units, { yPercent: -160, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.75 * d, ease: 'back.out(2.4)', stagger: Math.min(0.025, 0.6 / it.units.length), clearProps: 'transform' }, at),
    text: (tl, it, at, d) => tl.fromTo(it.units, { y: -14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5 * d, ease: 'back.out(3)', stagger: Math.min(0.02, 0.6 / it.units.length), clearProps: 'transform' }, at),
    pop: (tl, { el }, at, d) => tl.fromTo(el, { opacity: 0, y: -60, scale: 0.8 }, { opacity: 1, y: 0, scale: 1, duration: 0.8 * d, ease: 'bounce.out', clearProps: 'transform' }, at),
    fade: (tl, { el }, at, d) => tl.fromTo(el, { opacity: 0, y: -50 }, { opacity: 1, y: 0, duration: 0.7 * d, ease: 'back.out(1.8)', clearProps: 'transform' }, at),
    stagger: (tl, { el }, at, d) => tl.fromTo(el.children, { opacity: 0, y: -50 }, { opacity: 1, y: 0, duration: 0.7 * d, ease: 'bounce.out', stagger: 0.07, clearProps: 'transform' }, at),
    grow: (tl, { el }, at, d) => tl.fromTo(el.children, { scaleY: 0, transformOrigin: '50% 100%' }, { scaleY: 1, duration: 1.1 * d, ease: 'elastic.out(1, .5)', stagger: 0.05 }, at),
  },
  glitch: {
    box: (tl, { el }, at) => tl.fromTo(el, { opacity: 0, x: -18, skewX: 14, filter: 'hue-rotate(120deg) saturate(4) contrast(1.4)' }, { opacity: 1, x: 0, skewX: 0, filter: 'hue-rotate(0deg) saturate(1) contrast(1)', duration: 0.5, ease: 'steps(6)', clearProps: 'filter,transform' }, at),
    media: (tl, { el }, at) => {
      tl.fromTo(el, { opacity: 0, clipPath: 'inset(40% 0% 45% 0%)', x: 24, filter: 'hue-rotate(180deg) saturate(5)' }, { opacity: 1, clipPath: 'inset(0% 0% 0% 0%)', x: 0, filter: 'hue-rotate(0deg) saturate(1)', duration: 0.6, ease: 'steps(7)', clearProps: 'clipPath,filter,transform' }, at);
    },
    title: (tl, it, at) => scramble(tl, it.units, at, 0.9),
    text: (tl, it, at) => scramble(tl, it.units, at, 0.7),
    type: (tl, it, at) => scramble(tl, it.units, at, 0.5),
    pop: (tl, { el }, at) => tl.fromTo(el, { opacity: 0, x: 10 }, { opacity: 1, x: 0, duration: 0.35, ease: 'steps(5)', clearProps: 'transform' }, at),
    fade: (tl, { el }, at) => tl.fromTo(el, { opacity: 0, x: -10 }, { opacity: 1, x: 0, duration: 0.35, ease: 'steps(5)', clearProps: 'transform' }, at),
    stagger: (tl, { el }, at) => tl.fromTo(el.children, { opacity: 0, x: -12 }, { opacity: 1, x: 0, duration: 0.3, ease: 'steps(4)', stagger: 0.05, clearProps: 'transform' }, at),
    line: (tl, { el }, at) => tl.fromTo(el, { scaleX: 0, transformOrigin: '0% 50%' }, { scaleX: 1, duration: 0.5, ease: 'steps(8)' }, at),
    grow: (tl, { el }, at) => tl.fromTo(el.children, { scaleY: 0, transformOrigin: '50% 100%' }, { scaleY: 1, duration: 0.5, ease: 'steps(6)', stagger: 0.03 }, at),
  },
  ink: {
    box: (tl, { el }, at, d) => { const r = radius(el); tl.fromTo(el, { clipPath: clipFrom(el.dataset.from === 'center' ? 'center' : 'left', r) }, { clipPath: clipTo(r), duration: 1.4 * d, ease: 'power4.inOut', clearProps: 'clipPath' }, at); },
    media: (tl, { el }, at, d) => { const r = radius(el); tl.fromTo(el, { clipPath: clipFrom('center', r), scale: 1.12 }, { clipPath: clipTo(r), scale: 1, duration: 1.8 * d, ease: 'power4.inOut', clearProps: 'clipPath,transform' }, at); },
    title: (tl, it, at, d) => tl.fromTo(it.units, { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.5 * d, ease: 'power4.out', stagger: Math.min(0.022, 0.7 / it.units.length), clearProps: 'transform' }, at),
    text: (tl, it, at, d) => tl.fromTo(it.units, { opacity: 0, filter: 'blur(6px)' }, { opacity: 1, filter: 'blur(0px)', duration: 1.3 * d, ease: 'power2.out', stagger: Math.min(0.015, 0.7 / it.units.length), clearProps: 'filter' }, at),
    pop: (tl, { el }, at, d) => tl.fromTo(el, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 1.1 * d, ease: 'power3.out', clearProps: 'transform' }, at),
    stagger: (tl, { el }, at, d) => tl.fromTo(el.children, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 1.1 * d, ease: 'power3.out', stagger: 0.09, clearProps: 'transform' }, at),
  },
  devtools: {
    box: (tl, { el }, at) => tl.fromTo(el, { opacity: 0, scale: 0.985 }, { opacity: 1, scale: 1, duration: 0.45, ease: 'power2.out', clearProps: 'transform' }, at),
    media: (tl, { el }, at) => tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'power2.out' }, at),
    text: (tl, it, at) => tl.fromTo(it.units, { opacity: 0 }, { opacity: 1, duration: 0.3, stagger: Math.min(0.012, 0.4 / it.units.length) }, at),
    title: (tl, it, at) => tl.fromTo(it.units, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out', stagger: Math.min(0.015, 0.5 / it.units.length), clearProps: 'transform' }, at),
  },
};

/* ── how a whole section appears ── */
function paintScene(tl, el, at, kind) {
  const r = radius(el);
  switch (kind) {
    case 'wipe': tl.fromTo(el, { clipPath: clipFrom(el.dataset.from || 'top', r) }, { clipPath: clipTo(r), duration: 1.0, ease: 'expo.inOut', clearProps: 'clipPath' }, at); break;
    case 'wipeLeft': tl.fromTo(el, { clipPath: clipFrom('left', r) }, { clipPath: clipTo(r), duration: 1.3, ease: 'power4.inOut', clearProps: 'clipPath' }, at); break;
    case 'glitch': tl.fromTo(el, { opacity: 0, x: -16, filter: 'hue-rotate(90deg) saturate(3)' }, { opacity: 1, x: 0, filter: 'hue-rotate(0deg) saturate(1)', duration: 0.45, ease: 'steps(5)', clearProps: 'filter,transform' }, at); break;
    case 'rise': tl.fromTo(el, { opacity: 0, y: 80 }, { opacity: 1, y: 0, duration: 0.8, ease: 'back.out(1.4)', clearProps: 'transform' }, at); break;
    case 'flash': tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.25 }, at); break;
    default: tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.45 }, at);
  }
}

/* ── finale: zoom to fit ── */
function overview(tl, at, { file }) {
  const root = document.documentElement;
  const body = document.body;
  const cap = make('div', 'sb-cap', root);
  gsap.set(cap, { opacity: 0 });
  const geo = () => {
    const docH = root.scrollHeight;
    const vh = innerHeight;
    const narrow = innerWidth < 700;
    const fit = (vh * 0.84) / docH;
    const zs = Math.min(0.6, narrow ? Math.max(fit, 0.3) : Math.max(fit, 0.16));
    const h = docH * zs;
    const y0 = h < vh ? (vh - h) / 2 : vh * 0.08;
    const y1 = h < vh ? y0 : vh * 0.92 - h;
    return { docH, zs, y0, y1 };
  };
  let g = null;
  tl.call(() => { g = geo(); root.classList.add('is-overview'); cap.textContent = `${file}  ·  ${innerWidth} × ${Math.round(g.docH)}`; }, null, at - 0.01);
  tl.set(body, { transformOrigin: '50% 0%' }, at);
  tl.to(body, { scale: () => g.zs, y: () => g.y0, borderRadius: () => 14 / g.zs, duration: 1.7, ease: 'expo.inOut' }, at);
  tl.fromTo(cap, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.6 }, at + 1.1);
  tl.to(body, { y: () => g.y1, duration: 2.2, ease: 'power2.inOut' }, at + 2.0);
  const t = at + 4.3;
  tl.to(cap, { opacity: 0, duration: 0.4 }, t);
  tl.to(body, { scale: 1, y: 0, borderRadius: 0, duration: 1.6, ease: 'expo.inOut' }, t);
  tl.call(() => { root.classList.remove('is-overview'); cap.remove(); }, null, t + 1.62);
  tl.set(body, { clearProps: 'transform,borderRadius,transformOrigin' }, t + 1.62);
  return t + 1.62;
}

/* ── HUD that lives in the parent page (device mockup): same API, posts messages ── */
function parentHud(rate, file, skin) {
  const post = (op, d = {}) => window.parent.postMessage({ sb: 'hud', op, ...d }, '*');
  post('begin', { file, skin });
  const counter = { n: 0 };
  let last = -1;
  let lastP = -1;
  return {
    loadSnippets(list) { post('load', { list }); },
    typeTo(tl, n, at, dur) {
      tl.to(counter, { n, duration: Math.max(0.01, dur), ease: 'none', onUpdate: () => {
        const k = Math.round(counter.n);
        if (k !== last) { last = k; post('shown', { n: k }); }
      } }, at);
    },
    intro(tl, at) {
      const command = launchCommand(file);
      const end = introEnd(at, command);
      const clock = { elapsed: 0 };
      tl.call(() => post('intro', { command }), null, at);
      tl.to(clock, { elapsed: end - at + 0.2, duration: end - at + 0.2, ease: 'none',
        onUpdate: () => post('introTime', { elapsed: clock.elapsed }) }, at);
      return end;
    },
    show(tl, at) { tl.call(() => post('show'), null, at); },
    hideCode(tl, at) { tl.call(() => post('hideCode'), null, at); },
    hideStatus(tl, at) { tl.call(() => post('hideStatus'), null, at); },
    status(name, i, n) { post('status', { name, i, n }); },
    progress(p) { const q = Math.round(p * 200) / 200; if (q !== lastP) { lastP = q; post('progress', { p: q }); } },
    done(n, secs) { post('done', { n, secs }); },
  };
}

/* ── main ── */
export async function build({ file = location.pathname.split('/').pop() || 'index.html', speed = 1, device, crowd: crowdOpt } = {}) {
  const rate = opts.speed * speed;
  const root = document.documentElement;
  const body = document.body;
  const phone = (device || root.dataset.kind) === 'phone';
  const siteId = file.split('/').pop().replace(/\.html$/, '');
  const photos = applyPhotos(siteId, phone);
  const app = phone ? createApp(siteId) : null;
  if (P.get('format') === 'reel') root.classList.add('web-reel');
  const styleName = crowdOpt || root.dataset.kind === 'crowd' ? 'crowd' : STYLES[opts.style] ? opts.style : STYLES[root.dataset.style] ? root.dataset.style : 'blueprint';
  const ST = STYLES[styleName];
  root.dataset.style = styleName;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  if (opts.static) {
    root.classList.remove('pre');
    root.classList.add('is-built');
    return;
  }
  root.classList.add('is-building', 'sb-style-' + styleName);
  window.scrollTo(0, 0);
  // the canvas colours live on <body>; copy them to <html> for the overview + split view
  const bs = getComputedStyle(body);
  ['--canvas', '--canvas-dot', '--wire', '--wire-ink'].forEach((v) => { const x = bs.getPropertyValue(v); if (x) root.style.setProperty(v, x.trim()); });
  const wireColor = bs.getPropertyValue('--wire').trim() || '#0d99ff';

  let recorder = null;
  if (opts.hold) {
    await new Promise((res) => {
      window.__builderStart = res;
      addEventListener('message', (e) => { if (e.data && e.data.type === 'sb:start') res(); });
    });
  } else if (opts.record) recorder = await recordGate();
  // Measure the actual cards after their images have replaced the CSS illustrations.
  await Promise.all([document.fonts.ready, photos]);
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

  if (phone) {
    // The device dock and the app share a clock for pause, skip and frame-by-frame capture.
    const dock = opts.hudParent && window.parent !== window && window.parent.document.querySelector('.dv-dock');
    if (dock) dock.replaceChildren();
    const hud = dock && opts.hud ? createHud({ file, parent: dock }) : null;
    if (hud && !opts.code) hud.root.querySelector('.sb-code').remove();
    const tl = appTimeline(app, hud, opts, rate);
    return playTimeline(tl, { recorder, file, rate, root, phone });
  }

  const visible = (el) => el.getClientRects().length > 0;
  const scenes = [...document.querySelectorAll('[data-scene]')].filter(visible);
  const vh = innerHeight;
  const docH = root.scrollHeight;

  const parentMode = opts.hudParent && window.parent !== window;
  const hud = !opts.hud ? null : parentMode ? parentHud(rate, file, ST.skin) : createHud({ file, skin: ST.skin });
  if (hud && !opts.code && !parentMode) document.querySelector('.sb-code')?.remove();

  // the page can be shown scaled inside a frame: live-code split (editor left) or the multiplayer canvas
  const split = !!(ST.split && hud && opts.code && !parentMode && !phone && innerWidth >= 1000);
  const crowd = !!ST.crowd && !phone;
  let S = 1, FX = 0, FY = 0;
  if (split) {
    S = 0.6; FY = 16;
    const edW = Math.round(innerWidth * (1 - S) - 48);
    FX = edW + 32;
    root.classList.add('sb-split');
    root.style.setProperty('--edw', edW + 'px');
  }
  if (crowd) {
    const wide = innerWidth >= 1100;
    const L = wide ? 236 : 0, R = wide && hud && opts.code ? 340 : 0;
    S = (innerWidth - L - R - 72) / innerWidth;
    FX = L + 36; FY = 48 + 46;
    root.classList.add('sb-crowd');
  }
  const framed = split || crowd;

  // overlay layers
  const layer = make('div', 'sb-layer', body);
  layer.style.height = docH + 'px';
  const guides = ST.guides ? make('div', 'sb-guides', root) : null;
  let guideCols = [];
  if (guides) {
    const gIn = make('div', 'sb-guides__in', guides);
    const cols = parseInt(getComputedStyle(gIn).getPropertyValue('--cols')) || 12;
    guideCols = Array.from({ length: cols }, () => make('i', '', gIn));
  }
  const padL = (el) => parseFloat(getComputedStyle(el).paddingLeft) || 0;
  const padR = (el) => parseFloat(getComputedStyle(el).paddingRight) || 0;

  // measure everything first (overlays need final layout), then split text
  const plan = scenes.map((scene) => {
    const tags = [];
    const sceneWire = makeWire(layer, scene, 'box', true, tags, ST.wire);
    const rect = docRect(scene);
    const items = [...scene.querySelectorAll('[data-b]')].filter(visible).map((el) => {
      const type = el.dataset.b;
      const r = docRect(el);
      return { el, type, rect: r, wire: makeWire(layer, el, type, false, tags, ST.wire), insp: ST.cursor === 'inspect' && r.width > 8 ? makeInspect(layer, el, r) : null };
    });
    const set = new Set(items.map((it) => it.el));
    const code = codeLines(scene, (el) => set.has(el));
    return { scene, name: scene.dataset.scene || scene.className || 'section', rect, pl: padL(scene), pr: padR(scene), sceneWire, items, code, fixed: scene.dataset.fixed || (getComputedStyle(scene).position === 'fixed' ? 'fixed' : '') };
  });
  plan.forEach((p) => p.items.forEach((it) => {
    if (it.type === 'title') it.units = splitText(it.el, 'chars');
    else if (it.type === 'text') it.units = splitText(it.el, 'words');
    else if (it.type === 'type') it.units = splitText(it.el, 'letters');
  }));

  const lists = plan.map((p) => p.code.lines);
  const lay = snippetLayout(lists);
  if (hud && opts.code) hud.loadSnippets(lists);

  const tl = gsap.timeline({ paused: true });
  let T = 0.25;

  // camera (layout px) — keeps the part being built on screen, never overlaps scroll tweens
  const VH = (vh - FY - 16) / S;
  const maxScroll = Math.max(0, docH - VH);
  let cam = 0;
  let scrollFree = 0;
  const camTo = (y, at, dur = 1.0) => {
    y = clamp(Math.round(y), 0, maxScroll);
    if (Math.abs(y - cam) < 6) return 0;
    const start = Math.max(at, scrollFree);
    tl.to(window, { scrollTo: { y: y * S, autoKill: false }, duration: dur, ease: 'power2.inOut' }, start);
    cam = y;
    scrollFree = start + dur;
    return scrollFree;
  };
  let safeH = VH;
  const codeEl = document.querySelector('.sb-code');
  if (hud && codeEl && !split && codeEl.offsetWidth > innerWidth * 0.6) {
    const tops = [...document.querySelectorAll('.sb-code, .sb-status')].map((e) => e.getBoundingClientRect().top);
    safeH = Math.max(vh * 0.45, Math.min(...tops) - 8);
    if (crowd) safeH = Math.max(VH * 0.4, (Math.min(...tops) - 8 - FY) / S);
  }
  const bottomBars = [...document.querySelectorAll('[data-fixed="bottom"]')].map((e) => e.getBoundingClientRect().height);
  if (bottomBars.length) safeH = Math.min(safeH, vh - Math.max(...bottomBars) - 6);
  const safeTop = Math.max(0, ...[...document.querySelectorAll('[data-sticky="top"]')].map((e) => e.getBoundingClientRect().height));
  const ensure = (r, at) => {
    const top = r.top, bottom = r.top + r.height;
    if (bottom > cam + safeH * 0.96 || top < cam + safeTop) return camTo(Math.min(bottom - safeH * 0.9, top - safeTop - VH * 0.05), at);
    return 0;
  };

  const cursor = ST.cursor && opts.cursor ? createCursor(layer, { name: phone || ST.cursor === 'inspect' ? '' : opts.name, touch: phone }) : null;

  // multiplayer crew: coloured cursors live on the canvas (outside the scaled page), positions mapped to it
  const mx = (x) => x * S + FX;
  const my = (y) => y * S + FY;
  let crew = [];
  let chrome = null;
  let clayer = null;
  if (crowd) {
    clayer = make('div', 'fg-cur', root);
    crew = [[opts.name || 'Tornike', '#0d99ff'], ...CREW].map(([n, c]) => createCursor(clayer, { name: n, color: c }));
    chrome = crowdChrome(root, { file, names: plan.map((p) => p.name), crew, FX, FY, S });
  }
  const pick = () => crew.reduce((a, b) => (b.free < a.free ? b : a));
  const wander = (c, until) => {
    if (until - c.free < 1.2) return;
    const x = FX + (0.08 + Math.random() * 0.84) * innerWidth * S;
    const y = cam * S + FY + (0.08 + Math.random() * 0.8) * Math.min(vh - FY - 40, safeH * S * 0.9);
    c.move(tl, c.free + 0.15, x, y, Math.min(1.5, until - c.free - 0.35), 'sine.inOut');
  };

  // intro: `npm run dev`
  if (hud && opts.intro) T = hud.intro(tl, T);
  if (framed) {
    tl.fromTo(body, { x: 0, y: 0, scale: 1, transformOrigin: '0% 0%', borderRadius: 0 }, { x: FX, y: FY, scale: S, borderRadius: (crowd ? 4 : 14) / S, duration: 1.0, ease: 'expo.inOut' }, T);
    if (chrome) {
      tl.fromTo(chrome.els, { opacity: 0, y: (i) => (i === 0 ? -20 : 0), x: (i) => (i === 1 ? -40 : 0) }, { opacity: 1, x: 0, y: 0, duration: 0.7, ease: 'expo.out', stagger: 0.08 }, T + 0.3);
      // the crew flies in from every edge
      crew.forEach((c, k) => {
        const edge = k % 4;
        const from = [edge === 0 ? -60 : edge === 1 ? innerWidth + 60 : Math.random() * innerWidth, edge === 2 ? -60 : edge === 3 ? vh + 60 : Math.random() * vh];
        c.show(tl, T + 0.5 + k * 0.09, FX + (0.1 + Math.random() * 0.8) * innerWidth * S, FY + (0.15 + Math.random() * 0.6) * (vh - FY - 40), from);
      });
    }
    T += 0.6;
  }
  if (guideCols.length) tl.fromTo(guideCols, { scaleY: 0, transformOrigin: '50% 0%' }, { scaleY: 1, duration: 1.1, ease: 'expo.inOut', stagger: 0.035 }, T);
  if (hud) hud.show(tl, T + 0.1);
  if (cursor) cursor.show(tl, T + 0.2, innerWidth * 0.62, vh * 0.42);
  T += crowd ? 1.2 : 0.5;

  // multiplayer: someone carries the element in, or clicks into it and types
  const TEXTUAL = new Set(['title', 'text', 'type', 'count']);
  const carry = (it, t) => {
    const c = pick();
    const r = it.rect;
    if (TEXTUAL.has(it.type)) {
      const tClick = t - 0.1;
      const from = Math.max(c.free + 0.05, tClick - 0.7);
      wander(c, from);
      const f2 = Math.max(c.free, from);
      c.move(tl, f2, mx(r.left + 2), my(r.top + Math.min(r.height * 0.5, 28)), Math.max(0.2, tClick - f2));
      c.click(tl, tClick);
      const n = it.units ? it.units.length : 8;
      const dur = it.type === 'count' ? 0.7 : clamp(n * 0.035, 0.35, 1.8);
      c.move(tl, t, mx(r.left + Math.min(r.width, 640)), my(r.top + Math.min(r.height * 0.5, 28)), dur, 'none');
      c.free = t + dur;
      if (it.type === 'count') countUp(tl, it.el, t, 0.7);
      else tl.fromTo(it.units, { opacity: 0 }, { opacity: 1, duration: 0.01, ease: 'none', stagger: dur / Math.max(1, n) }, t);
      return;
    }
    const gx = r.left + Math.min(r.width * 0.3, 120), gy = r.top + Math.min(r.height * 0.35, 40);
    const sign = r.left + r.width / 2 < innerWidth / 2 ? -1 : 1;
    let dx = sign * (150 + Math.random() * 230);
    if (gx + dx < 24 || gx + dx > innerWidth - 24) dx = -dx;
    dx = clamp(gx + dx, 24, innerWidth - 24) - gx;
    const dy = (Math.random() - 0.5) * 240;
    const dragDur = 0.7, tGrab = t - dragDur;
    const from = Math.max(c.free + 0.05, tGrab - 0.6);
    wander(c, from);
    const f2 = Math.max(c.free, from);
    c.move(tl, f2, mx(gx + dx), my(gy + dy), Math.max(0.2, tGrab - f2));
    c.press(tl, tGrab);
    tl.fromTo(it.el, { opacity: 0 }, { opacity: 1, duration: 0.12 }, tGrab);
    tl.fromTo(it.el, { x: dx, y: dy, rotate: sign * 3 }, { x: 0, y: 0, rotate: 0, duration: dragDur, ease: 'power2.inOut' }, tGrab);
    tl.set(it.el, { outline: `${2 / S}px solid ${c.color}`, outlineOffset: '2px' }, tGrab);
    tl.set(it.el, { clearProps: 'outline,outlineOffset' }, t + 0.25);
    c.move(tl, tGrab, mx(gx), my(gy), dragDur, 'power2.inOut');
    c.release(tl, t);
    tl.fromTo(it.el, { scale: 1.035 }, { scale: 1, duration: 0.4, ease: 'back.out(3)', clearProps: 'transform' }, t);
    if (it.type === 'grow') BASE.grow(tl, it, t, 0.8);
    if (it.type === 'draw') BASE.draw(tl, it, t, 0.8);
    c.free = t + 0.1;
  };

  let lastInsp = -1;
  plan.forEach((p, i) => {
    const s0 = T;
    const [c0, c1] = lay.ranges[i];
    const ends = lay.ends[i];
    // typing speed: fast-forwarded but readable — each section takes ~1.8–6 s of code
    const target = clamp(1.0 + 0.26 * p.items.length, 1.8, 6) * ST.pace;
    const cps = Math.max(70, (c1 - c0) / target);
    const type = (n, at, dur) => { if (hud && opts.code) hud.typeTo(tl, n, at, dur); };

    if (hud) tl.call(() => hud.status(p.name, i + 1, plan.length), null, s0);
    if (chrome) tl.call(() => chrome.set(i), null, s0);
    if (p.fixed) {
      const dy = cam; // pinned bars stay in the viewport
      if (dy) {
        [...p.sceneWire, ...p.items.flatMap((it) => [...it.wire, ...(it.insp || [])])].forEach((n) => { n.style.top = parseFloat(n.style.top) + dy + 'px'; });
        p.rect = { ...p.rect, top: p.rect.top + dy };
        p.items.forEach((it) => { it.rect = { ...it.rect, top: it.rect.top + dy }; });
      }
    }
    const camEnd = p.fixed ? 0 : ensure({ top: p.rect.top, height: Math.min(p.rect.height, VH * 0.7) }, s0 - 0.3);

    // blueprint / classic: wireframe + designer drags the frame
    let tt = Math.max(s0 + 0.1, camEnd - 0.3);
    if (ST.wire) {
      drawWires(tl, [...p.sceneWire, ...p.items.flatMap((it) => it.wire)], tt, 0.8);
      if (cursor && ST.cursor === 'design') {
        const top = p.rect.top + 10;
        const bottom = p.fixed ? p.rect.top + p.rect.height - 10 : Math.min(p.rect.top + p.rect.height, cam + safeH * 0.9) - 10;
        const fr = { left: p.rect.left + Math.max(12, p.pl), top, width: p.rect.width - Math.max(12, p.pl) - Math.max(12, p.pr), height: Math.max(30, bottom - top) };
        const go = Math.max(tt - 0.5, cursor.free + 0.05);
        cursor.move(tl, go, fr.left, fr.top, Math.max(0.2, tt - go));
        cursor.drag(tl, tt, fr, 0.8);
      }
      tt += ST.wire === 'full' ? 0.45 : 0.2;
    }

    const designSelect = (it, t) => {
      if (cursor && ST.cursor === 'design' && SELECTABLE.has(it.type) && it.rect.width > 6 && it.rect.height < safeH * 0.92) {
        const start = Math.max(t - 0.42, cursor.free + 0.04);
        if (start <= t - 0.12) { cursor.select(tl, start, it.rect, t - start); if (it.type === 'pop') cursor.click(tl, t); }
      }
    };

    /* ── classic (v3): fixed rhythm, code types alongside ── */
    if (ST.timing === 'cascade') {
      const paintAt = s0 + 0.55;
      paintScene(tl, p.scene, paintAt, 'wipe');
      if (p.sceneWire.length) tl.to(p.sceneWire, { opacity: 0, duration: 0.6 }, paintAt + 0.7);
      let t = paintAt + 0.4;
      p.items.forEach((it) => {
        t += parseFloat(it.el.dataset.gap) || 0;
        if (!p.fixed) ensure(it.rect, t - 0.4);
        designSelect(it, t);
        BASE[it.type]?.(tl, it, t, parseFloat(it.el.dataset.dur) || 1);
        if (it.wire.length) tl.to(it.wire, { opacity: 0, duration: 0.4, ease: 'power1.out' }, t + (it.type === 'box' || it.type === 'media' ? 0.3 : 0.05));
        t += (STEP[it.type] ?? 0.12) * 1.25;
      });
      const sceneEnd = Math.max(t + 0.5, paintAt + 1.2);
      type(c1, s0, sceneEnd - s0);
      T = sceneEnd;
      return;
    }

    // the section's opening tag is typed → the section paints
    let cur = c0;
    const seg = (to, minEnd = 0) => {
      const dur = Math.max(0, to - cur) / cps;
      const end = Math.max(tt + dur, minEnd);
      type(to, tt, end - tt);
      cur = Math.max(cur, to);
      tt = end;
      return end;
    };
    let paintAt;
    if (crowd) {
      // someone draws the section's frame with the rectangle tool
      const c = pick();
      const top = p.rect.top + 6;
      const bottom = Math.min(p.rect.top + p.rect.height, cam + safeH * 0.92) - 6;
      const fr = { left: mx(p.rect.left + 6), top: my(top), width: (p.rect.width - 12) * S, height: Math.max(20, (bottom - top) * S) };
      const from = Math.max(c.free + 0.05, tt - 0.6);
      c.move(tl, from, fr.left, fr.top, Math.max(0.2, tt - from));
      const t0 = Math.max(tt, c.free, camEnd + 0.05);
      c.drag(tl, t0, fr, 0.9);
      tl.fromTo(p.scene, { clipPath: 'inset(0% 100% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9, ease: 'power3.inOut', clearProps: 'clipPath' }, t0);
      c.hideSelection(tl, t0 + 1.1);
      c.free = t0 + 0.9;
      paintAt = seg(ends[0], t0 + 0.9);
    } else {
      paintAt = seg(ends[0]);
      paintScene(tl, p.scene, paintAt, ST.paint);
    }
    if (p.sceneWire.length) tl.to(p.sceneWire, { opacity: 0, duration: 0.6 }, paintAt + 0.7);
    tt = paintAt + (ST.paint === 'wipe' || ST.paint === 'wipeLeft' ? 0.3 : 0.12);

    // every element appears as soon as its own line of code is complete
    p.items.forEach((it) => {
      const ln = p.code.lineOf.get(it.el);
      const to = ln != null ? ends[ln] : cur;
      tt += parseFloat(it.el.dataset.gap) || 0;
      const lineDone = tt + Math.max(0, to - cur) / cps;
      const camReady = p.fixed ? 0 : ensure(it.rect, lineDone - 0.35);
      const minGap = crowd ? 0.28 : 0.06;
      const t = seg(to, Math.max(camReady ? camReady - 0.2 : 0, tt + minGap));

      if (crowd) { carry(it, t); tt = t; return; }
      designSelect(it, t);
      if (it.insp && t - lastInsp > 0.22 && it.rect.height < safeH) {
        lastInsp = t;
        tl.to(it.insp, { opacity: 1, duration: 0.1 }, t - 0.28);
        tl.to(it.insp, { opacity: 0, duration: 0.3 }, t + 0.35);
        if (cursor) {
          const cx = it.rect.left + Math.min(it.rect.width * 0.5, 160), cy = it.rect.top + Math.min(it.rect.height * 0.5, 60);
          cursor.move(tl, Math.max(t - 0.45, cursor.free), cx, cy, Math.max(0.12, Math.min(0.35, t - Math.max(t - 0.45, cursor.free))));
          if (phone) cursor.click(tl, t);
        }
      }
      const d = parseFloat(it.el.dataset.dur) || 1;
      const fn = (REVEAL[styleName] && REVEAL[styleName][it.type]) || BASE[it.type];
      if (fn) fn(tl, it, t, d);
      if (styleName === 'code' && !['title', 'text', 'type', 'count', 'line'].includes(it.type)) flash(tl, it.el, t, wireColor);
      if (it.wire.length) tl.to(it.wire, { opacity: 0, duration: 0.4, ease: 'power1.out' }, t + (it.type === 'box' || it.type === 'media' ? 0.3 : 0.05));
      tt = t;
    });

    // closing tags
    seg(c1);
    T = Math.max(tt + (crowd ? 0.6 : 0.35), paintAt + 0.9);
  });

  // outro
  const total = T;
  if (guideCols.length) tl.to(guideCols, { scaleY: 0, transformOrigin: '50% 100%', duration: 0.8, ease: 'expo.inOut', stagger: 0.025 }, T);
  if (cursor) cursor.hide(tl, T);
  if (crowd) {
    tl.call(() => chrome.done(), null, T);
    crew.forEach((c, k) => { const edge = k % 4; c.leave(tl, T + 0.4 + k * 0.07, edge === 0 ? -80 : edge === 1 ? innerWidth + 80 : c.x, edge === 2 ? cam * S - 80 : edge === 3 ? cam * S + vh + 80 : c.y); });
  }
  if (hud) {
    tl.call(() => hud.done(plan.length, total / rate), null, T);
    hud.hideCode(tl, T + (framed ? 0.9 : 0.2));
  }
  tl.call(() => { root.classList.remove('is-building'); root.classList.add('is-built'); }, null, T + 0.4);
  let end = T + 1;
  if (cam > 0) {
    const st = Math.max(T + 0.6, scrollFree);
    const d = Math.min(2.6, 1.1 + cam / 2400);
    tl.to(window, { scrollTo: { y: 0, autoKill: false }, duration: d, ease: 'power3.inOut' }, st);
    end = st + d;
  }
  if (framed) {
    // the editor / canvas closes, the page expands to the full window
    if (chrome) tl.to(chrome.els, { opacity: 0, duration: 0.4 }, end - 0.2);
    tl.to(body, { x: 0, y: 0, scale: 1, borderRadius: 0, duration: 1.1, ease: 'expo.inOut' }, end);
    tl.call(() => root.classList.remove('sb-split', 'sb-crowd'), null, end + 1.1);
    tl.set(body, { clearProps: 'transform,borderRadius,transformOrigin' }, end + 1.11);
    end += 1.15;
  }
  if (hud) hud.hideStatus(tl, opts.overview ? end - 0.2 : T + 2.6);
  tl.call(() => { layer.remove(); guides?.remove(); clayer?.remove(); }, null, end + 0.05);

  // finale — zoom out to the whole page on the canvas, then back into the hero
  if (opts.overview) end = overview(tl, end + 0.35, { file });

  if (hud) tl.eventCallback('onUpdate', () => hud.progress(Math.min(1, tl.time() / total)));
  return playTimeline(tl, { recorder, file, rate, root, phone });
}

function playTimeline(tl, { recorder, file, rate, root, phone }) {
  tl.eventCallback('onComplete', () => {
    if (recorder) setTimeout(() => recorder.stop(file.replace(/\.html$/, '').replace(/\//g, '-') + '-build'), 900);
    if (window.parent !== window) window.parent.postMessage({ type: 'sb:done' }, '*');
    if (opts.loop && !recorder) setTimeout(() => location.reload(), 2500);
  });

  root.classList.remove('pre');
  if (recorder) recorder.start();
  tl.timeScale(rate);
  if (P.has('render')) {
    window.__renderFrame = seconds => {
      tl.time(seconds * rate, false);
      for (const a of document.getAnimations()) {
        if (a.playState !== 'paused') a.pause();
        a.currentTime = seconds * 1000;
      }
    };
  } else tl.play();

  addEventListener('keydown', (e) => {
    if (e.target.closest?.('input,textarea,select,[contenteditable]')) return;
    if (phone && opts.hudParent && window.parent !== window && ['ArrowLeft', 'ArrowRight', 'KeyR', 'KeyH'].includes(e.code)) {
      e.preventDefault();
      window.parent.postMessage({ type: 'sb:key', code: e.code }, location.origin);
      return;
    }
    if (e.code === 'Space') { e.preventDefault(); tl.paused(!tl.paused()); }
    if (e.key === 'r' || e.key === 'R') location.reload();
    if (e.key === 'h' || e.key === 'H') root.classList.toggle('sb-nohud');
    if (e.key === 's' || e.key === 'S') tl.progress(1, false);
  });
  let rz;
  const width = innerWidth;
  addEventListener('resize', () => {
    if (!root.classList.contains('is-building') || (phone && width === innerWidth)) return;
    clearTimeout(rz);
    rz = setTimeout(() => location.reload(), 400);
  });

  window.__builder = tl; // handy for debugging / scrubbing
  return tl;
}
