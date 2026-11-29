# Decision Log

Add a row for every decision that changes the stack, the workflow, or the scope. Newest first.

| # | Date | Decision | Reason | Alternatives considered |
|---|---|---|---|---|
| 008 | 2026-11-29 | Product search + promo pop-up on site entry added to scope | Requested by the team | — |
| 007 | 2026-11-29 | `AGENTS.md` is the mandatory agent config; `CLAUDE.md` imports it; `PENDING.md` + `LASTCONTEXT.md` are updated before every commit | Context is never lost between sessions, agents, or people | Only a README |
| 006 | 2026-11-29 | Gitflow (`main` ← `release` ← `develop` ← `feature/*`), one commit per task | Team practice; keeps `main` always stable | Trunk-based |
| 005 | 2026-11-29 | Functional/numeric tests only (Vitest + pytest), no visual tests | Saves time and covers the risky logic | Playwright visual snapshots |
| 004 | 2026-11-29 | Deploy only at the end of the project | Team decision | Continuous deploy from `develop` |
| 003 | 2026-11-29 | Media stored in Cloudinary / Supabase Storage | Render's free disk is ephemeral | Render disk, DB blobs |
| 002 | 2026-11-29 | `llms.txt` + JSON-LD generated from the DB; MCP server as a nice-to-have | Agents and search engines can read prices and hours that are always up to date | Static file |
| 001 | 2026-11-29 | Next.js + Vercel / FastAPI + Render / Postgres on Neon | Free tiers, SEO, and the team's preferred Python backend | Cloudflare Workers (poor fit for FastAPI + Postgres), Railway (no free tier) |
