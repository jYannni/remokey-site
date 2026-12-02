// The theme contract: DARK for everyone by default (2026-12-01 redesign — the
// site opens on a night scene, and the owner chose one dark identity across
// every page), light only ever by choice, and no way for the parts of the
// mechanism to drift apart.
//
// The mechanism has four pieces that MUST agree: global.css declares both
// palettes (`:root` light, `[data-theme='dark']` dark), Base.astro ships
// `data-theme="dark"` in the HTML so even no-JS visitors get dark, its inline
// head script removes it for a stored light choice before first paint, and
// Header.astro's toggle flips it. The colour each piece hardcodes is asserted
// against the stylesheet here, because a mismatch is invisible in testing (the
// page still works) and glaring on a phone (the browser chrome no longer
// matches the canvas).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8');
const dist = (p) => readFileSync(new URL(`../dist/${p}`, import.meta.url), 'utf8');
const css = src('styles/global.css');
const PAGES = ['index.html', 'download/index.html', 'support/index.html', 'privacy/index.html'];

const bgOf = (block) => {
  const m = css.match(block)?.[1]?.match(/--bg:\s*(#[0-9a-f]{6})/i);
  assert.ok(m, 'could not read --bg from global.css');
  return m[1];
};
const LIGHT_BG = bgOf(/\n:root \{([\s\S]*?)\n\}/);
const DARK_BG = bgOf(/\n:root\[data-theme='dark'\] \{([\s\S]*?)\n\}/);

test('dark is the default: every page ships data-theme="dark" in its HTML', () => {
  // In the markup, not added by script: a visitor with scripting off must get
  // the same dark site, not a light one the head script never got to flip.
  for (const page of PAGES) {
    assert.match(
      dist(page), /<html[^>]*\bdata-theme="dark"/,
      `${page}: <html> must carry data-theme="dark" as shipped`,
    );
  }
});

test('the palette never keys off the visitor’s OS setting', () => {
  assert.match(css, /:root\[data-theme='dark'\]/, 'dark palette missing');
  assert.ok(
    !/@media[^\n]*prefers-color-scheme/.test(css),
    'global.css must not branch on prefers-color-scheme — the default is a product decision',
  );
});

test('every page applies a stored light choice inline in <head>, before first paint', () => {
  for (const page of PAGES) {
    const head = dist(page).match(/<head>([\s\S]*?)<\/head>/)?.[1] ?? '';
    assert.match(head, /rk-theme/, `${page}: no inline theme bootstrap in <head>`);
    assert.match(
      head, /['"]light['"]/,
      `${page}: the head script must honour a stored 'light', or light visitors flash dark on every navigation`,
    );
    assert.match(
      head, /delete\s+document\.documentElement\.dataset\.theme/,
      `${page}: a stored light choice must remove data-theme before first paint`,
    );
  }
});

test('every page carries the theme toggle, labelled and stateful', () => {
  for (const page of PAGES) {
    const html = dist(page);
    const btn = html.match(/<button[^>]*data-theme-toggle[^>]*>/)?.[0];
    assert.ok(btn, `${page}: no theme toggle`);
    assert.match(btn, /aria-label=/, `${page}: the toggle needs an accessible name`);
    assert.match(
      btn, /aria-pressed="true"/,
      `${page}: the toggle ships pressed ("dark on"), matching the dark default`,
    );
  }
});

test('the toggle is hidden when scripting is off', () => {
  // With no JS the site is simply dark — the default — so the control would
  // be a button that does nothing.
  assert.match(css, /html:not\(\.js\)\s+\.theme-toggle\s*\{[^}]*display:\s*none/);
});

test('the theme-color meta and both scripts agree with the stylesheet', () => {
  for (const file of ['layouts/Base.astro', 'components/Header.astro']) {
    const astro = src(file);
    assert.ok(astro.includes(LIGHT_BG), `${file} does not carry the light --bg (${LIGHT_BG})`);
    assert.ok(astro.includes(DARK_BG), `${file} does not carry the dark --bg (${DARK_BG})`);
  }
  for (const page of PAGES) {
    assert.match(
      dist(page),
      new RegExp(`<meta name="theme-color" content="${DARK_BG}"`),
      `${page}: theme-color must ship as the DARK canvas — the head script corrects it for stored-light visitors`,
    );
  }
});

test('no token is defined only in the dark block', () => {
  // A dark-only token resolves to nothing for a visitor who chose light.
  const lightBlock = css.match(/\n:root \{([\s\S]*?)\n\}/)?.[1] ?? '';
  const darkBlock = css.match(/\n:root\[data-theme='dark'\] \{([\s\S]*?)\n\}/)?.[1] ?? '';
  for (const m of darkBlock.matchAll(/--([\w-]+):/g)) {
    assert.ok(
      lightBlock.includes(`--${m[1]}:`),
      `--${m[1]} is defined for dark but not for light, so the light theme cannot resolve it`,
    );
  }
});
