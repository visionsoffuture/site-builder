// Shared player for reel.html and device.html: loads a site into an iframe, plays one site or a
// montage with title cards, and (optionally) records it all to one video file.
import { SITES } from '../sites/registry.js';
import { recordGate } from '../engine/recorder.js';

export const siteOf = (id) => SITES.find((x) => x.id === id) || { id, name: id, kind: '', bg: '#111', ink: '#fff', accent: '#0d99ff', font: 'serif' };
export function idsFrom(arg) {
  const available = SITES.map(s => s.id);
  const ids = arg === 'all' ? available : arg.split(',').filter(id => available.includes(id));
  return ids.length ? ids : available.slice(0, 1);
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const EASE = 'cubic-bezier(.77,0,.18,1)';

export function createCard(parent) {
  const card = document.createElement('div');
  card.className = 'st-card';
  card.innerHTML = '<div class="st-card__in"><span class="st-card__n"></span><span class="st-card__name"></span><span class="st-card__kind"></span><span class="st-card__bar"><i></i></span></div>';
  parent.appendChild(card);
  return {
    async show(s, i, total, label = '') {
      Object.entries({ '--bg': s.bg, '--ink': s.ink, '--accent': s.accent, '--font': s.font }).forEach(([k, v]) => card.style.setProperty(k, v));
      card.querySelector('.st-card__n').textContent = `${String(i + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}${label ? ' · ' + label : ''}`;
      card.querySelector('.st-card__name').textContent = s.name;
      card.querySelector('.st-card__kind').textContent = s.kind;
      card.animate([{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 650, easing: EASE, fill: 'forwards' });
      card.querySelector('.st-card__in').animate([{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: 250, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' });
      card.querySelector('.st-card__bar i').animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 1300, delay: 300, easing: EASE, fill: 'both' });
      await wait(650);
    },
    async hide() {
      card.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 100% 0)' }], { duration: 650, easing: EASE, fill: 'forwards' });
      await wait(400);
    },
  };
}

/**
 * @param {object} o
 *  frame      iframe element
 *  ids        site ids to play
 *  urlFor     (id, i, hold) => page URL
 *  card       createCard() result (montage title cards)
 *  label      text after the counter on title cards ("phone")
 *  record     record the run (one click → downloads when finished)
 *  cropEl     element to crop the recording to
 *  onSite     (site, i) => void — called before each site loads
 *  fileName   base name of the downloaded video
 */
export async function play({ frame, ids, urlFor, card, label = '', record = false, cropEl, onSite, fileName = 'site-builder' }) {
  const montage = ids.length > 1;
  const load = (src) => new Promise((res) => { frame.addEventListener('load', res, { once: true }); frame.src = src; });
  const done = () => new Promise((res) => {
    const on = (e) => { if (e.data && e.data.type === 'sb:done' && e.source === frame.contentWindow) { removeEventListener('message', on); res(); } };
    addEventListener('message', on);
  });
  const start = () => { frame.contentWindow.postMessage({ type: 'sb:start' }, '*'); frame.focus(); };
  const hold = montage || record;

  if (!hold) { onSite?.(siteOf(ids[0]), 0); await load(urlFor(ids[0], 0, false)); frame.focus(); return; }

  let rec = null;
  onSite?.(siteOf(ids[0]), 0);
  if (montage) await card.show(siteOf(ids[0]), 0, ids.length, label);
  await load(urlFor(ids[0], 0, true));
  if (record) {
    rec = await recordGate({ cropEl, label: montage ? `Record ${ids.length}-site montage` : 'Start recording' });
    if (rec) rec.start();
  }
  for (let i = 0; i < ids.length; i++) {
    if (montage) {
      if (i > 0) { onSite?.(siteOf(ids[i]), i); await card.show(siteOf(ids[i]), i, ids.length, label); await load(urlFor(ids[i], i, true)); }
      await wait(700);
      await card.hide();
    }
    const finished = done();
    start();
    await finished;
    await wait(montage ? 1400 : 900);
  }
  if (rec) await rec.stop(fileName);
}
