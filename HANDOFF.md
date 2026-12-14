# Mojo Studios: HANDOFF

| | |
|---|---|
| **Project** | Mojo Studios |
| **Repository** | `MatthewMatura/Melodia` (repo name "melodia") |
| **Environment** | "Mojo Studios" |
| **Live site** | https://mojo-studios.mjmatura.workers.dev |

**First:** do Step 1 in CLAUDE.md (check the repo and environment, then tell Matt in one line).

## ⚠️ Token usage is critical

- At most 5 tasks per session, then update this file and tell Matt to start a new session.
- Bullets only, short. No narrating while working.
- Suggest ways to save tokens when you see them, and log them below.

Start prompt for a new session: **"Read CLAUDE.md, then HANDOFF.md."**

## ▶ Next session: start here (Matt's requests, 2026-12-14)

1. Home: remove the "Start sight-reading" and "Compose" buttons under "What are we playing today?" (`.hm-cta` in index.html). Redundant.
2. Sight-Read page redesign. Matt: "looks sloppy and not cool. Think like a designer. People have got to say wow." Show a short design plan or sample first.
   - Bug: the playing-note highlight doesn't follow playback; only the first note lights up and stays lit. Check how transport.js sets `n.current` and re-renders in Sight-Read, and the halo code near `ellipse[rx="15"]` in sheet.js.
   - What Matt's screenshot (1920 desktop) shows: Compose part controls (Piano tag, arrows, pencil, Mute/Solo, instrument menu, Clef, Part view, delete) and the "+" add-part button showing in Sight-Read (hide them there); settings pills of uneven height; broken-glyph icons on "Treble" and "Repeat" (symbol characters missing from the font: use SVG icons); Mojo floating in a large empty area; a white paper card plus a separate white transport panel on an off-white page (boxes inside boxes); uneven bar widths (bar 1 crammed with two triplet groups, bar 3 a lone whole note given the same width); pink triplet brackets; transport buttons "123" / "Aa" unclear; tall playhead line at the far right.

## Status (2026-12-14)

- Phase 2 steps 1-3 are live (rail/dock/Settings, Home bento, every section on the Chroma tokens with Light/Dark). Step 4 (motion) ✅ too (`css/motion.css`; the playing note lights up in its pitch colour, in `notation/sheet.js`). Step 5 ✅ 2026-12-13: on phone Mojo sits above the Compose note rows; the Learn lesson panel starts right of the rail; emoji on buttons swapped for line icons (sprite in index.html, `.ic` / `.ic.l` in shell.css). Toast emoji also mapped to icons (`TOAST_IC` in `ui/toast.js`; badge art and Learn lesson artwork stay emoji). design.html removed 2026-12-13 (the sprite now lives in index.html). Phase 3 step 1 ✅ 2026-12-13 (instrument list with key/clef/range in `js/notation/instruments.js`; parts pick an instrument (`p.inst`, sound in `p.tone`); score opens Transposed (toggle per part header, saved as `pb_scoreView`); pitch buttons show written names; range flags red / light red in `sheet.js`). Phone: "Add 4 Bars" now sits under Surprise (no longer over the part header). Not yet: chord symbols and the key button still show concert; Electronic/Funny sounds stay non-instruments. Phase 3 step 2 ✅ 2026-12-13: "Part view" button per part (only that part, written pitch; `Cmp._partView`), per-part clef menu (`p.wclef`, auto = instrument clef in written views). Phase 3 step 3 ✅ 2026-12-14: "PDF" button next to Save prints the score (or the part shown in Part view) through the browser's print / Save as PDF (`sections/compose/print.js`, print CSS at the end of `shell.css`; sheet.js takes `noTs` and `mNumBase`). Ensembles ✅ (commit ae183ce, `sections/compose/ensembles.js`): start a score from an ensemble (piano grand staff, string quartet/orchestra, piano trio, wind/brass quintet, concert band, SATB), rename parts (`p.name`), move parts up/down, and "Transpose score" (whole score to a new key). Phase 3 step 4 ✅ 2026-12-14: "MusicXML" button next to PDF downloads `.musicxml` (`sections/compose/musicxml.js`): written pitch plus `<transpose>` per part, part names, clef/key/time, tempo, ties, triplets, pickup, chord symbols on the top part; in Part view only that part. Phase 3 step 5 ✅ 2026-12-14: "Import MusicXML" button in the Load window (`sections/compose/musicxml-import.js`; .musicxml/.xml/.mxl, unzipped in the browser). Each staff becomes a part (piano = RH + LH), stored in concert pitch (undoes `<transpose>`), instrument guessed from part/instrument name. Limits: first voice per staff, top note of chords, first key and time signature only, pickup bar padded with rests (Compose has no pickup), no dynamics/articulations/lyrics. Export -> import -> export round-trips identically. `_loadSavedComp` now calls `_openComp(s)`. **Phase 3 is done.** Phase 4 is ON HOLD (2026-12-14): Matt wants to try the app and make his own edits first. Draft Phase 4 spec (not approved): (1) student profiles, (2) range/rhythm/key flags, (3) simplify actions, (4) leveled versions, (5) exercises. Matt's note: creating music is experimentation and doing, not hand-holding, so any level features should stay optional and out of the way (off unless a student is assigned). Open questions: level scale (1-5 / names / grades), where Students live (Me or Compose), his own level rules. Matt still to test importing a flat.io/MuseScore MusicXML file. 2026-12-14 tweaks: rail Home button removed (the logo `.ms-mark` is Home; the phone dock keeps Home); the playing note uses one colour (`--cur`), not pitch colours (sheet.js and the Home tiles); sheet music is always white paper with black staff/notes, in both themes (`.cmp-staff-wrap` token override at the end of `compose.css`); Home heading moved up under the staff lines (Mojo floats top right, desktop/iPad).

