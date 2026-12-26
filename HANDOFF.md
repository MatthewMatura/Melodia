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

- 2026-12-26: Matt cleared the repo to rebuild Mojo Studios from scratch. `public/` holds only a blank `index.html` (the live site is blank on purpose).
- Old app (v1): branch `claude/tender-feynman-bw0v94`, commit c8899f3. A `v1-final` tag couldn't be pushed (the proxy refuses tags).
- Next: agree a short spec with Matt before writing any code. Settle what the app does, which sections it has and in what order, how it's built, the design reference, and whether old users' saved data matters. Then write the spec into CLAUDE.md.
- v1 lessons: Matt rejected 3 visual directions (warm gold, sleek gold, the Sight-Read "sheet" redesign: "too complicated, looks bad"). Simpler is better. Get one visual reference before any design work.

## Token lessons

- Restyling: a script that remaps old colours to tokens per CSS declaration (bg / text / border) did each section in one pass. Reuse that approach rather than hand-editing.
- Before pushing a staged redesign, warn Matt the live site will look half-done (it caused a confused round-trip).

- Design: ask for one reference app or site Matt likes before the first sample. Two rejected rounds cost a lot.

- Several tasks in one message: do them as one batch, with one test and one push.
- Playwright: drive nav with `el.click()` in page.evaluate (the rail and dock both match `[data-nav]`, so page.click waits on the hidden one).
- Mid-task messages that change scope cost a re-plan. Where possible, send the full list at once.
