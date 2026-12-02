# ReMoKey site: the blueprint redesign

**Status:** built, 2026-12-02 (hero, feature section, price, facts, FAQ, close). It replaces the night film as the opening of the
landing page. The night-film spec stays in place as history.

## Why

The night film looked real but sold badly. It showed six features in 18 seconds,
so motion arrived before the message, and the owner couldn't tell from it what
ReMoKey's one reason to buy was. That reason is **Face ID for your Mac: a
glance at your iPhone unlocks it, with no password typed.** It works at the
desk, on the sofa, or in a meeting room, and on Macs with no camera and no
Touch ID, like the Mac mini the owner uses. It is not a bed product: "from bed"
is one place it helps, not the pitch. Free remote-mouse apps can't do this.
The page has to say it in words before anything moves.

## Goals

- **The hero states the selling point** in one sentence, with the price ($4.99
  once, Mac app free) and the App Store CTA or waitlist.
- **One feature per section**, at the visitor's pace. Nothing races a
  timeline.
- **The look matches the app.** The iPhone app is designed like the Apple TV
  remote on iPhone: dark surfaces, rounded glass controls, one large touch
  area. The site should feel like the same product.
- **Fast first paint.** The hero is inline SVG, with no images to wait for.

## Non-goals

- Matching Apple's marketing style.
- Photoreal renders on the page. The Blender work stays in `tools/night-film/`
  in case a social video needs it.
- Computer use or voice control. It isn't built, so it isn't shown.

## Anti-goals (a failure even if it works)

- Motion that has to be watched to understand the product.
- Self-praise copy.
- Any capability the app does not have.
- Losing no-cloud, no-telemetry, or the SoftwareApplication schema.

## References (picked by the owner)

| Site | What we take |
|---|---|
| raycast.com, "Build the perfect tools" | The **blueprint style**: isometric line drawings on a dotted grid, numbered `FIG_0n` mono labels with callouts, one blue accent, exploded views. Sections are grid cells with hairline borders. |
| raycast.com, navbar and hero | A floating blurred pill navbar. A hero glow drawn from the product icon. |
| screen.studio | Hero media that changes into the real app screen as you scroll. |
| replay.software/sleeve | A background that stays still while each feature's images move over it. |
| cleanshot.com | A screenshot carousel of real app screens that works on mobile and desktop, and the bento board. |

Not used: mimestream.com and halide.cam (nothing the owner wanted), and the
competitors, which read as a decade old.

## Approaches considered

1. **Rendered video film.** Tried and rejected: too fast, unclear selling
   point, 1.6 MB.
2. **Rendered stills stacked in code.** Built and rejected: the same pacing
   problem, and it reads as a gimmick.
3. **Blueprint page (chosen).** Line drawings explain each feature calmly,
   real app captures prove the drawings, and the copy carries the message.

## The page, top to bottom

1. **Navbar:** a floating pill with the icon, Download, Support and Privacy.
2. **Hero:** the selling point.
   - **Left cell:** the `<h1>`, one line of lede, the price and the CTA.
   - **Headline:** "Face ID for your Mac."
   - **Right cell, `FIG_00`:** an isometric drawing of a desk with a Mac mini
     (labelled "no camera · no Touch ID"), a display and a keyboard. The iPhone
     floats in front, its screen layer exploded, with a dashed path to the
     display labelled "A glance · no password".
   - **Under the drawing:** a row reading "At your desk · On the sofa · In a
     meeting room".
   - **Lit elements:** only the Face ID glyph, the path and the unlocked display
     are blue.
   - **Motion:** a slow, CSS-only loop. The Face ID frame draws, a pulse
     crosses the path, and the lock opens. It holds still for long stretches,
     and reduced motion shows the unlocked frame.
   - **Phase 2:** on scroll, the phone in the drawing becomes the real Face ID
     screen, the Screen Studio pattern.
3. **Features:** one per cell, in the blueprint grid. A drawing for each,
   with real captures beside them in the carousel:
   - **FIG_01, the remote:** the phone app pulled apart in layers, labelled
     touch surface, lock/unlock, media keys and keyboard.
   - **FIG_02, apps:** open, switch and quit.
   - **FIG_03, the save prompt:** the card lifts off the phone with Save, Don't
     Save and Cancel.
   - **FIG_04, your Wi-Fi only:** phone, router and Mac, with the cloud crossed
     out.
4. **Screens carousel:** the real simulator captures, scrollable, with
   scroll-snap. It works by touch, and by arrow buttons on desktop.
5. **Bento:** no account, no cloud, no telemetry, local Wi-Fi only, one-time
   price, free Mac app, and the honest limits: it can't wake a sleeping Mac or
   get past FileVault.
6. **Buy, then FAQ, then footer:** these stay as they are today.

## Decisions made

- The hero is the blueprint drawing, not footage or a render.
- The pitch is Face ID for any Mac, anywhere in the room. No copy says "from bed".
- The drawings are SVG generated at build time from a small isometric helper
  (boxes and faces projected in code), so every figure shares one projection
  and line weight.
- The palette is the existing dark theme plus one blue accent, the app's
  system blue.

## Left to the builder

- The exact wording of the feature copy. Every claim is checked against the
  app source.
- Carousel details.
- Whether phase 2 (the scroll morph) ships with the first pass or follows it.

## First step

A spike: build the hero only, then judge the style on the live page before the
rest is built.
