# Mojo Studios: architecture

A static site served by the Cloudflare Worker `mojo-studios` (`wrangler.jsonc` serves `public/` as-is).
Every push to `main` deploys. No build step: the browser loads plain CSS files and native ES modules.
All user data lives in the browser's `localStorage`.

## Files

```
public/
  index.html        markup only: every screen ("view") is a <div class="view"> in here
  css/              styles, linked from index.html in this order (later files win on ties)
  js/main.js        entry point: imports every module in a fixed order (see "Load order")
  js/...            the modules (map below)
  songs.js          Play song library (window.SONG_LIBRARY). Add songs here.
  transcribe.js     Transcribe: audio to notes (window.Transcriber) plus its screen
```

## JavaScript module map

The app is one object, `Cmp` (in `js/app/cmp.js`). Each section module adds its methods to it with
`extend(Cmp, {...})`, so inside any method `this` is `Cmp` and every method can call every other one.
(`extend` copies getters and setters as they are. `Object.assign` would run them.)

| Area | Module | What's in it |
|---|---|---|
| Start-up | `boot/profile-cleanup.js` | One-time removal of the old student-profile data |
| | `app/cmp.js` | `Cmp` core: shared state, `init()`, `navTo()`, menu, stashing state between modes; `extend()` |
| | `app/start.js` | On DOMContentLoaded: sets up the user record, runs `Cmp.init()` |
| | `app/home.js` | Home screen render |
| UI shell | `ui/toast.js` | `Toast`: messages and the mascot speech bubble |
| | `ui/shell-events.js` | Button press feedback, speech warm-up |
| Storage | `core/storage.js` | `S` (JSON under `pb_` keys), `U` (user record: XP, badges, streak) |
| Data | `data/badges.js`, `data/learn-data.js` | Badge list; Learn content |
| Notation engine | `notation/sheet.js` | `CmpSheet`: staff geometry, clefs, key signatures, glyphs (Bravura font) |
| | `notation/render.js` | `Cmp.render()`: draws the score |
| Playback | `audio/ks-worklet.js` | Karplus-Strong piano string (AudioWorklet source) |
| | `audio/sample-bank.js` | `SampleBank`: soundfont samples |
| | `audio/tones.js` | Instrument and drum sounds |
| | `audio/scheduler.js` | Note scheduling, audio output |
| | `audio/transport.js` | Play, pause, stop, loop, repeat |
| Compose | `sections/compose/setup.js` | Start, time signatures, note buttons, clef/key pickers, tabs, parts list |
| | `sections/compose/editing.js` | Tempo, adding notes, undo, select, replace, delete |
| | `sections/compose/pitch.js` | Melody tab: pitches and scales |
| | `sections/compose/harmony.js` | Harmony tab: chords |
| | `sections/compose/parts-measures.js` | Parts (mute, solo), zoom, measures |
| | `sections/compose/time-signature.js` | Time signature pickers |
| | `sections/compose/selection.js` | Measure selection, copy and paste |
| | `sections/compose/toggles.js` | Triplets, loop, metronome, drums, pitch labels, counting |
| | `sections/compose/surprise.js`, `rhythm-validator.js` | Random rhythms and melodies, and their checker |
| | `sections/compose/file.js` | Save, load, title, submit, tap tempo, repeat |
| | `sections/compose/assignments.js` | Built-in composing challenges (goals, progress), chooser gate, checklist |
| Play | `sections/play/library.js` | Song library, search, favourites, flags, Easy mode, `openSong()` |
| | `sections/play/toolbox.js` | Change a song's clef, key, octave |
| Reps | `sections/reps.js` | Scales and arpeggios in any key, rhythms |
| Sight-Read | `sections/sightread.js` | Levels, bars, random exercises |
| Learn | `sections/learn/lessons.js` | Topics, rounds, quizzes, lessons, records, rewards |
| | `sections/learn/diagrams.js` | Lesson diagrams |
| Transcribe | `../transcribe.js` | Analysis core and the Transcribe screen |
| Me | `sections/me.js` | Name, voice setting |
| Game economy | `economy/bux-bank-shop.js` | Bux, savings bank, older Shop render |
| | `economy/shop.js` | Clothes shop render, colour sort |
| | `economy/sticker-board-legacy.js` | Unused leftover: stickers were removed, nothing opens this |
| Mojo character | `mojo/wardrobe.js`, `mojo/fit.js` | Clothing data and art, fitted to Mojo's body |
| | `mojo/closet.js` | Owned and equipped items, preview, buying |
| | `mojo/hooks.js` | Wraps `navTo`, `renderMe`, `setTab` for Mojo; app version stamp; start-up |
| Admin | `admin/admin.js` | Admin panel (logs, stats, flags) |

## Load order

Modules run in the order `js/main.js` imports them. The order matters, because some modules wrap
methods added earlier: `mojo/hooks.js` wraps `navTo`, and `transcribe.js` wraps `navTo` and `openSong`.
Keep new imports in the right place:

1. Core (cleanup, data, storage, toast, notation, samples, `Cmp` core)
2. Sections (each extends `Cmp`), then `app/start.js`
3. Mojo, shop, assignments, `mojo/hooks.js`
4. `songs.js`, Play library, Reps
5. `transcribe.js` (last)

All modules run before the page's `DOMContentLoaded` event. Start-up code that must wait for
`Cmp.init()` listens for that event.

## Globals

The HTML uses inline handlers (`onclick="Cmp.navTo('play')"`), so these are also published on
`window`: `Cmp`, `S`, `U`, `Toast`, `CmpSheet`, `SampleBank`, `BADGES`, `LEARN_DATA`. Modules
import what they use. Data published only on `window`: `SONG_LIBRARY`, `Transcriber`,
`MOJO_*` (wardrobe), `APP_VERSION`, `_MELODIA_KS_WORKLET`.

## Saved data (localStorage)

Never rename these keys: existing users' data lives under them.

- `melodia:*` — saves, name, voice, reps, favs, recents, songplays, flags, approved, srStats,
  rhythmUsage, errors, missedbank, retrybonus, transcriptions, asgnActive, asgnClaim, saveReward,
  bux, buxlog, bank*, stickers/stickerboard/stickerpos (old), avatar
- `mojo:*` — owned, equip, wearcount
- `pb_user`, `pb_user-songs` — via `S` in `core/storage.js`

## CSS

`css/base.css` holds the reset and base tokens. Then one file per area (compose, toast, compose
tabs, menu, home, learn, transcribe, top bar Bux, Me, compose gate, Mojo, Play library). Last is
`css/modern-skin.css`, which overrides earlier rules on purpose.
