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

**Rebuilding from scratch (started 2026-12-26).** Matt cleared the repo. The old app (v1) is kept on the branch
`claude/tender-feynman-bw0v94` (commit c8899f3): look there for ideas or code, but don't copy it back unasked.
What the new app is, how it's built and the plan are not decided yet: agree a short spec with Matt first, then
write them here.

Matt is a music teacher (piano and strings, private lessons, formerly public school). Free tools only: no paid services.

## How it's built (for now)

- `wrangler.jsonc` serves `public/` as a static site. Every push to `main` deploys.

## Workflow

- Pull `main` before changing anything. Commit in small, clearly described steps.
- Test before every push at phone (390), iPad (820) and desktop (1280) widths, with no console errors. After pushing, check the live site.
- Push straight to `main`: no pull requests, no extra steps for Matt.
- Big features: show a short spec first and get a yes.
- If existing code is unclear or seems broken, tell Matt rather than silently rewriting it.
- Ask before deleting any feature Matt hasn't asked to remove.
- Change only what was asked.
- Never put a model name in commits or code.
