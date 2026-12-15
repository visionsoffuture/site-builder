import { createServer } from 'vite';
import { SITES } from '../src/sites/registry.js';

const [mode, selection, ...args] = process.argv.slice(2);
const ids = SITES.map(site => site.id);
const site = selection || (mode === 'phone' ? ids[0] : 'all');
if (site !== 'all' && !site.split(',').every(id => ids.includes(id))) {
  console.error('Choose a site or all\n' + ids.join(', '));
  process.exit(1);
}
const query = new URLSearchParams({ site });
for (const arg of args) {
  if (/^--speed=\d*\.?\d+$/.test(arg) && Number(arg.slice(8)) > 0) query.set('speed', arg.slice(8));
  else if (arg === '--record' || arg === '--static') query.set(arg.slice(2), '1');
  else throw new Error('Expected --speed=0.85, --record or --static');
}
const path = '/' + (mode === 'reel' ? 'reel' : 'device') + '.html?' + query;
const server = await createServer({ server: { open: path } });
await server.listen();
console.log('\n  ' + (mode === 'reel' ? '9:16' : 'Phone') + ' · ' + site);
console.log('  ' + new URL(path, server.resolvedUrls.local[0]).href + '\n');
server.bindCLIShortcuts({ print: true });
