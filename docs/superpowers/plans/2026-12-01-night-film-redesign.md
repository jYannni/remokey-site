# Night film redesign — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild remokey.app around a coded night film, then price, comparison, privacy and FAQ, dark on every page.

**Architecture:** Astro 7 static site. The film is one Astro component (`NightFilm.astro`) holding inline SVG layers plus one small inline script (timeline engine); everything else is static HTML. Release state stays in `src/config.mjs`.

**Tech Stack:** Astro 7, node:test, node-html-parser. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-01-site-redesign-night-film-design.md`

## Global Constraints

- No third-party subresources; inline SVG/CSS/JS only; Bricolage self-hosted.
- `dist/index.html` ≤ 160 KB (test-pinned).
- Dark default on every page: `<html data-theme="dark">` ships in the HTML; stored `rk-theme = 'light'` removes it before first paint. `prefers-color-scheme` never consulted.
- Claims rules unchanged: "trackpad", "own Wi-Fi", "no screen mirroring" present on `/`; no "PIN", brightness, pinch, mirroring claims; no "in review"; App Store button never "Free".
- No-JS and reduced motion: first screen = final frame with the title card visible.
- 320 px wide, no horizontal scroll; AA contrast both themes.

## Review Focus

1. Returning visitor with storage blocked (Safari private) → treated as first visit, film plays, nothing throws.
2. Visitor scrolls past the film mid-play → film pauses; buy box usable; returning to top resumes.
3. Portrait phone at 320–430 px → both devices and subtitles visible, title card fits without clipping.
4. Keyboard user tabs in during playback → Skip is first; title-card links unreachable until revealed (`inert`).
5. Stored light theme → film stays dark, page below is light, no flash on load.

---

### Task 1: Dark-default theme

**Files:** `src/layouts/Base.astro`, `src/components/Header.astro`, `tests/theme.test.mjs`, `docs/design-system.md` (revision note).
- `<html lang="en" data-theme="dark">`; theme-color meta ships `#111214`; head script: stored `'light'` → `delete dataset.theme` + light meta.
- Header pageshow re-apply: dark unless stored `'light'`.
- Tests: html carries `data-theme="dark"` on every page; meta ships dark `--bg`; head script handles `'light'`; no `prefers-color-scheme`; no dark-only token (unchanged).

### Task 2: `NightFilm.astro`

**Files:** Create `src/components/NightFilm.astro`; styles in its own `<style>` (no SVG-heavy scoped attributes: SVG lives in markup without a scoped style hook — use `is:global` styles keyed by `.film` classes).
- Landscape and portrait compositions (two `<svg>` sets toggled by `@media (orientation: portrait) and (max-aspect-ratio: 4/5)`), one timeline driving both via shared ids suffixed `-l`/`-p`.
- Engine: rAF, `render(t)` sets attributes; controls (Skip, play/pause, scrub, replay); `IntersectionObserver` pause; `rk-film-seen` storage (try/catch); reduced motion: no autoplay, calm mode on Play.
- Title card: `<h1>`, lede, compact CTA (price line, primary → `#buy` pre-launch / App Store post-launch, "Download for Mac" link); `inert` until revealed; visible under `html:not(.js)`.
- Tests (`tests/film.test.mjs`): h1 text; price line equals `priceLabel()`; controls are `<button>` with `aria-label`; Skip first focusable in `.film`; no-JS CSS shows the card (`html:not(.js) .film__card` has no hidden state); no `opacity:0` on the card outside `html.js`.

### Task 3: Landing page

**Files:** Rewrite `src/pages/index.astro`; `tests/pages.test.mjs` hooks.
- Sections: `#buy` (StoreCta full gate + price), "What it does from the bed" (4 tiles), "One app instead of two", "It never leaves your Wi-Fi", FAQ (6 `<details>`, `data-faq`), Close.
- JSON-LD: `softwareApplicationLd()` + `faqLd(FAQ)` (new export in config? no — FAQ data lives in `src/data/faq.mjs`, `faqPageLd()` there).
- Tests: Face ID in title-card lede; FAQ sleep/restart answer present; FAQPage JSON-LD questions equal visible `<summary>` texts.

### Task 4: StoreCta + other pages

**Files:** `src/components/StoreCta.astro`, `src/pages/download.astro`, `src/pages/support.md`, `src/pages/privacy.md` (no prose change), `src/styles/global.css`.
- StoreCta restyled for dark; `compact` variant used in the title card is NOT this component (film has its own compact CTA).
- Remove unused `Mac.astro`, `Phone.astro`, `QrCode` stays (download page).

### Task 5: Verify

- `npm test` green; budget held; screenshots: 1440, 390, 320, reduced motion, light theme; og.png regenerated if `make-og.mjs` supports it.
