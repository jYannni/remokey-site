# Night film: how the stills are made

The landing page's film (`src/components/NightFilm.astro`) is a stack of
Cycles stills that the browser crossfades. It is not a video. This folder holds
the scripts that make those stills. Their outputs are committed:
`public/film/*` holds the images and `src/data/film-layout.json` says where
each screen sits. Re-run the scripts only to change the room, the camera, or a
screen.

## Inputs (not in the repo)

- **Models**, kept outside the repo on the owner's drive:
  - **MacBook Pro M3 16"** `.blend`, from Sketchfab. Its licence is unconfirmed:
    check it before reusing the model anywhere else. Only rendered pixels ship.
  - **iPhone 16 Pro Max** glTF by MajdyModels, CC-BY-4.0. The credit is on the
    site's credits line.
- **Phone screens**:
  - Captures of the real app in the iOS simulator, with the Mac named "Sam's
    MacBook Pro" and the clock set to 23:41.
  - The Face ID sequence, from the owner's iPhone screen recording, cleaned by
    `clean-faceid.mjs`.
  - The save prompt, rebuilt over a capture by `save-prompt.mjs`.
- **Blender 5.2**, run headless.

All scripts read and write one work folder, set with `FILM_WORK` (default
`./work`).

## Order

1. **Textures:**
   - `make-textures.mjs` makes the TV lock screen, the Mac wallpaper and desktop,
     and the video site.
   - `video_frame.py` renders the video site's sunset frame.
   - `prep-phone.mjs` normalises the phone captures to 1170×2532.
2. **Scene:**
   - `build_scene.py` builds the room, TV, MacBook, iPhone and camera into
     `scene2.blend`.
   - `anim.py` adds the screen-state node chains and saves `anim.blend`.
     `plates.py` reads the lighting states from those chains.
3. **Stills:** `plates.py`, run once for each of these:

   ```bash
   B=/Applications/Blender.app/Contents/MacOS/Blender
   $B -b anim.blend -P plates.py -- blue  land work/full/land 256        # room, TV lock-screen light
   $B -b anim.blend -P plates.py -- warm  land work/full/land 256        # room, video light + lamp up
   $B -b anim.blend -P plates.py -- blue  port work/full/port 256
   $B -b anim.blend -P plates.py -- warm  port work/full/port 256
   $B -b anim.blend -P plates.py -- phone land work/full/phone 256       # iPhone body, screen cut out
   $B -b anim.blend -P plates.py -- screens land work/full/room-land 32 100 job-room.json
   $B -b anim.blend -P plates.py -- screens port work/full/room-port 32 100 job-room.json
   $B -b anim.blend -P plates.py -- screens land work/full/phone 32 100 job-phone.json
   ```

   - **Cut-outs:** every screen is a holdout to the camera, so the stills are
     transparent where the screens are. The screens still light the room.
   - **Screen passes:** each one renders only that screen, through the same
     camera and with no tone mapping. Its perspective is baked in, and it lines
     up with the cut-out.
   - **Phone crop:** the phone passes share the sprite's crop exactly.
     `prep-web.mjs` refuses to run if they don't.
4. **Web assets:** `node prep-web.mjs work/full <repo>` writes:
   - the AVIF and WebP plates, plus WebP screens and phone images, to `public/film/`
   - `src/data/film-layout.json`

## Rules the scripts keep

- Copy a visitor reads stays in page text, never in a still: captions, the
  title card, the price.
- The landscape (16:9) and portrait (9:16) plates are separate camera framings,
  not crops of each other.
- The Mac is shown locked but awake. The app cannot wake a sleeping Mac.
