
# LASTCONTEXT — Last Session Summary

> Read with [`AGENTS.md`](./AGENTS.md) and [`PENDING.md`](./PENDING.md) at the start of every session.
> **Overwrite this file before every task commit** with the latest state. Older entries can be kept short in the History section.

## Current state

- **Date:** 2026-11-30
- **Branch:** `feature/REPO-05-branch-protection-docs`
- **Phase:** 0 — Project setup & agent config (see [`PENDING.md`](./PENDING.md))

- **REPO-01 complete:** Personal public fork configured. Both `main` and `develop` are present and tracked locally. Pull request merged into the personal fork's `develop` branch.
- **REPO-05 partially complete (user-reported, not independently verified):** Branch protection requires PRs for `main` and `develop` and disallows bypassing the rules. Required approvals are disabled. Required CI checks remain pending until Phase 3 task 3.5.

## What was done in the last session

### Task 0.8 — REPO-01

- User confirmed the public fork `https://github.com/DarkoVS/wiel-challenge-web`.
- Local configuration verified: `origin` points to the personal fork and `upstream` to `wielstudio/wiel-challenge-web`.
- Local `main` and `develop` track their respective `origin` branches.
- Documentation checks passed.
- Pull request successfully merged into `develop`.

### Task 0.5 — REPO-05

- Documented branch protection settings reported by the user.
- Required passing CI checks remain pending Phase 3 task 3.5.
- Task commit pushed to the personal fork.
- Pull request opened; documentation conflict resolution in progress.
- No application code or security settings changed by this documentation task.

### Earlier setup context

- Cloned `wielstudio/wiel-challenge-web` (it was empty).
- Wrote `README.md`: stack, execution order, requirements with IDs (GEN, DES, DAT, HDR, HOME, FLT, MENU, CART, FTR, ADM, SOC, API, SEO, MCP, TEST, DEP), and phases.
- Created the agent config: `AGENTS.md` (mandatory rules), `CLAUDE.md` (imports `AGENTS.md`), `PENDING.md`, `LASTCONTEXT.md`, and `docs/`.
- Added to scope: product search (SRCH-*), promo pop-up on site entry (PROMO-*), functional testing (TEST-*), and repo/agent rules (REPO-*, AI-*).
- Testing rule: short suites run locally; heavy suites run in parallel on GitHub Actions (public repository).
- Made the initial commit on `main` and created `develop` from `main`.
- Added backend reliability: rate limiting (RATE-*), idempotency keys + outbox so there are no duplicate or lost orders (IDEM-*), a Postgres-backed worker (WRK-*), Docker + Compose (DOCK-*), and error handling in the console and the UI (ERR-*). See `docs/reliability.md`.
- Added the logo pipeline (LOGO-*): download logos → image-to-SVG → AI polish → SVGO → variants.
- Initially pushed `main` and `develop` to `wielstudio/wiel-challenge-web`, before configuring the personal fork.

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
- Confirm mock admin credentials. Demo only; never use real credentials in the public repository.

## Next step

1. Complete REPO-05 conflict resolution and review the resulting changes before merging.
2. Review and integrate REPO-02.
3. Review and integrate DAT-01.
4. Synchronize local `develop` with the personal fork after the approved merges.
5. Continue with the next pending project task according to `PENDING.md`.

## History

- 2026-11-29 — Phase 0 setup.
- 2026-11-30 — REPO-01 merged into the personal fork's `develop` branch; REPO-05 conflict resolution started.
