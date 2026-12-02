# remokey.app redesign: "Night film" — design

**Date:** 2026-12-01 · **Branch:** `claude/site-rework-2df3d6`
**Status:** draft for owner approval. Supersedes the visual parts of
`2026-12-01-site-rework-design.md`; keeps its non-visual groundwork (below).
**Prototype:** `.superpowers/brainstorm/3830-1796111604/content/dir-a-night-film.html`
(film) and `dir-c-straight.html` (comparison + FAQ). Copy is in this doc; the
prototypes are reference for look and motion, not code to paste.

## Intent

The owner reviewed the reworked site and rejected it: it "feels underwhelming,
doesn't sell the app", and its opening line was incoherent ("the podcast is on"
and then Face ID unlocks the Mac — if the podcast is playing the Mac is already
unlocked). The site is rebuilt from the ground up around one coded, cinematic
scene that shows the evening in the right order: **in bed → the Mac across the
room is locked → Face ID on the iPhone unlocks it → the phone becomes the
trackpad → press play.** The owner chose a coded film over a recorded video,
explicitly: "the cinematic touch you could add would be better than any video."

Buyer: Mac users who use the Mac away from the desk (bed, couch, media).
Product: iPhone app $4.99 one-time (not yet submitted to App Review; expected
within a day), Mac app free.

## Goals

1. The first screen is a ~17 s coded film that makes a visitor want the app.
2. After the film, the price and the call to action, then answers: what it
   does, why it's one app instead of two, what it never does, an FAQ.
3. Dark is the site's identity, on every page.
4. Every product claim stays verified against the app source (list below).
5. Crawlable: the headline, price and FAQ are real HTML, present at load.

## Non-goals

- Recorded video, audio, 3D/WebGL, motion libraries.
- New pages; `/privacy/` prose (legal, unchanged).
- iPhone Duo, local-model computer use (not shipped, not mentioned).

## Anti-goals (failure even if it builds)

- A film that shows a sequence the app can't do (e.g. waking a sleeping Mac).
- Copy that praises the app with adjectives. It says what happens.
- A blank or broken first screen without JS, with reduced motion, or on a phone.
- Third-party requests of any kind (`check-subresources.mjs` stays).
- Hiding the price behind the film: a visitor who never watches must still
  reach headline, price and CTA in one scroll or one tap.

## Approaches (owner picked A + C)

- **A · Night film (picked as the opener).** Dark full-screen coded film.
- **B · Chapters.** Light, scroll-scrubbed product tour. Not picked: less
  emotional, a product tour rather than a reason to buy.
- **C · Straight to the price (picked for the sections after the film).**
  Price box, "one app instead of two", FAQ.

## Theme (owner decided: dark everywhere)

- Dark is the default on every page; light stays behind the header toggle,
  persisted in `localStorage('rk-theme')` exactly as today, but inverted:
  stored `'light'` opts into light. `prefers-color-scheme` stays unconsulted.
- Film canvas `#07080c`; page canvas the existing dark `--bg` (`#111214`) or
  deeper — builder's call, as long as film → page has no visible seam.
- The film itself is always dark, in both themes (it is night).
- `tests/theme.test.mjs` is rewritten to pin dark-default (same contract,
  inverted); `docs/design-system.md` gets a revision note at the top.

## The film

### Story and timing (subtitle copy is final unless the owner edits it)

| t (s) | Picture | Subtitle |
|---|---|---|
| 0–1.2 | Room fades in: moonlit window, bed in the foreground, desk across the room with a Mac on its lock screen (clock 23:40). | — |
| 0.6–3.4 | Slow push-in. | **23:40. You’re in bed.** |
| 3.6–6.2 | Mac lock screen glows faintly. | **The Mac is across the room. It’s locked.** |
| 4.4–6.0 | iPhone rises into frame (POV); background racks out of focus. | |
| 6.4–8.6 | Thumb taps **Unlock**; iOS Face ID panel; ring completes; check. | **You unlock it with Face ID — on your iPhone.** |
| 8.4–9.4 (picture) · 8.8–10.8 (subtitle) | Focus pulls to the Mac; lock screen dissolves to the desktop; its light reaches the room. | **Unlocked. You didn’t get up.** |
| 9.6–13.0 (picture) · 11.0–13.0 (subtitle) | Phone shows the trackpad; finger trail; Mac cursor moves to a player’s Play button. | **Your iPhone is its trackpad now.** |
| 13.2–15.4 | Click; film plays on the Mac; room light warms and flickers. | **Press play.** |
| 15.6–17.5 | Scene dims; title card. | — |

