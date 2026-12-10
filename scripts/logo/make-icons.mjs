// Rasterises the logo SVGs (written by scripts/logo/build.py) into PNG icons with resvg.
// usage: node scripts/logo/make-icons.mjs <dir-with-svgs>   (PNGs are written next to the SVGs)
import { Resvg } from '@resvg/resvg-js';
import fs from 'node:fs';
import path from 'node:path';

const dir = process.argv[2];
if (!dir) throw new Error('usage: make-icons.mjs <dir>');
const jobs = [
  ['favicon.svg', 'favicon-32.png', 32],
  ['favicon.svg', 'favicon-16.png', 16],
];
for (const style of ['olive', 'white']) {
  jobs.push(
    [`icon-${style}.svg`, `icon-${style}-512.png`, 512],
    [`icon-${style}.svg`, `icon-${style}-192.png`, 192],
    [`icon-${style}.svg`, `icon-${style}-32.png`, 32],
    [`icon-${style}-apple.svg`, `icon-${style}-180.png`, 180],
    [`icon-${style}-maskable.svg`, `icon-${style}-maskable-512.png`, 512],
  );
}
jobs.push(['logo-full.svg', 'logo-full.png', 1024], ['logo-mark.svg', 'logo-mark.png', 1024]);
for (const [src, out, w] of jobs) {
  const svg = fs.readFileSync(path.join(dir, src), 'utf8');
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: w }, font: { loadSystemFonts: false } }).render().asPng();
  fs.writeFileSync(path.join(dir, out), png);
}
console.log('wrote', jobs.length, 'PNGs to', dir);
