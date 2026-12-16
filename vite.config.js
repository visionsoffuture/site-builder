import { defineConfig } from 'vite';
import { readdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { recorder } from './scripts/recorder.mjs';

// every *.html in the project root, web/, phone/ and crowd/ is a page
const root = import.meta.dirname;
const input = {};
for (const dir of ['', 'web', 'phone', 'crowd']) {
  const abs = resolve(root, dir);
  if (!existsSync(abs)) continue;
  for (const f of readdirSync(abs)) {
    if (f.endsWith('.html')) input[(dir ? dir + '-' : '') + f.replace('.html', '')] = resolve(abs, f);
  }
}

export default defineConfig({
  plugins: [recorder],
  server: { open: process.env.OPEN_PAGE || '/' },
  build: { rollupOptions: { input } },
});
