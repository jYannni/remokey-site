// Generates public/og.png — the 1200x630 card shown when a link to the site is
// pasted into a chat app or a social post.
//
// Run by hand (`npm run og`), and the PNG is COMMITTED, rather than generated
// during the build. The reason is font rendering: this rasterises through
// librsvg, which resolves font families against the fonts installed on the
// machine doing the rasterising. A macOS laptop and a GitHub Actions runner do
// not have the same fonts, so a build-time render would silently produce a
// different card in CI than the one that was designed and reviewed. Committing
// the output makes the artefact the reviewed one, always.
//
// Re-run it whenever the headline or the palette changes.

import sharp from 'sharp';
import { priceLabel } from '../src/config.mjs';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const W = 1200, H = 630;

// The blueprint palette from the hero (src/components/BlueprintHero.astro):
// the landing page now opens dark in both themes, so the card does too.
const BG = '#0a0b0f', LINE = 'rgba(255,255,255,0.09)';
const INK = '#f4f3ee', DIM = '#9aa1b0', MUTE = '#6b7385', DRAW = '#5a6275';
const BLUE = '#3b82f6', BLUE_HI = '#8ab8ff', GLASS = '#0e2251';

// Helvetica Neue is present on every macOS install, which is where this script
// is meant to run. If a glyph is missing the render still succeeds — it just
// falls back — so a wrong font shows up as an ugly card, never a failed build.
const SANS = 'Helvetica Neue, Helvetica, Arial, sans-serif';
const MONO = 'SF Mono, Menlo, monospace';

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <pattern id="dots" width="18" height="18" patternUnits="userSpaceOnUse">
      <circle cx="9" cy="9" r="1" fill="rgba(255,255,255,0.08)"/>
    </pattern>
  </defs>
  <rect width="${W}" height="${H}" fill="${BG}"/>
  <rect x="680" y="0" width="520" height="${H}" fill="url(#dots)"/>
  <rect x="680" y="0" width="1" height="${H}" fill="${LINE}"/>
  <text x="700" y="34" font-family="${MONO}" font-size="13" fill="${MUTE}" letter-spacing="1.5">FIG_00</text>

  <!-- The app mark: a key cap with waves rising out of it. -->
  <g transform="translate(64 58) scale(52)">
    <g fill="none" stroke="${BLUE}" stroke-width="0.05" stroke-linecap="round">
      <path d="M 0.375 0.483 A 0.125 0.125 0 0 1 0.625 0.483"/>
      <path d="M 0.292 0.483 A 0.208 0.208 0 0 1 0.708 0.483" opacity="0.62"/>
      <path d="M 0.208 0.483 A 0.292 0.292 0 0 1 0.792 0.483" opacity="0.4"/>
    </g>
    <circle cx="0.5" cy="0.483" r="0.022" fill="${BLUE}"/>
    <rect x="0.35" y="0.492" width="0.3" height="0.267" rx="0.067" fill="${BLUE}"/>
  </g>
  <text x="132" y="94" font-family="${SANS}" font-size="32" font-weight="700" fill="${INK}" letter-spacing="-0.5">ReMoKey</text>

  <text x="64" y="268" font-family="${SANS}" font-size="84" font-weight="700" fill="${BLUE_HI}" letter-spacing="-3.4">Face ID</text>
  <text x="64" y="356" font-family="${SANS}" font-size="84" font-weight="700" fill="${INK}" letter-spacing="-3.4">for your Mac.</text>

  <text x="64" y="428" font-family="${MONO}" font-size="22" fill="${DIM}">Unlock it with a glance at your iPhone.</text>
  <text x="64" y="462" font-family="${MONO}" font-size="22" fill="${DIM}">No password to type. Over your own Wi-Fi.</text>

  <rect x="64" y="522" width="520" height="1" fill="${LINE}"/>
  <text x="64" y="562" font-family="${MONO}" font-size="17" fill="${MUTE}" letter-spacing="2">PRICE_ONCE &#183; NO ACCOUNT &#183; NO CLOUD</text>

  <!-- The drawing, flat: a display and Mac mini on a desk, the phone in front,
       Face ID the only lit thing. At card size, iso detail would be a smudge. -->
  <g fill="none" stroke="${DRAW}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <rect x="760" y="150" width="300" height="180" rx="10"/>
    <rect x="772" y="162" width="276" height="156" rx="5" fill="#0e1424" stroke="#262c38"/>
    <path d="M 896 330 v 40 M 870 372 h 52"/>
    <path d="M 720 384 H 1150"/>
    <rect x="1060" y="342" width="70" height="30" rx="10"/>
    <circle cx="1118" cy="360" r="2" fill="${BLUE_HI}" stroke="none"/>
  </g>
  <rect x="772" y="162" width="276" height="156" rx="5" fill="${BLUE}" opacity="0.55"/>
  <path d="M 840 428 C 820 370, 860 300, 910 262" fill="none" stroke="${BLUE}" stroke-width="2.2" stroke-dasharray="6 7"/>
  <g>
    <rect x="785" y="430" width="110" height="190" rx="24" fill="${GLASS}" stroke="${BLUE}" stroke-width="2.2"/>
    <rect x="822" y="442" width="36" height="11" rx="5.5" fill="#05070d"/>
    <g transform="translate(810 494) scale(2.5)" fill="none" stroke="${BLUE_HI}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
      <path d="M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3"/>
      <path d="M8 12.5l2.8 2.8L16 9.5" stroke="#9cf0b4"/>
    </g>
  </g>
  <text x="930" y="520" font-family="${MONO}" font-size="13" fill="${BLUE_HI}" letter-spacing="1.5">A GLANCE &#183; NO PASSWORD</text>
</svg>`.replace('PRICE_ONCE', `${priceLabel()} ONCE`);

const out = fileURLToPath(new URL('../public/og.png', import.meta.url));
const png = await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer();
writeFileSync(out, png);
console.log(`Wrote ${out} — ${(png.length / 1024).toFixed(1)} KB`);
