// schema.org markup on the landing page.
//
// It exists so AI and web search can cite ReMoKey with its real price,
// platforms and answers. The danger is drift: the visible price/FAQ and the
// markup are written in two places, and a search engine quoting something the
// page no longer says is a support ticket. Both read the same source; these
// tests prove they still do.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from 'node-html-parser';
import {
  APP_STORE_URL, IPHONE_PRICE, PRICE_CURRENCY, IOS_MIN_OS, MAC_MIN_OS,
  softwareApplicationLd, priceLabel,
} from '../src/config.mjs';
import { FAQ } from '../src/data/faq.mjs';

const read = (p) => readFileSync(new URL(`../dist/${p}`, import.meta.url), 'utf8');
const ldBlocks = (p) =>
  parse(read(p)).querySelectorAll('script[type="application/ld+json"]');
const graphs = () => {
  const blocks = ldBlocks('index.html');
  assert.equal(blocks.length, 1, 'the landing page carries exactly one JSON-LD block');
  const data = JSON.parse(blocks[0].textContent);
  return Array.isArray(data) ? data : [data];
};
const ofType = (type) => {
  const g = graphs().filter((x) => x['@type'] === type);
  assert.equal(g.length, 1, `expected exactly one ${type}`);
  return g[0];
};

test('the JSON-LD is a SoftwareApplication with the configured price and platforms', () => {
  const ld = ofType('SoftwareApplication');
  assert.equal(ld.offers.price, IPHONE_PRICE);
  assert.equal(ld.offers.priceCurrency, PRICE_CURRENCY);
  assert.ok(ld.operatingSystem.includes(`iOS ${IOS_MIN_OS}`));
  assert.ok(ld.operatingSystem.includes(`macOS ${MAC_MIN_OS}`));
});

test('the markup never claims ratings the app does not have', () => {
  const ld = ofType('SoftwareApplication');
  assert.equal(ld.aggregateRating, undefined);
  assert.equal(ld.review, undefined);
});

test('the price in the markup is the price a visitor reads on the page', () => {
  const text = parse(read('index.html')).querySelector('main').textContent;
  assert.ok(
    text.includes(priceLabel()),
    `the page must show ${priceLabel()} — the same value the JSON-LD offers`,
  );
});

test('downloadUrl follows the App Store gate in both states', () => {
  const ld = ofType('SoftwareApplication');
  if (APP_STORE_URL === null) assert.equal(ld.downloadUrl, undefined);
  else assert.equal(ld.downloadUrl, APP_STORE_URL);

  // The open-gate path, exercised now rather than first seen on launch day.
  const url = 'https://apps.apple.com/app/id6794302075';
  assert.equal(softwareApplicationLd({ appStoreUrl: url }).downloadUrl, url);
  assert.equal(softwareApplicationLd({ appStoreUrl: null }).downloadUrl, undefined);
});

test('the FAQPage markup is exactly the FAQ a visitor reads', () => {
  const ld = ofType('FAQPage');
  const root = parse(read('index.html'));
  const visible = root.querySelectorAll('[data-faq]').map((d) => ({
    q: d.querySelector('summary').textContent.trim(),
    a: d.querySelector('p').textContent.trim(),
  }));
  assert.equal(visible.length, FAQ.length);
  assert.deepEqual(
    ld.mainEntity.map((e) => ({ q: e.name, a: e.acceptedAnswer.text })),
    visible,
    'the FAQPage JSON-LD and the visible <details> have drifted apart',
  );
});

test('only the landing page carries product markup', () => {
  for (const p of ['download/index.html', 'support/index.html', 'privacy/index.html']) {
    assert.equal(ldBlocks(p).length, 0, `${p} should not repeat the product markup`);
  }
});
