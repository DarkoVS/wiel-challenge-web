# LASTCONTEXT — Last Session Summary

> Read with [`AGENTS.md`](./AGENTS.md) and [`PENDING.md`](./PENDING.md) at the start of every session.
> **Overwrite this file before every task commit** with the latest state. Older entries can be kept short in the History section.

## Current state

- **Date:** 2026-11-29
- **Branch:** `feature/DAT-01-scrape-fudo-menu` (existing local branch from `develop`)
- **Phase:** 1 — Research & Data; Phase 0 missing inputs/CI requirements remain pending (see [`PENDING.md`](./PENDING.md))

## What was done in the last session

### DAT-01 resumed — 2026-11-29

- Node.js HTTPS returned HTTP 200 for the Fudo menu with certificate verification enabled. Git's Schannel transport still failed with `SEC_E_NO_CREDENTIALS`; no TLS/security configuration was changed.
- Read the public application's scripts to identify its normal read-only account, category, and product endpoints. Public restaurant slug headers are used without authentication. The menu's robots.txt has no disallow restrictions.
- Added `scraping/fudo-menu.mjs`, a dependency-free Node.js collector, and `scraping/fudo-menu.test.mjs`. Python is not installed, so Node is a documented collection-only tooling exception; the Python backend plan is unchanged.
- Saved `scraping/output/fudo-menu.json` and 30 original images: 5 public categories, 30 standalone items, and 4 burger options. Original source fields and provenance are retained, with additional integer-centavo price fields for later calculations.
- Preserved 13 missing descriptions and four option records whose category 47 is absent from the public category list. No missing content or translations were invented. Options retain their group-specific incremental prices.
- Initial image collection stopped on `application/octet-stream`; added content-signature validation for Fudo's generic binary image responses, then reran successfully.
- Verification: all 6 short offline tests passed, both Node syntax checks passed, and `git diff --check` passed. No lint/type-check toolchain or CI is configured yet. No browser rendering, database import, image optimization, push, or merge was performed.
- The user authorized one local DAT-01 commit; the PR remains pending. Earlier setup documentation updates are preserved in separate task worktrees; they are not included in this DAT-01 diff.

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

- **Public repo on the personal GitHub account** (REPO-01): does the user create it, or does the agent create it with `gh repo create`? Then push `main` + `develop` there.
- Google Maps / Business profile link of the bar (for the real rating and the map).
- Figma file link.
- Bar WhatsApp number for checkout.
- Confirm the mock admin credentials (`admin@holandeserrante.demo` / `admin123`).

## Next step

1. Review the local DAT-01 collector and dataset on `feature/DAT-01-scrape-fudo-menu`. Collection and local verification are complete. The user authorized one local task commit; the PR remains pending. Do not push or merge without new authorization. Do not automatically begin another data task.

## History

- 2026-11-29 — Phase 0 setup (this entry).
