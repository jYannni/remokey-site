# Site rework Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rework remokey.app to lead with Face ID unlock, show the $4.99 price and the right CTA before and after App Store launch, and carry `SoftwareApplication` JSON-LD.

**Architecture:** Static Astro 7 site. All release state lives in `src/config.mjs`; components read it. New art states are added to the existing SVG device components (`Mac.astro`, `Phone.astro`). Tests are `node --test` over the built `dist/`.

**Tech Stack:** Astro 7, node:test, node-html-parser.

**Spec:** `docs/superpowers/specs/2026-12-01-site-rework-design.md`

## Global Constraints

- No third-party subresources (`scripts/check-subresources.mjs`); no hosted forms.
- Tokens only; no raw hex in page CSS; typographic punctuation (`’`, spaced em dashes).
- Copy describes behaviour; no "seamless/simply/just/powerful/magic", no exclamation marks.
- "trackpad", "own Wi-Fi", "no screen mirroring" must stay on `/`; "PIN", brightness, pinch, mirroring claims banned.
- Price `4.99` USD one-time; iOS ≥ 18.0, macOS ≥ 14.0; Mac version `1.4.2`.
- `APP_STORE_URL` stays `null`; post-launch path proven by tests that open the gate.
- No Apple badge artwork (existing decision in `StoreCta.astro`): the App Store CTA stays a plain button labelled "Download on the App Store". Spec's "badge" is superseded by this.
- Page budget `dist/index.html` ≤ 160 KB (test-pinned).

## Review Focus

1. Pre-launch visitor taps the CTA on a phone → gets a working `mailto:` with subject, not a dead button. (Task 4 test asserts `mailto:support@remokey.app?subject=`.)
2. Price and JSON-LD disagree after someone edits one → test compares JSON-LD `offers.price` to `IPHONE_PRICE` and to visible text. (Task 1, Task 4.)
3. No-JS / reduced-motion hero shows the finished state (unlocked desktop, trackpad phone), not the lock screen. (Task 3 test: the locked Mac and unlock phone layers are `aria-hidden` and absent from the default-visible layer.)
4. Face ID limits copy gets trimmed later and the page overclaims → test requires "restart" and "sleep" caveat words in the unlock section. (Task 3.)
5. 320 px width: price line and CTA wrap without clipping (`overflow-x: clip` hides overflow silently). Checked in Task 5 screenshots at 320 px.

---

### Task 1: Config, JSON-LD, Mac version

**Files:** Modify `src/config.mjs`, `src/layouts/Base.astro`; Create `tests/schema.test.mjs`.

**Interfaces — Produces:**
- `IPHONE_PRICE = '4.99'`, `PRICE_CURRENCY = 'USD'`, `priceLabel(): string` → `'$4.99'`.
- `softwareApplicationLd(): object` — `@context`, `@type: 'SoftwareApplication'`, `name`, `description`, `url: SITE_URL`, `applicationCategory: 'UtilitiesApplication'`, `operatingSystem: 'iOS 18.0 or later, macOS 14.0 or later'` (built from `IOS_MIN_OS`/`MAC_MIN_OS`), `offers: {'@type':'Offer', price, priceCurrency}`, plus `downloadUrl: APP_STORE_URL` only when non-null.
- `Base.astro` prop `jsonLd?: object` → `<script type="application/ld+json">` in `<head>` (`set:html={JSON.stringify(jsonLd)}`).
- `MAC_VERSION = '1.4.2'`.

- [ ] Tests: `index.html` has exactly one `application/ld+json`; parses; `@type === 'SoftwareApplication'`; `offers.price === IPHONE_PRICE`; `operatingSystem` contains `IOS_MIN_OS` and `MAC_MIN_OS`; `downloadUrl` absent while `APP_STORE_URL === null`; `softwareApplicationLd()` called with a gate override (export `softwareApplicationLd({ appStoreUrl })`) includes `downloadUrl`; other pages carry no JSON-LD; no `aggregateRating`.
- [ ] Run `npm run build && node --test tests/schema.test.mjs` → FAIL; implement; → PASS.

### Task 2: Art states

**Files:** Modify `src/components/Mac.astro`, `src/components/Phone.astro`, `src/components/Glyph.astro`.

**Interfaces — Produces:**
- `<Mac locked />`: macOS lock screen — wallpaper dimmed, no menus/Dock/notch HUD, large clock `21:42` and `Friday` centred top, avatar circle + `Yanko` + password field near bottom. Alt: "A MacBook on its lock screen".
- Menu-bar clock text becomes `Fri 21:42` (no date — cannot go stale).
- `<Phone screen="unlock" />`: control screen with the status-row lock icon swapped for `lock-open` in accent, pad dimmed, centred iOS Face ID HUD (rounded square, `faceid` glyph, "Face ID"). Alt: "An iPhone confirming Face ID to unlock the Mac".
- Glyphs `lock-open`, `faceid` on the 24-grid, 1.7 stroke.

- [ ] Verify via Task 3's build (ids unique, refs resolve — existing structure tests).

### Task 3: Landing page

**Files:** Modify `src/pages/index.astro`, `tests/pages.test.mjs`.

- Title `ReMoKey — unlock and control your Mac from your iPhone`; description leads with Face ID unlock, $4.99, local-only, keeps "no screen mirroring".
- Hero lede = spec copy. Journey layers: Mac "ready" layer → `<Mac locked />`; phone gets two stacked layers (`stage__phoneL--unlock` aria-hidden, shown during `.is-journey:not(.is-landed)`; default `control trail`). Same CSS pattern as `stage__macL`.
- New `<section class="unlock" id="unlock">` after hero: spec copy, facts list, art (`<Mac locked />` + `<Phone screen="unlock" />`), reuses `.label`, `.t-xl`, `.lede`, `.priv__list`-style list.
- Features h2 → "Then it’s the trackpad, keyboard and remote."; lock card → "Lock, unlock, restart".
- Walkthrough label "Set up once"; commit-reveal aside removed from step 02.
- Privacy list gains two items (pairing code commit-reveal; Face ID unlock signature + local network).
- Tests: `/` main text matches `/Face ID/` in hero lede and in `#unlock`; `#unlock` text matches `/restart/i` and `/sleep/i`; existing required/banned phrase tests unchanged.

### Task 4: StoreCta + download page

**Files:** Modify `src/components/StoreCta.astro`, `src/pages/download.astro`, `tests/appstore.test.mjs`.

- Price line `iPhone app · $4.99 one-time` rendered in both gate states (`data-price`).
- Pending notice: "Coming to the App Store." + one sentence; no "in review"; `mailto:${SUPPORT_EMAIL}?subject=` link "Email me when it’s live" (`data-notify`). Keep `data-iphone-status`.
- Mac button sub-line: `Free · v{MAC_VERSION} · macOS {MAC_MIN_OS}+`.
- Download page iPhone column status chip: `Coming soon` when gated; shows price.
- Tests: both pages show `$4.99` via `data-price`; pending state has `data-notify` mailto with subject; no page text matches `/in review/i` while gated.

### Task 5: Verify and record

- [ ] `npm test` all green; page budget held (report, don't raise).
- [ ] Screenshots (local `astro preview`): 1440 hero + full page, 390 hero, 320 CTA, dark-theme hero. Compare with `.playwright-mcp/before-*`.
- [ ] Append a short "2026-12-01 rework" section to `docs/design-system.md` §7 hard constraints (Face ID caveat test) and update the spec's badge line.
- [ ] Ask owner before commit.
