// Keep the original Atlas folder working. The shared photos folder takes precedence.
const sources = import.meta.glob([
  '/src/sites/atlas/photos/*.{jpg,jpeg,png,webp,avif}',
  '/photos/*/*.{jpg,jpeg,png,webp,avif}',
], { eager: true, import: 'default', query: '?url&no-inline', caseSensitive: false });

const files = new Map();
for (const [path, url] of Object.entries(sources)) {
  const [, site, filename] = path.match(/^\/photos\/([^/]+)\/([^/]+)$/) || [null, 'atlas', path.split('/').pop()];
  const key = site + '/' + filename.slice(0, filename.lastIndexOf('.')).toLowerCase();
  if (!files.has(key) || path.startsWith('/photos/')) files.set(key, { filename, url });
}

export function photo(site, key) {
  return files.get(site + '/' + key);
}
