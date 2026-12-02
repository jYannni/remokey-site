// Cleans four frames of the owner's dark-mode screen recording for the site:
// status bar → 23:41, "Yanko's Mac mini" → "Sam's Mac mini", the running-apps
// grid rebuilt with Apple's own Mac apps, Microsoft Word → TextEdit.
// node build.mjs <rec2_dir> <site_repo>
import { createRequire } from 'node:module';
import { join } from 'node:path';
const [D, SITE] = process.argv.slice(2);
const sharp = createRequire(join(SITE, 'package.json'))('sharp');
const W = 1170, H = 2532;
const F = (n) => join(D, n);
const svg = (body, w = W, h = H) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`);
const T = (x, y, s, txt, { w = 400, fill = '#fff', anchor = 'start', fam = 'SF Pro Text' } = {}) =>
  `<text x="${x}" y="${y}" font-family="${fam}" font-weight="${w}" font-size="${s}" fill="${fill}" text-anchor="${anchor}">${txt}</text>`;

// icons: trim the transparent margin, so the squircle itself is the measured size
const icon = async (name, size) => {
  const t = await sharp(F(`icons/${name}.png`)).trim({ threshold: 1 }).toBuffer();
  return sharp(t).resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
};
const region = async (buf, x, y, w, h, fn) => {
  let img = sharp(await sharp(buf).extract({ left: x, top: y, width: w, height: h }).png().toBuffer());
  img = await fn(img);
  return { input: await img.png().toBuffer(), left: x, top: y };
};

// ── status bar: the recording pill → 23:41 ──
const status = svg(`<rect x="55" y="20" width="230" height="95" fill="#000"/>${T(163, 82, 51, '23:41', { w: 600, anchor: 'middle' })}`, W, 130);

// ── header: device name and the frontmost-app icon ──
async function headerPatch(src) {
  const name = "Sam’s Mac mini";
  // measure the new name's width
  const probe = await sharp(svg(T(10, 60, 47, name, { w: 600 }), 600, 80)).trim().toBuffer({ resolveWithObject: true });
  const tw = probe.info.width;
  const monitor = await sharp(src).extract({ left: 336, top: 170, width: 60, height: 56 }).png().toBuffer();
  const chevron = await sharp(src).extract({ left: 802, top: 183, width: 36, height: 32 }).png().toBuffer();
  const groupW = 60 + 24 + tw + 20 + 36, x0 = Math.round(586 - groupW / 2);
  const base = await sharp({ create: { width: 700, height: 90, channels: 3, background: '#000' } }).png().toBuffer();
  const te = await icon('textedit', 46);
  return sharp(base).composite([
    { input: monitor, left: x0 - 300, top: 20 },
    { input: svg(T(x0 + 84 - 300, 63, 47, name, { w: 600 }), 700, 90), left: 0, top: 0 },
    { input: chevron, left: x0 + 84 + tw + 20 - 300, top: 33 },
    { input: te, left: 932 - 300, top: 175 - 150 },
  ]).png().toBuffer();   // covers x 300..1000, y 150..240
}

// ── the running-apps grid, rebuilt (alphabetical, as the app sorts it) ──
const APPS = [['activity', 'Activity|Monitor'], ['calendar', 'Calendar'], ['finder', 'Finder'],
  ['mail', 'Mail'], ['maps', 'Maps'], ['messages', 'Messages'],
  ['music', 'Music'], ['notes', 'Notes'], ['photos', 'Photos'],
  ['safari', 'Safari'], ['textedit', 'TextEdit'], ['tv', 'TV']];
const CX = [224, 585, 946], TOP = [1476, 1767, 2035, 2326], ICON = 116, SEL = 10;

async function cleanGrid(skipSel = false) {
  const src = await sharp(F('f3.3.png')).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { data } = src;
  const px = (x, y) => { const i = (y * W + x) * 3; return [data[i], data[i + 1], data[i + 2]]; };
  // sheet background, row by row, from the gaps between the columns
  const X0 = 52, X1 = 1118, Y0 = 1388;
  const bg = Buffer.alloc((X1 - X0) * (H - Y0) * 3);
  for (let y = Y0; y < H; y++) {
    const s = [0, 0, 0]; let n = 0;
    for (const x of [396, 400, 404, 766, 770, 774]) { const c = px(x, y); s[0] += c[0]; s[1] += c[1]; s[2] += c[2]; n++; }
    for (let x = 0; x < X1 - X0; x++) { const i = ((y - Y0) * (X1 - X0) + x) * 3; bg[i] = s[0] / n; bg[i + 1] = s[1] / n; bg[i + 2] = s[2] / n; }
  }
  const comps = [{ input: await sharp(bg, { raw: { width: X1 - X0, height: H - Y0, channels: 3 } }).png().toBuffer(), left: X0, top: Y0 }];
  let text = '';
  for (let i = 0; i < APPS.length; i++) {
    const [k, label] = APPS[i]; const r = Math.floor(i / 3), c = i % 3;
    if (skipSel && i === SEL) continue;   // lifted out of the grid in the quit menu
    const lines = label.split('|');
    const top = TOP[r] - (lines.length - 1) * 23;
    comps.push({ input: await icon(k, ICON), left: CX[c] - ICON / 2, top: top + 52 - ICON / 2 });
    const sel = i === SEL;
    lines.forEach((ln, j) => { text += T(CX[c], top + 186 + j * 46, 39, ln, { anchor: 'middle', fill: sel ? '#138cf9' : '#fff' }); });
    if (sel) text += `<rect x="${CX[c] - 85}" y="${top + 52 - 85}" width="170" height="170" rx="34" fill="none" stroke="#0087ff" stroke-width="5"/>`;
  }
  comps.push({ input: svg(text), left: 0, top: 0 });
  comps.push({ input: status, left: 0, top: 0 });
  return sharp(F('f3.3.png')).composite(comps).png().toBuffer();
}

const bright = await sharp(F('f0.6.png')).composite([{ input: status, left: 0, top: 0 }]).png().toBuffer();
const hdr = await headerPatch(bright);
const hdrAt = async (dim) => ({ input: await sharp(hdr).linear(dim, 0).png().toBuffer(), left: 300, top: 150 });

// 1 · trackpad
const trackpad = await sharp(bright).composite([await hdrAt(1)]).png().toBuffer();

// 2 · switch app
const grid = await cleanGrid();
const apps = await sharp(grid).composite([await hdrAt(0.49)]).png().toBuffer();

// 3 · quit menu: the grid dimmed and softened, a menu and the lifted TextEdit tile
const dimmed = (buf, k, blur) => region(buf, 0, 130, W, H - 130, async (img) => (blur ? img.blur(blur) : img).linear(k, 0));
const gridQ = await cleanGrid(true);
const qBase = await sharp(gridQ).composite([await dimmed(gridQ, 0.45, 2.2)]).png().toBuffer();
const glass = await region(qBase, 212, 1768, 746, 310, async (img) => img.blur(28).linear(1, 26));
const popMask = svg(`<rect width="746" height="310" rx="62" fill="#fff"/>`, 746, 310);
glass.input = await sharp(glass.input).composite([{ input: popMask, blend: 'dest-in' }]).png().toBuffer();
const qText = svg(`
  <rect x="212.5" y="1768.5" width="745" height="309" rx="62" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="1.5"/>
  <circle cx="330" cy="1858" r="23" fill="none" stroke="#ff6c75" stroke-width="4.5"/>
  <path d="M319 1847 l22 22 M341 1847 l-22 22" stroke="#ff6c75" stroke-width="4.5" stroke-linecap="round"/>
  <path d="M320 1960 h20 l14 14 v20 l-14 14 h-20 l-14 -14 v-20 z" fill="none" stroke="#ff6c75" stroke-width="4.5" stroke-linejoin="round"/>
  <path d="M330 1972 v15" stroke="#ff6c75" stroke-width="5" stroke-linecap="round"/><circle cx="330" cy="1996" r="3.2" fill="#ff6c75"/>
  ${T(405, 1878, 54, 'Quit', { fill: '#ff6c75' })}
  ${T(405, 2004, 54, 'Force Quit', { fill: '#ff6c75' })}
  <rect x="493" y="2128" width="184" height="184" rx="34" fill="none" stroke="#0085ff" stroke-width="6"/>
  ${T(585, 2370, 44, 'TextEdit', { anchor: 'middle', fill: '#0386ff' })}`);
const quit = await sharp(qBase).composite([
  glass, { input: qText, left: 0, top: 0 },
  { input: await icon('textedit', 120), left: 525, top: 2160 },
  await hdrAt(0.24),
]).png().toBuffer();

// 4 · save prompt: the dimmed grid, and the app's card with TextEdit in place of Word
const sBase = await sharp(grid).composite([await dimmed(grid, 0.56, 0), await hdrAt(0.24)]).png().toBuffer();
const card = await sharp(F('f11.0.png')).extract({ left: 105, top: 775, width: 960, height: 1020 }).png().toBuffer();
const cardFixed = await sharp(card).composite([
  { input: svg(`<rect x="80" y="62" width="830" height="210" fill="rgb(30,30,30)"/>`, 960, 1020), left: 0, top: 0 },
  await region(card, 95, 695, 780, 85, async (img) => img.median(41)),
]).png().toBuffer();
const cardText = svg(`
  ${T(92, 115, 54, 'TextEdit didn’t quit', { w: 600 })}
  ${T(92, 195, 50, 'TextEdit is asking whether to save', { fill: '#656565' })}
  ${T(92, 254, 50, 'changes.', { fill: '#656565' })}
  ${T(480, 755, 54, 'Keep TextEdit Open', { anchor: 'middle' })}`, 960, 1020);
const cardMask = svg(`<rect width="960" height="1020" rx="70" fill="#fff"/>`, 960, 1020);
const cardOut = await sharp(cardFixed).composite([{ input: cardText }, { input: cardMask, blend: 'dest-in' }]).png().toBuffer();
const save = await sharp(sBase).composite([{ input: cardOut, left: 105, top: 775 }]).png().toBuffer();

const OUT = join(SITE, 'public', 'features');
for (const [n, b] of Object.entries({ trackpad, apps, quit, save })) {
  await sharp(b).toFile(F(`clean-${n}.png`));
  await sharp(b).resize(560).webp({ quality: 82 }).toFile(join(OUT, `${n}.webp`));
}
console.log('done');
