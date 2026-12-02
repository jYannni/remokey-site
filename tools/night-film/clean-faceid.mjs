import { createRequire } from 'module'; const sharp = createRequire(new URL('../../package.json', import.meta.url))('sharp');
const [src, out] = process.argv.slice(2);
// cover the red recording pill, draw a plain 23:41 in the iOS status-bar style
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1170" height="130">
<rect x="60" y="20" width="210" height="92" fill="#ffffff"/>
<text x="163" y="82" text-anchor="middle" font-family="SF Pro Text" font-weight="600" font-size="51" fill="#000">23:41</text></svg>`;
await sharp(src).composite([{ input: Buffer.from(svg), top: 0, left: 0 }]).png().toFile(out);
