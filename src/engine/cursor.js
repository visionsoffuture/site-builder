// Figma-style cursors: designer cursor (drag frames, select with handles + W×H), phone "finger",
// and coloured multiplayer cursors with name tags (crowd mode).
import gsap from 'gsap';

const make = (tag, cls, parent) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (parent) parent.appendChild(e);
  return e;
};

export function createCursor(layer, { name, touch = false, color } = {}) {
  const sel = make('div', 'sb-sel', layer);
  sel.innerHTML = '<i></i><i></i><i></i><i></i><b></b>';
  const badge = sel.querySelector('b');
  const cur = make('div', 'sb-cursor' + (touch ? ' sb-cursor--touch' : '') + (color ? ' sb-cursor--mp' : ''), layer);
  if (color) { cur.style.setProperty('--wire', color); sel.style.setProperty('--wire', color); }
  const fill = color || '#111';
  cur.innerHTML = touch ? '<div class="sb-ripple"></div><div class="sb-finger"></div>' : `<div class="sb-ripple"></div>
    <svg viewBox="0 0 24 24"><path d="M4.5 2.8v17.4l4.7-4.5 3.1 7 3.2-1.4-3.1-6.9h6.5z" fill="${fill}" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg>
    ${name ? `<span>${name.replace(/[<>&]/g, '')}</span>` : ''}`;
  const ripple = cur.querySelector('.sb-ripple');
  gsap.set([cur, sel], { opacity: 0 });
  gsap.set(sel, { left: 0, top: 0, width: 0, height: 0 });

  const size = () => { badge.textContent = `${Math.round(gsap.getProperty(sel, 'width'))} × ${Math.round(gsap.getProperty(sel, 'height'))}`; };
  let free = 0;
  let px = 0, py = 0;

  const api = {
    el: cur,
    name,
    color,
    get free() { return free; },
    set free(v) { free = v; },
    get x() { return px; },
    get y() { return py; },
    show(tl, at, x, y, from) {
      if (from) {
        tl.set(cur, { x: from[0], y: from[1], opacity: 1, scale: 1 }, at);
        tl.to(cur, { x, y, duration: 0.9, ease: 'power3.out' }, at);
        free = at + 0.9;
      } else {
        tl.set(cur, { x, y }, at);
        tl.fromTo(cur, { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.45, ease: 'back.out(2.4)' }, at);
        free = at + 0.45;
      }
      px = x; py = y;
    },
    move(tl, at, x, y, dur = 0.5, ease = 'power3.inOut') {
      tl.to(cur, { x, y, duration: dur, ease }, at);
      px = x; py = y;
      free = Math.max(free, at + dur);
    },
    press(tl, at) { tl.to(cur, { scale: 0.84, duration: 0.08 }, at); },
    release(tl, at) {
      tl.to(cur, { scale: 1, duration: 0.15, ease: 'back.out(3)' }, at);
      tl.fromTo(ripple, { scale: 0.3, opacity: 0.8 }, { scale: 1.7, opacity: 0, duration: 0.5, ease: 'power2.out' }, at);
    },
    /** frame tool: press at top-left, drag to bottom-right */
    drag(tl, at, r, dur = 0.8) {
      tl.set(sel, { left: r.left, top: r.top, width: 0, height: 0, opacity: 1 }, at);
      tl.to(cur, { scale: 0.88, duration: 0.1 }, at);
      tl.to(sel, { width: r.width, height: r.height, duration: dur, ease: 'power3.inOut', onUpdate: size }, at);
      api.move(tl, at, r.left + r.width, r.top + r.height, dur);
      tl.to(cur, { scale: 1, duration: 0.15 }, at + dur);
    },
    /** click-select an element */
    select(tl, at, r, dur = 0.42) {
      tl.to(sel, { left: r.left, top: r.top, width: r.width, height: r.height, opacity: 1, duration: dur, ease: 'power3.inOut', onUpdate: size }, at);
      if (touch) api.move(tl, at, r.left + r.width / 2, r.top + r.height / 2, dur);
      else api.move(tl, at, r.left + Math.min(r.width * 0.62, r.width - 10), r.top + Math.min(r.height * 0.64, r.height - 8), dur);
      if (touch) api.click(tl, at + dur - 0.05); // every selection is a tap on a phone
    },
    click(tl, at) {
      tl.to(cur, { scale: 0.8, duration: 0.09, yoyo: true, repeat: 1, ease: 'power1.inOut' }, at);
      tl.fromTo(ripple, { scale: 0.3, opacity: 0.9 }, { scale: 1.9, opacity: 0, duration: 0.55, ease: 'power2.out' }, at);
    },
    hideSelection(tl, at) { tl.to(sel, { opacity: 0, duration: 0.3 }, at); },
    hide(tl, at) { tl.to([cur, sel], { opacity: 0, duration: 0.45 }, at); },
    /** fly off-screen and vanish */
    leave(tl, at, x, y) { tl.to(cur, { x, y, duration: 0.9, ease: 'power3.in' }, at); tl.to([cur, sel], { opacity: 0, duration: 0.3 }, at + 0.7); },
  };
  return api;
}
