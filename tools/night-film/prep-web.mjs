// Turns the Blender plates and screen passes into web assets for the coded night film.
// node prep.mjs <full_dir> <site_repo>
//   -> <site_repo>/public/film/*.{avif,webp}
//   -> <site_repo>/src/data/film-layout.json (each layer's rect, in % of its plate)
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const [FULL, SITE] = process.argv.slice(2);
const sharp = createRequire(join(SITE, 'package.json'))('sharp');
const OUT = join(SITE, 'public', 'film');
mkdirSync(OUT, { recursive: true });
const J = (p) => JSON.parse(readFileSync(join(FULL, p), 'utf8'));
const pct = (v) => +(v * 100).toFixed(3);
const sizes = {};
const note = (f) => { sizes[f] = Math.round(statSync(join(OUT, f)).size / 1024); };

const layout = { land: { shots: {} }, port: { shots: {} }, phone: {} };

for (const o of ['land', 'port']) {
  for (const m of ['blue', 'warm']) {
    const src = join(FULL, o, `${m}-${o}.png`);
    await sharp(src).avif({ quality: 52, effort: 6 }).toFile(join(OUT, `plate-${m}-${o}.avif`)); note(`plate-${m}-${o}.avif`);
    await sharp(src).webp({ quality: 74, alphaQuality: 90, effort: 6 }).toFile(join(OUT, `plate-${m}-${o}.webp`)); note(`plate-${m}-${o}.webp`);
  }
  const meta = J(`room-${o}/screens-${o}.json`);
  for (const [name, { frame: [W, H], crop: [x0, y0, x1, y1] }] of Object.entries(meta)) {
    layout[o].frame = [W, H];
    layout[o].shots[name] = [pct(x0 / W), pct(y0 / H), pct((x1 - x0) / W), pct((y1 - y0) / H)];
    const f = `${name}-${o}.webp`;
    await sharp(join(FULL, `room-${o}`, `${name}.png`)).webp({ quality: 82, alphaQuality: 90, effort: 6 }).toFile(join(OUT, f)); note(f);
  }
}

// The phone: one sprite (with the screen cut out) and a screen pass per state, all the same crop.
const ph = J('phone/phone-land.json');
const [px0, py0, px1, py1] = ph.crop;
const scale = 0.75;
const pw = Math.round((px1 - px0) * scale), phh = Math.round((py1 - py0) * scale);
layout.phone = { aspect: +((px1 - px0) / (py1 - py0)).toFixed(4), size: [pw, phh] };
await sharp(join(FULL, 'phone', 'phone-land.png')).resize(pw, phh).webp({ quality: 86, alphaQuality: 95, effort: 6 }).toFile(join(OUT, 'phone.webp')); note('phone.webp');
const screens = J('phone/screens-land.json');
for (const name of Object.keys(screens)) {
  const c = screens[name].crop;
  if (c.join() !== ph.crop.join()) throw new Error(`${name} crop ${c} != sprite ${ph.crop}`);
  const f = `${name}.webp`;
  await sharp(join(FULL, 'phone', `${name}.png`)).resize(pw, phh).webp({ quality: 80, alphaQuality: 80, effort: 6 }).toFile(join(OUT, f)); note(f);
}

writeFileSync(join(SITE, 'src', 'data', 'film-layout.json'), JSON.stringify(layout, null, 1) + '\n');
const total = Object.values(sizes).reduce((a, b) => a + b, 0);
console.log(JSON.stringify(sizes, null, 0));
console.log('total KB', total);
