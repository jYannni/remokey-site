# Feature stills: how the phone screens are made

`src/components/FeatureStills.astro` shows five frames from the owner's own
dark-mode captures of the iPhone app. The originals stay off the repo: they
show the owner's Mac name, their own apps, and a third-party app (Microsoft Word).
These scripts retouch them. Their outputs are committed in `public/features/`.

1. **`mac-icons.swift`** renders Apple's own Mac app icons (Activity Monitor,
   Calendar, Finder, Mail, Maps, Messages, Music, Notes, Photos, Safari,
   TextEdit, TV) to PNG from this Mac's system files:

   ```bash
   swift mac-icons.swift <work>/icons
   ```

2. **`retouch-recording.mjs`** takes four frames of the recording
   (`f0.6.png`, `f3.3.png`, `f5.0.png`, `f11.0.png`, extracted with
   `ffmpeg -ss <t> -frames:v 1`) and writes `trackpad`, `apps`, `quit` and
   `save`. It changes:
   - the status bar to 23:41
   - "Yanko's Mac mini" to "Sam's Mac mini"
   - the running-apps grid, rebuilt with the Apple icons in alphabetical order
   - Microsoft Word to TextEdit, in the grid, the header, the Quit menu and the
     save card

   ```bash
   node retouch-recording.mjs <work> <repo>
   ```

3. **`retouch-media.mjs`** does the same for the media screenshot
   (`media-src.webp`): the status bar and the device name.

Every edit is checked against the source, so no claim or screen state is
invented. The geometry is measured from 1170×2532 recording frames, and from
a 924×2000 screenshot for media.
