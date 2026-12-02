// Cleans the owner's dark-mode media screenshot: 23:41 status bar, "Sam's Mac mini".
import { createRequire } from 'node:module';
import { join } from 'node:path';
const [D, SITE] = process.argv.slice(2);
const sharp = createRequire(join(SITE, 'package.json'))('sharp');
const src = join(D, 'media-src.webp');
const { width: W, height: H } = await sharp(src).metadata();
const T = (x, y, s, t, a = 'start') => `<text x="${x}" y="${y}" font-family="SF Pro Text" font-weight="600" font-size="${s}" fill="#fff" text-anchor="${a}">${t}</text>`;
const svg = (b, w = W, h = H) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${b}</svg>`);
const name = 'Sam’s Mac mini';
const probe = await sharp(svg(T(10, 60, 42, name), 500, 80)).trim().toBuffer({ resolveWithObject: true });
const tw = probe.info.width;
const monitor = await sharp(src).extract({ left: 263, top: 136, width: 50, height: 42 }).png().toBuffer();
const chevron = await sharp(src).extract({ left: 634, top: 143, width: 29, height: 27 }).png().toBuffer();
const groupW = 50 + 20 + tw + 18 + 29, x0 = Math.round(462 - groupW / 2);
// the header background varies only top to bottom: stretch a clean column across the old name
const strip = await sharp(src).extract({ left: 238, top: 126, width: 2, height: 66 }).resize(425, 66, { fit: 'fill' }).png().toBuffer();
const out = await sharp(src).composite([
  { input: strip, left: 250, top: 126 },
  { input: svg(`<rect x="38" y="25" width="170" height="72" fill="#000"/>${T(129, 74, 41, '23:41', 'middle')}
                ${T(x0 + 70, 170, 42, name)}`) },
  { input: monitor, left: x0, top: 136 },
  { input: chevron, left: x0 + 70 + tw + 18, top: 143 },
]).png().toBuffer();
await sharp(out).toFile(join(D, 'clean-media.png'));
await sharp(out).resize(560).webp({ quality: 82 }).toFile(join(SITE, 'public', 'features', 'media.webp'));
console.log('done', tw);
