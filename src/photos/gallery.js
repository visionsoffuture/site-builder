import '@fontsource/noto-sans-georgian/400.css';
import '@fontsource/noto-sans-georgian/600.css';
import '@fontsource/inter/600.css';
import { SITES } from '../sites/registry.js';
import { photoList } from './slots.js';
import { photo } from './files.js';
import './gallery.css';

const sites = [...SITES].sort((a, b) => a.id.localeCompare(b.id));
const requested = new URLSearchParams(location.search).get('site');
const site = sites.find(s => s.id === requested) || sites[0];
const { id, name } = site;
const get = selector => document.querySelector(selector);

document.title = name + ' · ფოტოები';
get('h1').textContent = name;
get('#folder').textContent = 'photos/' + id + '/';
get('#web').href = '/web/' + id + '.html?static';
get('#phone').href = '/phone/' + id + '.html?static';
get('nav').innerHTML = sites.map(s => `
  <a href="?site=${s.id}" ${s.id === id ? 'aria-current="page"' : ''}>
    <i style="background:${s.accent}"></i>${s.name}
  </a>`).join('');
get('nav [aria-current]').scrollIntoView({ block: 'nearest', inline: 'nearest' });

const scope = { web: 'მხოლოდ ვები', phone: 'ტელეფონი', '': 'ვები და ტელეფონი' };
for (const { key, label, only } of photoList(id)) {
  const file = photo(id, key);
  if (!file && key === 'hero-phone') continue;
  const card = document.createElement('article');
  if (key === 'hero') card.className = 'hero';
  card.innerHTML = `<a class="preview" target="_blank" rel="noopener"><img alt=""></a>
    <div class="row"><button type="button" title="სახელის კოპირება"><code></code>
    <svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
      <rect x="7" y="7" width="10" height="11" rx="2"/><path d="M4 13H3V2H13V4"/></svg></button>
    <small>${scope[key === 'hero' && photo(id, 'hero-phone') ? 'web' : only]}</small></div>
    <h2></h2>`;
  const filename = file?.filename || key + '.jpg';
  const preview = card.querySelector('a');
  const img = preview.querySelector('img');
  const missing = () => { preview.textContent = 'ფოტო ვერ ჩაიტვირთა'; preview.removeAttribute('href'); };
  if (file) {
    preview.href = file.url;
    img.alt = label;
    img.onerror = missing;
    img.src = file.url;
  } else missing();
  card.querySelector('h2').textContent = label;
  card.querySelector('code').textContent = filename;
  card.querySelector('button').onclick = () => copy(filename);
  get('section').append(card);
}

let timeout;
async function copy(filename) {
  const out = get('output');
  try {
    await navigator.clipboard.writeText(filename);
    out.textContent = 'დაკოპირდა · ' + filename;
  } catch {
    out.textContent = filename;
  }
  clearTimeout(timeout);
  timeout = setTimeout(() => { out.textContent = ''; }, 2400);
}
