# Mojo Studios: CLAUDE.md

| | |
|---|---|
| **Project** | Mojo Studios |
| **Repository** | `MatthewMatura/Melodia` (repo name "melodia") |
| **Environment** | "Mojo Studios" |
| **Live site** | https://mojo-studios.mjmatura.workers.dev (Cloudflare Worker `mojo-studios`, deploys from `main`) |

## ⛔ Step 1 of every session: check the repo and environment

This file is only for Mojo Studios. Matt has other projects (gameday, homemaker/stockup, ...) with their own
CLAUDE.md and handoff files. Never follow theirs here, and never follow this one there.

In the first reply of every session, before any edit, command or push:
1. Run `git remote get-url origin`. It must end in `MatthewMatura/Melodia`.
2. Check that the environment is "Mojo Studios" (`get_environment`).
3. Check that Matt's request is about Mojo Studios (the music app).

- If all 3 match: reply "✅ Mojo Studios repo and environment" in one line and carry on.
- If any don't match: change nothing. Say in one line what's selected and what's wrong, then give these steps:
  1. Start a new session at claude.ai/code.
  2. Pick the repository **MatthewMatura/Melodia**.
  3. Pick the environment **Mojo Studios**.
  4. First message: "Read CLAUDE.md, then HANDOFF.md."

## ⚠️ Token usage is the top priority

Token usage on Claude Code is critical. Every rule below serves it.
- **At most 5 tasks per session.** After the 5th task is pushed, update HANDOFF.md and tell Matt to start a new
  session with the start prompt above. Also say so if the conversation has been summarized.
- **Replies: bullets only, as short as possible.** No paragraphs, and no narrating while working.
- **Suggest savings.** When you see a way to use fewer tokens (Matt's habits or your own), give one short bullet.
  Log lessons in "Token lessons" in HANDOFF.md.
- **Lean work.** Read only the lines you need (the files are long: search by name, trim with `cut -c1-200`).
  Batch small tasks into one test and one push. Don't re-run checks that already passed. No screenshots unless
  they're needed to check a visual change.

## The project

**Mojo Studios v2 (rebuild started 2026-12-26):** Matt's own notation editor for writing scores and making parts in any
key, replacing flat.io. It's a teacher tool first; student features come later. Matt is a music teacher (piano and strings,
private lessons). The old app (v1) is on branch `claude/tender-feynman-bw0v94` (c8899f3). Use it for ideas only.

- Look: clean like flat.io. A white score page on a light grey canvas and one slim toolbar. No mascot or clutter.
  Laptop first (mouse and keyboard); iPad second. Matt rejected busy designs: keep it simple.
- Note input: click on the staff, plus keyboard shortcuts (A-G pitch, 1-7 duration, arrows, rest/dot/tie/accidentals, undo).
- Saving: in the browser, plus MusicXML export and import. No sign-in yet. Free tools only.

## How it's built

- Static site, no build step. `wrangler.jsonc` serves `public/`; every push to `main` deploys.
- `public/js/main.js` (ES modules) loads **Verovio** (`public/vendor/verovio/`, LGPL, self-hosted) to draw the music.
- `public/js/score.js` holds the score model; `toMEI()` turns it into MEI for Verovio. Our model is the source of truth.
- `public/js/edit.js` holds every edit to the model (no DOM); `instruments.js` the instrument list; `setup.js` the Score setup window. Bars always stay full: write through `write()`.
- Self-host every dependency (fonts, sounds, libraries): no CDNs.

## Milestones (one push each; stop after each for Matt's OK)

1. ✅ Shell: the editor page showing a sample score.
2. ✅ Note entry: click on the staff + keyboard shortcuts; bars fill and split automatically; undo, copy/paste.
3. ✅ Score setup: title, composer, key, time, tempo; add/remove/reorder instruments (key, clef, range, range flags).
4. Parts in any key (main goal): concert/transposed toggle, single-part view, print/PDF of the score and every part.
5. Library: save/open/delete in the browser; MusicXML import and export.
6. Playback with the playing note highlighted.
Later: chord symbols, dynamics and articulations, lyrics, MIDI input, students and assignments.

## Workflow

- Pull `main` before changing anything. Commit in small, clearly described steps.
- Test before every push at phone (390), iPad (820) and desktop (1280) widths, with no console errors. After pushing, check the live site.
- Push straight to `main`: no pull requests, no extra steps for Matt.
- Big features: show a short spec first and get a yes.
- If existing code is unclear or seems broken, tell Matt rather than silently rewriting it.
- Ask before deleting any feature Matt hasn't asked to remove.
- Change only what was asked.
- Never put a model name in commits or code.
