import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

// Everything is served from the app's own folder and nothing talks to the network, so the policy starts from "none".
// Build only: the dev server injects inline styles.
const CSP = [
  "default-src 'none'", "script-src 'self'", "style-src 'self'", "img-src 'self'", "font-src 'self'", "manifest-src 'self'",
  "worker-src 'self'", "connect-src 'none'", "base-uri 'none'", "form-action 'none'",
].join('; ');
const CHARSET = '<meta charset="utf-8" />';
const csp = {
  name: 'csp',
  apply: 'build',
  transformIndexHtml: (html) => {
    if (!html.includes(CHARSET)) throw new Error('csp: charset tag not found in index.html');
    return html.replace(CHARSET, `${CHARSET}\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`);
  },
};

// sw.js = src/sw.js plus the list of built files; its version is a hash of their contents.
const offline = {
  name: 'offline',
  apply: 'build',
  writeBundle({ dir }) {
    const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(path.join(d, f.name)) : [path.join(d, f.name)]));
    const files = walk(dir).filter((f) => !f.endsWith('sw.js') && !path.basename(f).startsWith('.')).sort();
    const version = createHash('sha256');
    for (const f of files) version.update(f).update(fs.readFileSync(f));
    const list = files.map((f) => path.relative(dir, f).split(path.sep).join('/'));
    fs.writeFileSync(path.join(dir, 'sw.js'), fs.readFileSync('src/sw.js', 'utf8')
      .replace("'__VERSION__'", JSON.stringify(version.digest('hex').slice(0, 12))).replace('__FILES__;', `${JSON.stringify(list)};`));
  },
};

// The pictures that exist right now (public/art): the app never asks for one that does not (src/ui/Art.jsx).
const ART = 'public/art';
const art = fs.existsSync(ART) ? fs.readdirSync(ART, { recursive: true }).map((f) => f.split(path.sep).join('/')).filter((f) => /\.webp$/.test(f)).sort() : [];

export default defineConfig({
  define: { __ART__: JSON.stringify(art) },
  base: './', // works in whatever folder it is published to
  plugins: [preact(), csp, offline],
  build: { target: ['es2020', 'safari15'], assetsInlineLimit: 0, modulePreload: { polyfill: false } },
  test: { include: ['src/**/*.test.js'] },
});