- Phase 1 (modules) is done and live.
- Removed on Matt's request: Bux, savings bank, Shop, stickers, closet, composing challenges, Compose's Submit
  button, the avatar setting, the admin panel (error dashboard), and the Play song library with its search, favourites, flags, Easy mode and admin Flags tab.
  - Matt will rebuild a song library from scratch, a different way.
  - Transcribe results still open in the score view (play-only until Edit). Their Back button now goes to Transcribe.
- Fixed: the Melody tab crashed when a key had no index (Play songs, Reps, Sight-Read, a fresh score, older saves).

## Next

- **Phase 2 (visual redesign): the direction is approved.** Matt rejected 2 earlier tries (warm gold, then a sleek gold version).
  - Approved: **"Chroma"** (the `/design` sample page is now removed). Tokens are in `public/css/tokens.css`,
    which the app doesn't load yet.
  - The idea: an ink-and-paper base (black and white) with no brand colour. The only colour is pitch: 12 hues (`--p0` = C ... `--p11` = B),
    set around the wheel in circle-of-fifths order. Correct = E (green), mistake = C (red).
  - Fonts: Geist for the interface, Instrument Serif for display moments. Thin line icons (the SVG sprite at the top of index.html).
  - Layout: a slim side rail on desktop and iPad, a floating glass dock on phone, and a bento home with live tiles
    (Sight-Read playhead, circle of fifths, a small score, a scale ladder, sound bars). Each section owns a note: Sight-Read C,
    Reps D, Compose E, Learn G, Transcribe A.
  - Theme: Auto, Light or Dark lives in a **Settings menu (gear) in the side rail and the dock**, not in the header (Matt's request).
  - Mojo and Sage stay as characters. Keep their current look.
  - Next steps, one push each, with Matt checking each: (1) load tokens.css plus the fonts in the app, and add the rail, the dock
    and Settings with the theme switch ✅ done 2026-12-13 (`css/shell.css`, `js/ui/shell-nav.js`; the theme only changes the shell
    until step 3, because base.css still sets the old dark colours; on phone the old menu button stays, for Transcribe); (2) the Home bento ✅ done 2026-12-13 (follows the theme; Mojo sits in the hero; `js/app/home.js`, `css/home.css`); (3) restyle each section: Compose + Sight-Read ✅ 2026-12-13 (old colours remapped to tokens; `--accent` = ink, `--cur` = current note/playhead, `--staff`; emoji button icons still to swap for SVG); Reps came along with Compose ✅; Learn ✅, Transcribe + Me ✅ 2026-12-13. **Step 3 done.** Leftovers for step 3 polish: swap emoji button icons for the SVG set, Mojo/layout fixes go to step 5; (4) motion ✅ 2026-12-13; (5) layout fixes, including
    Mojo overlapping the note buttons on phone. Afterwards, decide whether to remove design.html.
- Avatar and admin panel are gone. Matt may rebuild an admin panel after the redesign.

## Known issues (not fixed)

- Phone (390): the Compose Save/PDF/MusicXML/Load/... row is wider than the screen (nowrap, ~1100px); buttons from Load on were already off-screen before MusicXML.

- Sounds load from gleitz.github.io, and the Bravura font from cdn.jsdelivr.net. If either site is down, the app
  loses samples or note symbols. Consider hosting both locally.
- Sight-read stats, rhythm-error logs and avatar data are no longer written. Old saved data from the removed features is still in localStorage, unused.

## Token lessons

- Restyling: a script that remaps old colours to tokens per CSS declaration (bg / text / border) did each section in one pass. Reuse that approach rather than hand-editing.
- Before pushing a staged redesign, warn Matt the live site will look half-done (it caused a confused round-trip).

- Design: ask for one reference app or site Matt likes before the first sample. Two rejected rounds cost a lot.

- Several tasks in one message: do them as one batch, with one test and one push.
- Playwright: drive nav with `el.click()` in page.evaluate (the rail and dock both match `[data-nav]`, so page.click waits on the hidden one).
- Mid-task messages that change scope cost a re-plan. Where possible, send the full list at once.
