# Decision Log

Add a row for every decision that changes the stack, the workflow, or the scope. Newest first.

| # | Date | Decision | Reason | Alternatives considered |
|---|---|---|---|---|
| 013 | 2026-11-30 | Pin @neplex/vectorizer 0.1.0 in scraping tools for local LOGO-02 VTracer tracing; preserve unsimplified contours | Native Node support avoids requiring Python for this step; numeric shape checks caught loss from spline fitting. Raw artwork stays ignored and polish/SVGO remain separate | Python VTracer/CLI or Potrace; simplified spline output did not meet the small-fixture fidelity check |
| 012 | 2026-11-30 | Pin sharp 0.35.6 in a private scraping-tools package for local DAT-05 WebP/AVIF variants; keep generated assets ignored | Repeatable resizing/encoding with no upscaling, metadata stripping, and source fingerprints; publication rights are pending | Hand-convert images or add image tooling to the future application dependencies |
| 011 | 2026-11-29 | Use dependency-free Node.js HTTPS for the DAT-01 collector; retain Python for the backend | Python is not installed locally; Node HTTPS succeeds with certificate verification while Windows Schannel clients fail | Install Python or change TLS settings (neither needed for this task) |
| 010 | 2026-11-29 | Logo pipeline: download → image-to-SVG (`vtracer` / `potrace`) → AI polish → SVGO | We get a clean vector logo from the low-res images we have | Redraw from scratch |
| 009 | 2026-11-29 | Postgres-backed job queue + outbox + idempotency keys; `slowapi` rate limiting; Docker Compose | No duplicate or lost orders without paid services (no Redis/queue needed on the free tier) | Celery + Redis, RQ |
| 008 | 2026-11-29 | Product search + promo pop-up on site entry added to scope | Requested by the team | — |
| 007 | 2026-11-29 | `AGENTS.md` is the mandatory agent config; `CLAUDE.md` imports it; `PENDING.md` + `LASTCONTEXT.md` are updated before every commit | Context is never lost between sessions, agents, or people | Only a README |
| 006 | 2026-11-29 | Gitflow (`main` ← `release` ← `develop` ← `feature/*`), one commit per task | Team practice; keeps `main` always stable | Trunk-based |
| 005 | 2026-11-29 | Functional/numeric tests only (Vitest + pytest), no visual tests | Saves time and covers the risky logic | Playwright visual snapshots |
| 004 | 2026-11-29 | Deploy only at the end of the project | Team decision | Continuous deploy from `develop` |
| 003 | 2026-11-29 | Media stored in Cloudinary / Supabase Storage | Render's free disk is ephemeral | Render disk, DB blobs |
| 002 | 2026-11-29 | `llms.txt` + JSON-LD generated from the DB; MCP server as a nice-to-have | Agents and search engines can read prices and hours that are always up to date | Static file |
| 001 | 2026-11-29 | Next.js + Vercel / FastAPI + Render / Postgres on Neon | Free tiers, SEO, and the team's preferred Python backend | Cloudflare Workers (poor fit for FastAPI + Postgres), Railway (no free tier) |
