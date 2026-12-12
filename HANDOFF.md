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

## Status (2026-12-12)

- Phase 1 (modules) is done and live.
- Removed on Matt's request: Bux, savings bank, Shop, stickers, closet, composing challenges, Compose's Submit
  button, the avatar setting, the admin panel (error dashboard), and the Play song library with its search, favourites, flags, Easy mode and admin Flags tab.
  - Matt will rebuild a song library from scratch, a different way.
  - Transcribe results still open in the score view (play-only until Edit). Their Back button now goes to Transcribe.
- Fixed: the Melody tab crashed when a key had no index (Play songs, Reps, Sight-Read, a fresh score, older saves).

## Next

- **Phase 2 (visual redesign).** Waiting for Matt's go. See the plan in CLAUDE.md.
  - Avatar and admin panel are gone. Matt may rebuild an admin panel after the redesign.

## Known issues (not fixed)

- Compose on phone: Mojo overlaps the note buttons.
- Sounds load from gleitz.github.io, and the Bravura font from cdn.jsdelivr.net. If either site is down, the app
  loses samples or note symbols. Consider hosting both locally.
- Sight-read stats, rhythm-error logs and avatar data are no longer written. Old saved data from the removed features is still in localStorage, unused.

## Token lessons

- Several tasks in one message: do them as one batch, with one test and one push.
- Mid-task messages that change scope cost a re-plan. Where possible, send the full list at once.
