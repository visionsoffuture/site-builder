import { slots } from './slots.js';
import { photo } from './files.js';
import './photos.css';

function place(frame, keys, site) {
  const key = keys.shift();
  if (!key) return;
  const file = photo(site, key);
  if (!file) return place(frame, keys, site);
  return new Promise(resolve => {
    const image = new Image();
    image.decoding = 'async';
    image.fetchPriority = key.startsWith('hero') ? 'high' : 'auto';
    image.onload = () => {
      frame.style.setProperty('--photo', 'url(' + JSON.stringify(file.url) + ')');
      frame.dataset.photo = file.filename;
      frame.classList.add('has-photo');
      resolve();
    };
    image.onerror = () => resolve(place(frame, keys, site));
    image.src = file.url;
  });
}

export function applyPhotos(site, phone) {
  const pending = [];
  for (const { key, selector, index, only } of slots[site] || []) {
    if (only && only !== (phone ? 'phone' : 'web')) continue;
    const keys = phone && key === 'hero' ? ['hero-phone', key] : [key];
    if (site === 'atlas' && key === 'hero') keys.push('svaneti');
    if (site === 'atlas' && key === 'svaneti') keys.push('hero');
    if (!keys.some(name => photo(site, name))) continue;
    const frame = document.querySelectorAll(selector)[index];
    if (frame) pending.push(place(frame, keys, site));
  }
  return Promise.all(pending);
}