Title card (real HTML `<h1>` etc., present from load, visually revealed at 15.6 s):
- Eyebrow: `ReMoKey · for iPhone & Mac`
- **h1:** *Unlock your Mac from bed. Then run it from there.*
- Lede: *Face ID unlock, a trackpad, a keyboard and a media remote — from your
  iPhone to your Mac, over your own Wi-Fi. No account. No cloud.*
- CTA (compact, so it fits over a 100svh frame at 320 px): one price line
  (`iPhone $4.99 once · Mac app free`), a primary button, and a text link
  "Download for Mac". Pre-launch the primary is "Coming to the App Store"
  linking to `#buy` (the buy box, which carries the full gate: pending
  notice with `data-iphone-status`, notify mailto, Mac DMG). Post-launch the
  primary links straight to the App Store. The full `StoreCta` gate appears in
  the buy box and in Close, not in the card. The appstore invariant is
  page-level (`data-iphone-status` on the page), so it still holds.
- Timing: the prototype’s timeline is canonical where it differs from this
  table (subtitles never overlap; running length 17.5 s).

### Behaviour

- **First visit:** autoplays once (no sound — there is none), ends on the
  title card and stays. **Later visits** (per-viewer `localStorage`
  `rk-film-seen`, set when the film reaches the card or Skip is pressed;
  wrapped in try/catch, absent storage = first visit): open on the title card
  with a **Play the film** button. Controls while playing: play/pause, scrub,
  replay, **Skip** (jumps to the card). Pauses when scrolled out of view.
- **Reduced motion and no-JS:** no autoplay; the first screen is the **final
  frame** — dimmed unlocked room behind the title card. Same composition both
  ways (test-pinned). Reduced motion still offers **Play the film** (a choice
  the visitor makes); when chosen it plays without push-in, rack focus or
  grain motion, subtitles and picture crossfades only. No-JS has no button.
- Title-card links are `inert` until the card is revealed (no focus on
  invisible links); Skip reveals it immediately.
- Camera: push-in (transform), rack focus (CSS `filter: blur` on two stacked
  layers, background and phone), never per-frame `scale()` on SVG text (design
  system §5 rule stays).
- Grain and vignette overlays, as in the prototype; grain is static under
  reduced motion.

### Composition per screen shape

- **Landscape / desktop:** prototype framing (window left, phone centre-left,
  Mac right).
- **Portrait / phone:** recomposed, not cropped — Mac small in the upper third,
  phone large in the lower two thirds, subtitles between. Same timeline. A
  1600×900 `slice` crop on a phone loses both devices; that is the case this
  exists for.
- Builder's call how: two SVG compositions sharing one timeline, or one scene
  whose element transforms switch by aspect ratio.

### Accuracy rules for the picture

- The phone UI follows the app: status-row lock slot becomes **Unlock** while
  the Mac is locked (LockButtonState.swift); Face ID is the iOS system panel
  over the app; trackpad screen as today’s `Phone.astro`.
- Mac lock screen: weekday + time, user picture, password field; no date.
- The Mac is shown **locked and awake** (screen on). Never asleep → unlocked.
- Device name stays “Yanko’s Mac” / user “Yanko” (owner’s product, existing rule).

## Page after the film

1. **Buy box** — `$4.99 · once · no subscription · Mac app free`, App Store
   state (gated), Mac download, notify mailto. Directly under the film.
2. **What it does from the bed** — four tiles: Unlock / Point / Type / Play
   (copy from prototype A; each claim already verified).
3. **One app instead of two** — three columns: an unlock app (unlocks, then
   you walk over), a remote-mouse app (moves the pointer and types; to unlock
   you type your password out on the phone), ReMoKey (Face ID unlock;
   trackpad, keyboard, dictation; media, volume, desktops, apps; no account,
   no cloud; $4.99 once). No competitor names.
4. **It never leaves your Wi-Fi** — no account/cloud; password stays on the
   Mac (keychain), local network only; no analytics; one daily update-feed
   request (existing verified wording); pairing by a four-digit code checked on
   both screens (commit-reveal sentence lives here).
