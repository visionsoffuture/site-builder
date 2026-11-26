// Per-page setup shared by every site: favicon, theme colour, form-factor flag.
import { SITES } from './registry.js';

export function page(id, kind = 'web') {
  const s = SITES.find((x) => x.id === id);
  document.documentElement.dataset.kind = kind;
  if (!s) return s;
  if (s.style && !document.documentElement.dataset.style) document.documentElement.dataset.style = s.style;
  const letter = [...s.name.replace(/[^\p{L}\p{N}]/gu, '')][0] || '•';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="${s.bg}"/><circle cx="46" cy="18" r="8" fill="${s.accent}"/><text x="30" y="46" font-family="Georgia,serif" font-size="34" text-anchor="middle" fill="${s.ink}">${letter}</text></svg>`;
  const link = document.querySelector('link[rel=icon]') || document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'icon' }));
  link.href = 'data:image/svg+xml,' + encodeURIComponent(svg);
  const meta = document.querySelector('meta[name=theme-color]') || document.head.appendChild(Object.assign(document.createElement('meta'), { name: 'theme-color' }));
  meta.content = s.bg;
  return s;
}
