# LASTCONTEXT — Last Session Summary

> Read with [`AGENTS.md`](./AGENTS.md) and [`PENDING.md`](./PENDING.md) at the start of every session.
> **Overwrite this file before every task commit** with the latest state. Older entries can be kept short in the History section.

## Current state

- **Date:** 2026-11-29
- **Branch:** `feature/REPO-01-personal-repository-docs` (from local `develop`; documentation only)
- **Phase:** 0 — Project setup & agent config (see [`PENDING.md`](./PENDING.md))

- **REPO-01 complete:** user confirmed public fork `https://github.com/DarkoVS/wiel-challenge-web` with both branches. Local configuration verified: `origin` points to the fork, `upstream` to `wielstudio/wiel-challenge-web`; `main` tracks `origin/main` and `develop` tracks `origin/develop`.

## What was done in the last session

### Task 0.8 — REPO-01

- User confirmed the public fork `https://github.com/DarkoVS/wiel-challenge-web` and both branches. Local configuration confirms `origin` points to the personal fork, `upstream` to `wielstudio/wiel-challenge-web`, and local `main`/`develop` track their respective `origin` branches. Remote GitHub state was not independently rechecked during this separation.
- Only this task's status and context updates are prepared here. Other setup tasks and DAT-01 have separate worktrees.
- Verification: local documentation scope and whitespace checks; no application code changed. CI/security settings were not changed.
- The user authorized one local commit for this task. Pushes and merges remain unauthorized.

### Earlier setup context

- Cloned `wielstudio/wiel-challenge-web` (it was empty).
- Wrote `README.md`: stack, execution order, requirements with IDs (GEN, DES, DAT, HDR, HOME, FLT, MENU, CART, FTR, ADM, SOC, API, SEO, MCP, TEST, DEP), and phases.
- Created the agent config: `AGENTS.md` (mandatory rules), `CLAUDE.md` (imports `AGENTS.md`), `PENDING.md`, `LASTCONTEXT.md`, and `docs/`.
- Added to scope: product search (SRCH-*), promo pop-up on site entry (PROMO-*), functional testing (TEST-*), and repo/agent rules (REPO-*, AI-*).
- Testing rule: short suites run locally; heavy suites run in parallel on GitHub Actions (free and unlimited on public repos).
- Made the initial commit on `main` and created `develop` from `main`.
- Added backend reliability: rate limiting (RATE-*), idempotency keys + outbox so there are no duplicate or lost orders (IDEM-*), a Postgres-backed worker (WRK-*), Docker + Compose (DOCK-*), and error handling in the console and the UI (ERR-*). See `docs/reliability.md`.
- Added the logo pipeline (LOGO-*): download logos → image-to-SVG → AI polish → SVGO → variants.
- Pushed `main` and `develop` to `origin` (`wielstudio/wiel-challenge-web`).

## Key decisions

| Decision | Reason |
|---|---|
| Backend on **Render**, DB on **Neon** (not Cloudflare) | Cloudflare Python Workers don't support FastAPI + SQLAlchemy + Postgres drivers well. Render runs FastAPI as is. |
| Uploaded media goes to Cloudinary / Supabase Storage | Render's free disk is wiped on every deploy. |
| `llms.txt` (not `llm.txt`) | That's the name of the convention agents look for. |
| Functional / numeric tests only, no visual tests | Saves time; covers what can break (totals, promos, auth, hours). |
| Gitflow + one commit per task | Requested by the team. |
| Deploy only at the end (Phase 9) | Requested by the team. |

## Open questions / missing inputs

- Google Maps / Business profile link of the bar (for the real rating and the map).
- Figma file link.
- Bar WhatsApp number for checkout.
- Confirm the mock admin credentials (`admin@holandeserrante.demo` / `admin123`).

## Next step

1. Review task 0.8 documentation on `feature/REPO-01-personal-repository-docs`. One local task commit is authorized. Obtain explicit approval before pushing or merging.
2. Keep other setup tasks and DAT-01 separate.

## History

- 2026-11-29 — Phase 0 setup (this entry).