5. **FAQ** (real `<details>`, also emitted as `FAQPage` JSON-LD):
   - Where is my Mac password kept?
   - Does it work away from home?
   - Can it wake a sleeping Mac? (No; and after a restart, type it once at the Mac.)
   - Does it mirror my screen? (No — required phrase "no screen mirroring" stays.)
   - Is there a subscription?
   - What do I need? (iPhone on iOS 18+; Mac on macOS 14+; both on the same
     network; Accessibility permission on the Mac. Unlock also needs a
     passcode and Face ID set up on the iPhone; trackpad, keyboard and remote
     work without it.) — Touch ID is not claimed: the code requests generic
     biometrics, but it has not been tested on a Touch ID phone.
6. **Close** — `$4.99, once.` + CTA + requirements line.

`/download/`, `/support/`, `/privacy/`: same content, restyled to the dark
system. `/download/` keeps the two-column Mac/iPhone gate.

## Kept from the earlier rework (verified, non-visual)

`IPHONE_PRICE`/`priceLabel()`/`softwareApplicationLd()` in `config.mjs`;
`MAC_VERSION = '1.4.2'`; `StoreCta` gate logic (price line, notify mailto,
App Store button with price); `tests/schema.test.mjs`; the appstore tests
(price in both states, no "Free" App Store button, no "in review", notify
mailto). Test-pinned claim rules: "trackpad", "own Wi-Fi", "no screen
mirroring" present; "PIN", brightness, pinch, mirroring claims banned.

## Verified claims (app repo `main`, checked 2026-12-01)

Face ID unlock: password in the Mac login keychain (`UnlockEnrolmentStore.swift`),
enclave key gated by `.biometryCurrentSet` (`BiometryReadiness.swift`), 30 s
single-use challenge (unlock spec §4), local subnets only (§7), no wake and no
FileVault/login window (§9), Unlock replaces Lock in the status row
(`LockButtonState.swift`). Dictation on-device only (`SFSpeechAdapter.swift`).
Trackpad gestures, modifiers, media/volume, desktops/app switcher: as already
verified in today's `index.astro` CAPS comments.

## Constraints

- No third-party subresources; the font stays self-hosted.
- Page budget: `dist/index.html` ≤ 160 KB (test-pinned). The film SVG is
  inline; if it can't fit, report and propose before raising the budget.
- AA contrast for all text in both themes (a11y tests updated for the new
  dark-first palette; subtitles over the film need a scrim to pass).
- Works at 320 px wide; no horizontal scroll.
- Keyboard: controls are buttons with labels; Skip is the first focusable
  thing inside the film.

## Tests (new or changed)

- Theme: dark default, stored `'light'` opts in, toggle aria, meta colours.
- Film: no-JS and reduced-motion render the title card visible (no hidden
  `opacity:0` without `html.js`); h1/price/CTA in the HTML at load; controls
  are labelled buttons; the film never shows the Mac asleep (no such state).
- FAQ: the six questions exist; `FAQPage` JSON-LD matches the visible Q&A.
- Existing: schema, appstore, pages claims, structure (ids, headings, budget),
  subresources, a11y (both themes).

## Left to the builder

Exact art, portrait composition technique, easing, grain asset, section
spacing, how StoreCta is restyled, whether `Mac.astro`/`Phone.astro` survive
(delete if unused), og.png regenerated from the title-card frame, header
treatment over the film (transparent over it, solid after), the light-theme
seam (film stays dark; a short gradient hands over to the light page).
`pages.test.mjs` hooks move: the Face ID lede test points at the title-card
lede; the limits test points at the FAQ sleep/restart answer.

## Calls made without the owner (veto any)

1. Film autoplays on a visitor’s first visit only; later visits open on the
   card with a Play button. Skip control; pauses off-screen.
2. Reduced motion / no-JS show the final frame, not a poster of the first;
   reduced motion can still choose to play a calmer version.
3. Portrait recomposition rather than a crop.
4. FAQ adds "What do I need?" and emits `FAQPage` JSON-LD.
5. Subtitle copy as in the table.
6. The title card carries a compact CTA; the full App Store gate (pending
   notice, notify mailto) sits in the buy box right under the film.
7. Touch ID is neither claimed nor excluded (untested on hardware).
