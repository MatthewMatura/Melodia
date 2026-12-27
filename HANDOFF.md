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

- New direction 2026-12-26: practice coach, not an arranging tool (rules and milestones in CLAUDE.md). flat.io stays for arranging.
- Coach milestone 1 is live at `/listen.html`, **waiting for Matt to try it on a real instrument**. So far only tested on made-up sounds.
  If it mishears: ask Matt to press "Copy this report" and paste it. It lists every heard note (start, length, pitch), enough to tune
  `hear.js` (thresholds in `track`) or the weights in `diagnose.js`. Add each real mistake to `tests/ear.mjs` as a case.
- 2026-12-27: metronome picker (30-160, starts at 60) and a two-bar count-off added; the click keeps going while they play. The coach says so if they
  play faster or slower than it. If a real speaker's click confuses the listening, lower the click volume or the filter in `hear.js`.
- Piano option added (one note at a time): `Hearing(rate, struck)` finds notes by their attack, and `diagnose(..., fixedPitch)` skips tuning comments.
- Next, once Matt trusts it: milestone 2 (coach loop). `diagnose()` already returns `kind`, `from`, `to` for the next step;
  the loop needs to follow a part of the piece, a count-in, tempo steps and a speaking queue.
- Editor on hold: model holds concert pitch, except octave instruments keep their written octave (`concertShift`, `transpose`).
  Verovio: keep `condense: 'none'` and `pageHeight: 60000`.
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
- Ask what problem a tool should solve before building it: three editor milestones were built before it came out that practice was the real need.
