import { createRequire } from 'module'; const sharp = createRequire(new URL('../../package.json', import.meta.url))('sharp');
const [bgPath, out] = process.argv.slice(2);
const W = 1170, H = 2532;
const base = await sharp(bgPath).resize(W).extract({ left: 0, top: 0, width: W, height: H }).png().toBuffer();
const dim = await sharp(base).composite([{ input: Buffer.from(`<svg width="${W}" height="${H}"><rect width="100%" height="100%" fill="#000" fill-opacity=".2"/></svg>`) }]).png().toBuffer();
const card = { x: 107, y: 781, w: 956, h: 1007, r: 74 };
const blurred = await sharp(dim).blur(34).extract({ left: card.x, top: card.y, width: card.w, height: card.h }).png().toBuffer();
const mask = Buffer.from(`<svg width="${card.w}" height="${card.h}"><rect width="100%" height="100%" rx="${card.r}" fill="#fff"/></svg>`);
const glass = await sharp(blurred).composite([
  { input: Buffer.from(`<svg width="${card.w}" height="${card.h}"><rect width="100%" height="100%" fill="#f4f4f6" fill-opacity=".82"/></svg>`) },
  { input: mask, blend: 'dest-in' }]).png().toBuffer();
const f = 'font-family="SF Pro Text"';
const btn = (y, fill, op, label, color, weight) =>
  `<rect x="154" y="${y}" width="862" height="141" rx="70.5" fill="${fill}" fill-opacity="${op}"/>
   <text x="585" y="${y + 86}" text-anchor="middle" ${f} font-size="45" font-weight="${weight}" fill="${color}">${label}</text>`;
const fg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <text x="197" y="889" ${f} font-size="48" font-weight="700" fill="#000">TextEdit didn’t quit</text>
  <text x="197" y="968" ${f} font-size="42" fill="#6e6e73">TextEdit is asking whether to save</text>
  <text x="197" y="1029" ${f} font-size="42" fill="#6e6e73">changes.</text>
  ${btn(1102, '#0a7aff', 1, 'Save', '#fff', 600)}
  ${btn(1270, '#787880', .16, 'Don’t Save', '#e3262b', 500)}
  ${btn(1437, '#787880', .16, 'Keep TextEdit Open', '#000', 500)}
  ${btn(1604, '#787880', .16, 'Cancel', '#000', 500)}
</svg>`;
await sharp(dim).composite([
  { input: Buffer.from(`<svg width="${W}" height="${H}"><rect x="${card.x}" y="${card.y + 18}" width="${card.w}" height="${card.h}" rx="${card.r}" fill="#000" fill-opacity=".10"/></svg>`) },
  { input: glass, left: card.x, top: card.y },
  { input: Buffer.from(fg) }]).png().toFile(out);
console.log('ok');
