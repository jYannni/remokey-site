# Site rework: sell the evening, not the trackpad — design

**Date:** 2026-12-01 · **Branch:** `claude/site-rework-2df3d6`
**Status:** draft, awaiting owner approval. Nothing is built until approved.

## Intent

remokey.app sells "iPhone as trackpad", a crowded category with free
competitors. The buyer is a Mac user who uses the Mac away from the desk
(couch, bed, media). The feature that sets ReMoKey apart and that the owner
uses every evening is **Face ID unlock of the Mac from across the room**, and
the site never mentions it. Launch is imminent: the iPhone app goes to App Review
today or tomorrow at **$4.99, one-time**. The site has to sell to that buyer, show
the price, and switch to an App Store link with one config change on approval.

## Goals

- Lead with the moment: podcast on, in bed, the Mac across the room, Face ID, unlocked.
- Show the price and the right call to action high on the page, before and after launch.
- Give Face ID unlock its own section and picture, with its real limits stated.
- Keep trackpad, keyboard, media, dictation as the "and then" features.
- Move the pairing commit-reveal detail out of the pitch into Privacy & security.
- `SoftwareApplication` JSON-LD with price and OS; content stays plain static HTML.
- Fix stale facts: Mac download 1.2 → **1.4.2** (appcast and DMG verified 200),
  mockup clock "Sat 16 Aug" → a weekday-only clock that cannot go stale.

## Non-goals

- Duo layout, local-model computer use (not shipped; not mentioned).
- llms.txt, FAQ pages, blog, analytics.
- `/privacy/` prose (legal text the review reads; unchanged).
- Visual system changes: tokens, fonts, light-default theme all stay.

## Anti-goals (would be a failure even if it builds)

- Adjectives doing the selling ("powerful", "seamless", "magic"). Copy says what it does.
- Any claim the app source does not support (see "Verified claims").
- A hosted waitlist form or any third-party request; `check-subresources.mjs` still holds.
- A dead App Store link or a price shown with no way to act on it.

## Approaches (owner picked A)

- **A — rewrite + new Unlock section (picked).** Keep components, engine and
  tokens; reorder; add lock-screen and Face ID art states. ~3–4 h (Claude).
- B — copy and order only, no new art. ~1 h, but the lead feature has no picture.
- C — new night-scene page. Dropped: breaks the design system for an uncertain gain.

## Page order and copy (draft — wording is for approval)

**1. Hero** — label `ReMoKey for iPhone & Mac`; h1 kept: *Across the room is
close enough.* Lede:
> The podcast is on, you're in bed, and the Mac is on the desk across the room.
> Look at your iPhone, and Face ID unlocks the Mac. Then the phone is its
> trackpad, keyboard and media remote — over your own Wi-Fi, with no cloud in between.

Hero art: the journey stays, but tells the unlock. The Mac opens on its **lock
screen**; the phone opens on a **Face ID / Unlock** screen; when the phone lands,
the Mac flips to the desktop with the "Connected" HUD. Finished state (no-JS,
reduced motion, narrow) = unlocked desktop + phone on the trackpad screen, as today.

**2. Price + CTA strip** (directly under the lede; `StoreCta` rework)
- Before launch: `iPhone app · $4.99 one-time · coming to the App Store` +
  "Email me when it's live" (`mailto:` support address, preset subject) + the
  Mac button `Download for Mac · free · v1.4.2 · macOS 14+`.
- After `APP_STORE_URL` is set: a primary "Download on the App Store" button
  (`For iPhone · $4.99`), QR on the download page, Mac button beside it. Same
  single lever as today. **Changed during build:** no Apple badge artwork —
  `StoreCta.astro` already records why (Apple's licensed asset; self-hosting it
  is the only option the no-third-party rule leaves, and it carries a licence
  question a plain button does not).

**3. Face ID unlock** (new) — label `Face ID unlock`; h2 *Unlock it from the bed.*
> Set it up once: type your Mac password on the phone and it is stored in the
> Mac's own keychain. From then on, when the Mac is locked, the Lock button on
> your phone becomes Unlock. Face ID signs a one-time challenge, the Mac checks
> the signature, and types the password into its own lock screen.

Facts list:
- The password is kept on the Mac, not the phone.
- The Mac only accepts unlock from a phone on its local network.
- Each unlock is a fresh challenge that expires in 30 seconds.
- Works while the Mac is locked and awake. It can't wake a sleeping Mac, and
  after a restart macOS needs the password typed at the Mac once.

Art: Mac lock screen (avatar, name, password field) beside the phone's Face ID prompt.

**4. Features** — h2 *Then it's the trackpad, keyboard and remote.* Existing
bento (all claims already source-verified), trackpad keeps the big cell; the
"Lock it from across the room" card becomes *Lock, unlock, restart*.

**5. Set up once** — the three-step sticky walkthrough stays (Find → Confirm →
Control) with the asides trimmed; the commit-reveal aside moves to §6.

**6. Privacy & security** — h2 kept: *Nowhere. That's the feature.* Existing
list kept, plus two items: the pairing code (commit-reveal paragraph moved here)
and Face ID unlock (signature, not a yes/no; local-network only).

**7. Close** — *Put it on both, and forget it's there.* + the same CTA strip
with price + requirements.

**Meta:** `<title>` *ReMoKey — unlock and control your Mac from your iPhone*;
description leads with Face ID unlock, price, local-only.

## Schema.org (my call on details)

JSON-LD `SoftwareApplication` on `/` only: `name`, `description`, `url`,
`applicationCategory: UtilitiesApplication`, `operatingSystem: "iOS 18.0 or later,
macOS 14.0 or later"`, `offers: {price: "4.99", priceCurrency: "USD"}`,
`downloadUrl` = App Store URL **only once set**. No `aggregateRating` (none exist;
inventing one is the kind of claim this site refuses). Price lives in
`config.mjs` (`IPHONE_PRICE`) so page text and markup can't disagree.

## Verified claims (app repo `main`, 2026-12-01)

- Face ID unlock: `Host/Sources/UnlockService.swift`, `UnlockEnrolmentStore.swift`
  (password in Mac login keychain), `Phone/Sources/BiometryReadiness.swift`
  (enclave key, `.biometryCurrentSet`), spec `2026-08-20-faceid-unlock-design.md`
  §4 (30 s single-use nonce), §7 (local subnets only), §9 (no wake, no FileVault/login window).
- Dictation on-device only: `SFSpeechAdapter.swift` `requiresOnDeviceRecognition = true`.

## Tests (added with the change)

- Landing page must mention Face ID unlock; existing required/banned phrases stay.
- JSON-LD parses, type is `SoftwareApplication`, price equals `IPHONE_PRICE`,
  OS strings equal `MAC_MIN_OS`/`IOS_MIN_OS`, `downloadUrl` absent while gated.
- Price is shown on the page in both gate states; the pre-launch state carries the mailto.
- Existing suites (a11y both themes, ids, budget ≤160 KB, subresources) must stay green.
  If the new art breaks the 160 KB budget, I report it rather than raise it silently.

## Left to the builder

Exact art geometry, card copy trims, the mailto subject line, badge placement at
320–400 px. Screenshots before/after at 1440 and 390, both themes for the hero.
