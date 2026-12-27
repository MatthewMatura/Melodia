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

**Mojo Studios is a practice coach (new direction, 2026-12-26).** Matt keeps flat.io for arranging. His problem is students not
practicing well at home: they need to be told what to do next, as if an experienced teacher were there. Matt is a music
teacher (piano and strings, private lessons). The old app (v1) is on branch `claude/tender-feynman-bw0v94` (c8899f3): ideas only.

How the coach must work (Matt's rules):
- The student just plays; the app listens and decides what's next. No preset bars, menus or choices. Every student is different.
- After a run: one good thing, one thing to fix, then straight into the next step. Leave no gap to wonder what to do, or to quit.
- Slow is the main rule: students always need to be made to go slower. The app sets the speed; faster is earned.
- No red/green or marks while they play: too distracting. A soft position marker and rare short reminders only.
- When unsure what it heard, say nothing rather than mark a right note wrong.
- Sound is analysed on the device, never saved or sent. Free tools only. No sign-in.
- Pedal is an integral part of piano playing: the app must hear through it, and later coach it, as teachers do.
- One note at a time for now: strings and piano. Matt tests on a **piano**. Chords and two hands later.

- Look: clean like flat.io. A white score page on a light grey canvas and one slim toolbar. No mascot or clutter.
  Laptop first (mouse and keyboard); iPad second. Matt rejected busy designs: keep it simple.
- Score editor (built, on hold; keep it): click on the staff, plus keyboard shortcuts (A-G pitch, 1-7 duration, arrows, rest/dot/tie/accidentals, undo).
- Saving: in the browser, plus MusicXML export and import. No sign-in yet. Free tools only.

## How it's built

- Static site, no build step. `wrangler.jsonc` serves `public/`; every push to `main` deploys.
- `public/js/main.js` (ES modules) loads **Verovio** (`public/vendor/verovio/`, LGPL, self-hosted) to draw the music.
- `public/js/score.js` holds the score model; `toMEI()` turns it into MEI for Verovio. Our model is the source of truth.
- `public/js/edit.js` holds every edit to the model (no DOM); `instruments.js` the instrument list; `setup.js` the Score setup window. Bars always stay full: write through `write()`.
- `public/js/coach/`: `hear.js` microphone sound -> notes; `follow.js` places notes in the music (stops, repeats, skips);
  `diagnose.js` picks what matters and the next step; `metronome.js` the click (4500 Hz; `hear.js` filters it out); `page.js` the page. Check changes with `node tests/ear.mjs` (made-up violin sounds) and `node tests/piano.mjs`.
- Self-host every dependency (fonts, sounds, libraries): no CDNs.

## Milestones (one push each; stop after each for Matt's OK)

1. ✅ Listening test (`/listen.html`): hears a string player and says what to practice. Matt must judge it on a real instrument.
2. Coach loop: a spoken 10-minute session that keeps choosing the next step (repeat, slower, fewer notes, move on, back in context).
3. Load flat.io pieces (MusicXML import) and optional reminders pinned to bars.
4. Student links; remembers each student's trouble spots on their own device.
Later: piano chords and two hands (USB/MIDI first, then microphone), recordings of Matt's voice.
On hold: the score editor (`/`), done up to score setup; parts in any key, print and playback were next.

## Workflow

- Pull `main` before changing anything. Commit in small, clearly described steps.
- Test before every push at phone (390), iPad (820) and desktop (1280) widths, with no console errors. After pushing, check the live site.
- Push straight to `main`: no pull requests, no extra steps for Matt.
- Big features: show a short spec first and get a yes.
- If existing code is unclear or seems broken, tell Matt rather than silently rewriting it.
- Ask before deleting any feature Matt hasn't asked to remove.
- Change only what was asked.
- Never put a model name in commits or code.
