// The landing page's opening: the blueprint hero (src/components/BlueprintHero.astro)
// and the feature section (src/components/FeatureStills.astro).
//
// Both are motion layered on a page that must already be complete: a visitor
// with scripting off or with reduced motion gets the headline, price, CTA and
// every feature in the HTML. These tests pin that, plus the selling point and
// that nothing personal or third-party ships in the app screens.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { parse } from 'node-html-parser';
import { priceLabel } from '../src/config.mjs';
import { STATES, STATES_NARROW, blend, scene } from '../src/lib/hero-scene.mjs';

const html = readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8');
const root = parse(html);
const hero = root.querySelector('[data-hero]');
const fs = root.querySelector('[data-fs]');
const astroDir = new URL('../dist/_astro/', import.meta.url);
// Astro inlines small scripts into the page and bundles larger ones; read both.
const bundled = html + readdirSync(astroDir).filter((f) => f.endsWith('.js'))
  .map((f) => readFileSync(new URL(f, astroDir), 'utf8')).join('\n');

test('the hero carries the page’s only h1, and it is the selling point', () => {
  assert.ok(hero, 'no [data-hero] on the landing page');
  const h1s = root.querySelectorAll('h1');
  assert.equal(h1s.length, 1);
  assert.ok(hero.querySelector('h1'));
  assert.match(h1s[0].textContent, /Face ID for your Mac/);
});

test('the hero says no password is typed, over your own Wi-Fi, and shows the price', () => {
  const text = hero.textContent.replace(/\s+/g, ' ');
  assert.match(text, /No password to type/);
  assert.match(text, /own Wi-Fi/);
  assert.ok(hero.querySelector('[data-price]').textContent.includes(priceLabel()));
});

test('the hero is not pitched as a bed product', () => {
  // The owner's call (2026-12-01): it is for the desk, the sofa and meetings
  // too, and for Macs with no camera. "From bed" undersells it.
  const main = root.querySelector('main').textContent;
  assert.ok(!/from bed|in bed/i.test(main), 'the landing page says "bed" again');
});

test('all four places are in the HTML, so no-JS and reduced motion read them', () => {
  const places = hero.querySelectorAll('[data-places]')[0].querySelectorAll('span').map((s) => s.textContent);
  assert.deepEqual(places, ['From your desk.', 'On the sofa.', 'In a meeting.', 'From where you are.']);
});

test('the shipped drawing is the finished, unlocked desk scene', () => {
  const fig = hero.querySelector('[data-fig]');
  assert.equal(fig.getAttribute('data-scene'), '0');
  // Only the script adds .bp-play (which plays the unlock) and .is-scrolly (which pins).
  assert.ok(!(fig.getAttribute('class') || '').includes('bp-play'));
  assert.ok(!(hero.getAttribute('class') || '').includes('is-scrolly'));
  assert.ok(fig.getAttribute('role') === 'img' && fig.querySelector('title'), 'the drawing needs a role and a title');
});

test('the scroll scenes only run when the visitor has not asked for less motion', () => {
  assert.match(bundled, /prefers-reduced-motion: no-preference/);
  assert.match(bundled, /is-scrolly/);
  assert.match(bundled, /is-live/);
});

test('the scene data blends cleanly between all four steps, on both layouts', () => {
  for (const set of [STATES, STATES_NARROW]) {
    assert.equal(set.length, 4);
    for (let i = 0; i < set.length - 1; i++) {
      for (const f of [0, 0.5, 1]) {
        const { A, viewBox } = scene(blend(set[i], set[i + 1], f));
        assert.ok(viewBox.every(Number.isFinite), `step ${i}+${f}: bad viewBox`);
        assert.ok(A['ph-glass'].transform.startsWith('matrix('));
        for (const [id, attrs] of Object.entries(A)) {
          for (const v of Object.values(attrs)) {
            assert.ok(!String(v).includes('NaN'), `step ${i}+${f}: ${id} has NaN`);
          }
        }
      }
    }
  }
  // the last step is the phone alone: the room is faded out
  assert.equal(scene(STATES[3]).A.room.opacity, 0);
});

test('the feature section lists the four features, with a real screen for each', () => {
  assert.ok(fs, 'no [data-fs] on the landing page');
  const heads = fs.querySelectorAll('.fs-list h3').map((h) => h.textContent);
  assert.equal(heads.length, 4);
  assert.match(heads.join(' '), /trackpad/i);
  assert.match(heads.join(' '), /switch apps/i);
  assert.match(heads.join(' '), /losing work/i);
  for (const img of fs.querySelectorAll('img')) {
    const src = img.getAttribute('src');
    assert.match(src, /^\/features\/[\w-]+\.webp$/);
    assert.ok(existsSync(new URL(`../dist${src}`, import.meta.url)), `${src} is not built`);
  }
});

test('the feature screens stay inside their budget', () => {
  const dir = new URL('../dist/features/', import.meta.url);
  const bytes = readdirSync(dir).reduce((n, f) => n + statSync(new URL(f, dir)).size, 0);
  assert.ok(bytes < 300_000, `feature screens total ${(bytes / 1024).toFixed(0)} KB`);
});

test('nothing personal or third-party is named in the page', () => {
  // The screens are retouched from the owner's own recording (tools/feature-stills):
  // their Mac's name and their own apps must never reach the site.
  for (const word of ['Yanko', 'Microsoft Word', 'ChatGPT', 'Brave', 'Antigravity', 'Andromeda']) {
    assert.ok(!html.includes(word), `the landing page mentions ${word}`);
  }
});

test('the night film is gone, with its assets', () => {
  assert.ok(!root.querySelector('[data-film]'));
  assert.ok(!existsSync(new URL('../dist/film/', import.meta.url)));
});
