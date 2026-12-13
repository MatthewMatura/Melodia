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
3. Check that Matt's request is about Mojo Studios (music practice, Compose, Reps, Sight-Read, Learn, Transcribe).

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

A music practice and teaching app for kids and adults. Matt is a music teacher (piano and strings, private
lessons, formerly public school). Goal: fun for kids, polished enough for adults and teachers, and Matt's main tool
for arranging, writing assignments and making parts (replacing flat.io).
Sections: Sight-Read, Reps (scales and arpeggios), Compose (notation engine, Bravura font), Transcribe (audio to
notes), Learn, Me. **Music only:** Bux, Shop, stickers, closet, composing challenges and the Play song library
were removed on purpose. Don't bring them back.

## How it's built

- Static site, no build step. `wrangler.jsonc` serves `public/`. Every push to `main` deploys, so keep `main` working.
- `public/index.html` is the markup, `public/css/` holds the styles, and `public/js/` holds native ES modules,
  loaded by `js/main.js`. See **ARCHITECTURE.md** for the module map and load order.
- All data is in localStorage. Never rename the `melodia:*`, `mojo:*` or `pb_*` keys: users' data lives under them.
- Free only: no paid services.

## Workflow

- Pull `main` before changing anything. Commit in small, clearly described steps.
- Test before every push: `npx wrangler dev`, then click through the changed sections at phone (390), iPad (820)
  and desktop (1280) widths, with no console errors. After pushing, check the live site.
- Push straight to `main`: no pull requests, no extra steps for Matt.
  - Cloud sessions are told to push only to their `claude/...` branch, so the safety check blocks a push to `main`.
    Commit and push the branch, then run `git push -q origin <branch>:main` as the last call so Matt can approve it.
- Big features: show a short spec first and get a yes.
- If existing code is unclear or seems broken, tell Matt rather than silently rewriting it.
- Ask before deleting any feature Matt hasn't asked to remove.
- Change only what was asked.
- Never put a model name in commits or code.

## Plan (one phase at a time; stop after each and wait for Matt's OK)

1. ✅ Restructure into modules.
2. Visual redesign: warm and polished (GarageBand or Duolingo, not childish), design tokens, one SVG icon set,
   motion and feedback for the fun, light and dark modes, works on laptops.
3. Parts in different keys (top priority): transposing instruments, clefs, ranges, part and score views,
   PDF and MusicXML export, MusicXML import.
4. Level-aware arranging: student profiles, range and rhythm flags, simplify actions, leveled versions, exercises.
5. Assignments backend: Worker plus D1, teacher studios with join codes. Ask Matt before choosing how sign-in works.
