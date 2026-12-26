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

## ▶ Next session: start here

- v2 spec agreed 2026-12-26 (see CLAUDE.md). Milestone 1 ✅: shell + sample score (Ode to Joy, violin + cello) drawn by Verovio 6.5.0.
- Milestone 2 ✅ (2026-12-26, OK'd): note entry. Click a rest's column to write, click a note to select; shortcuts are in the "?" box.
  `edit.js` = model edits in ticks (128 to a whole note); `main.js` = selection/caret, hit-testing, undo.
- Not in yet: chords / two notes at once (needed for piano; ask Matt where it goes), two-staff piano parts, saving (milestone 5: a reload loses edits).
- Milestone 3 ✅ (2026-12-26, waiting for Matt's OK): score setup (click the title, top right). Piano = two parts in a row (`grand`, `lower`).
  Changing the time re-bars (`setTime`); changing the key can move the notes (`setKey`).
- Next, after Matt's OK: milestone 4 (parts in any key, print/PDF). The model holds concert pitch, but octave instruments (double bass, guitar)
  keep their written octave. `concertShift(part)` = written-to-model interval; `transpose()` in edit.js applies one. Ranges are written pitch.
  `viewClef()` shows low transposing instruments in bass clef at concert pitch; the transposed view should use `part.clef`.
- Verovio: keep `condense: 'none'` (or empty piano staves vanish) and `pageHeight: 60000` (or page numbers appear mid-score).
- Old app (v1): branch `claude/tender-feynman-bw0v94`, commit c8899f3. Git tags can't be pushed from these sessions.
- v1 lessons: Matt rejected 3 busy visual directions. Simpler is better.

## Token lessons

- Restyling: a script that remaps old colours to tokens per CSS declaration (bg / text / border) did each section in one pass. Reuse that approach rather than hand-editing.
- Before pushing a staged redesign, warn Matt the live site will look half-done (it caused a confused round-trip).

- Design: ask for one reference app or site Matt likes before the first sample. Two rejected rounds cost a lot.

- Several tasks in one message: do them as one batch, with one test and one push.
- Playwright: drive nav with `el.click()` in page.evaluate (the rail and dock both match `[data-nav]`, so page.click waits on the hidden one).
- Mid-task messages that change scope cost a re-plan. Where possible, send the full list at once.
- Wrong environment picked: `switch_environment` to "Mojo Studios" fixes it in the same session (Matt approves once). No need to restart.
