# PENDING — Tasks and Phases

> Read with [`AGENTS.md`](./AGENTS.md) and [`LASTCONTEXT.md`](./LASTCONTEXT.md) at the start of every session.
> **Update this file before every task commit.** Requirement IDs refer to [`README.md` §4](./README.md#4-requirements).

**Legend:** 🔴 blocking / urgent · 🟡 next · 🟢 later · ⚪ backlog · ✅ done
**Status:** ✅ Done · 🔄 In progress · ⏳ Pending · ⛔ Blocked

_Last updated: 2026-12-01_

---

## Phases overview

| # | Phase | Priority | Status | Depends on |
|---|---|---|---|---|
| 0 | Project setup & agent config | ✅ | 🔄 In progress | — |
| 1 | Research & Data (scraping) | 🔴 | 🔄 In progress | 0 |
| 2 | Design (Figma) | 🔴 | ⏳ Pending | 1 |
| 3 | Foundations (frontend + backend skeleton, DB, tests, CI) | 🔴 | 🔄 In progress | 1 |
| 4 | Landing (home) | 🔴 | ⏳ Pending | 2, 3 |
| 5 | Menu, Search & Cart | 🔴 | ⏳ Pending | 3, 4 |
| 6 | Admin, Content Editor & Social | 🔴 | ⏳ Pending | 3, 4 |
| 7 | SEO & Agent Readability | 🔴 | ⏳ Pending | 5, 6 |
| 8 | Polish (motion, a11y, performance) | 🟡 | ⏳ Pending | 4–7 |
| 9 | Release, Deploy & QA | 🔴 | ⏳ Pending | 8 |
| 10 | MCP server (nice-to-have) | 🟢 | ⏳ Pending | 9 |

Phase 3 may proceed in parallel with unresolved Phase 1 tasks. Existing task-level blockers, asset rights, and publication restrictions remain in force; any Phase 3 task requiring blocked data or assets must wait for them.

---

## Phase 0 — Project setup & agent config

| # | Task | Priority | Status |
|---|---|---|---|
| 0.1 | Clone repo and connect remote | ✅ | ✅ Done |
| 0.2 | README with stack, requirements, and phases | ✅ | ✅ Done |
| 0.3 | `AGENTS.md`, `CLAUDE.md`, `PENDING.md`, `LASTCONTEXT.md`, `docs/` | ✅ | ✅ Done — `AGENTS.md` includes the permanent English-language learning-first workflow and clarifies Codex's responsibility for technical foundations versus user-led application development. |
| 0.4 | Initial commit on `main`, create `develop` from `main` (local) | ✅ | ✅ Done |
| 0.5 | Protect `main` and `develop` on GitHub (require a PR, require CI to pass) | 🟡 | 🔄 Partially complete — user reports PRs required and bypass disallowed on both branches of personal fork; required approvals disabled. Required CI checks pending Phase 3 task 3.5. |
| 0.6 | Set `develop` as the default branch for PRs | 🟢 | ✅ Done — user confirmed `develop` is the default branch on personal fork |
| 0.7 | Get missing inputs: Google Maps profile link, Figma file link, bar WhatsApp number | 🔴 | ⏳ Pending |
| 0.8 | Create a **public repo on the personal GitHub account** and push `main` + `develop` (REPO-01) | ✅ | ✅ Done — public fork `DarkoVS/wiel-challenge-web`; both branches present and tracked locally |

## Phase 1 — Research & Data

| # | Task | Req. IDs | Priority | Status |
|---|---|---|---|---|
| 1.1 | Scrape Fudo menu (names, categories, descriptions, prices, images) | DAT-01 | 🔴 | ✅ Done — 5 categories, 30 standalone items, 4 options, 30 images. Six tests passed. PR merged into develop. |
| 1.2 | Collect logo + extra images from Instagram | DAT-02 | 🔴 | 🔄 Metadata/tooling PR #5 manually merged into develop; 4 photos + 150x150 logo verified locally. Full completion still blocked by missing exact post URLs and unconfirmed publication/adaptation rights. Images remain local and ignored. |
| 1.3 | Get real Google rating, review count, and reviews | DAT-03 | 🔴 | 🔄 Aggregate observation PR #7 manually merged: user observed 4.5/5 and 3,165 reviews on 2026-11-30. Maps URL/provenance stored in `scraping/output/google-business.json` and seed data; no independent agent verification claimed. Individual reviews and reuse permissions pending; full DAT-03 remains partial. |
| 1.4 | Save as JSON (`scraping/output/`) for the DB seed | DAT-04 | 🔴 | 🔄 Seed preparation PR #6 manually merged: 5 categories, 34 product/option records, exact integer-centavo prices. DAT-03 adds dated user-observed Google aggregates; missing translations/review text remain explicit and images disabled. Actual database import/API-06 awaits Phase 3. See `scraping/SEED-DATA.md`. |
| 1.5 | Optimize images (WebP/AVIF) | DAT-05 | 🟡 | 🔄 Tooling PR #8 manually merged: 34 photos, 144 verified local WebP/AVIF variants, 4 passing functional tests; 36 originals unchanged. Outputs ignored and publication disabled pending rights. Eleven non-smaller candidates flagged; see `scraping/IMAGE-OPTIMIZATION.md`. |
| 1.6 | Extract brand palette | DES-01 | 🔴 | 🔄 Extraction/proposal PR #9 manually merged: 2 logos, 4 Instagram photos, and configured Fudo theme CSS; source metadata and 4 passing numeric tests recorded. Four proposed text pairs pass 4.5:1. Design/brand approval and Phase 2 token export remain pending. No image bytes published. See `design/brand/README.md`. |
| 1.7 | Download logo images (Instagram, Fudo) at max resolution → `design/logo/source/` | LOGO-01 | 🔴 | 🔄 Source-audit PR #10 manually merged: Fudo WebP 450x441 matches advertised response; Instagram JPEG 150x150 matches DAT-02 fingerprint. Larger Instagram source unavailable to plain HTTPS client (302 unsupportedbrowser). Maximum resolution, exact Instagram logo URL, and publication/adaptation rights remain unconfirmed. See `design/logo/source/README.md`. |
| 1.8 | Vectorize with image-to-SVG (`vtracer` / `potrace`) → `design/logo/traced/` | LOGO-02 | 🔴 | 🔄 Provisional local VTracer pipeline prepared: cleaned 2x working mask, raw 900x882 SVG with 4 paths, numeric mask overlap 1.0; 5 functional tests pass. Originals/trials preserved; artwork ignored and unapproved. Source-resolution, rights, and visual/design review remain pending. See `design/logo/TRACE.md`. |
| 1.9 | AI polishes the traced SVG (clean paths, palette, viewBox, type) + SVGO → `design/logo/final/` | LOGO-03, LOGO-04 | 🔴 | 🔄 Partial: pinned SVGO pipeline creates an ignored provisional trace (8,662 bytes, 2 paths; 1.0 silhouette overlap at 16px/512px). User review found its visual quality unacceptable; keep it provisional and local. Manual cleanup and final review remain; palette, source resolution, and usage rights are unresolved. See `design/logo/POLISH.md`. |
| 1.10 | Logo variants: full, icon, mono, light/dark, header, favicon source → `frontend/public/brand/` | LOGO-05…07, GEN-10 | 🔴 | ⛔ Blocked: do not derive variants or public logos from the provisional SVG; wait for an acceptable, approved source and confirmed usage rights. |

## Phase 2 — Design

| # | Task | Req. IDs | Priority | Status |
|---|---|---|---|---|
| 2.1 | Benchmark real bar / restaurant sites (no AI slop) | DES-04 | 🔴 | ✅ Done: reviewed three official Buenos Aires bar/restaurant sites and recorded practical content-structure patterns and WIEL recommendations. Visual/mobile behavior and asset rights were not inferred. See `design/site-benchmark.md`. |
| 2.2 | Write the Figma design brief / prompt | DES-03 | 🔴 | ✅ Done: ready-to-paste prompt covers customer/admin screens, responsive states, benchmark findings, and unresolved brand/content permissions. No Figma file was created. See `design/figma-brief.md`. |
| 2.3 | Figma design: mobile, laptop, desktop | DES-02, DES-05 | 🔴 | ⏳ Pending |
| 2.4 | Export design tokens | DES-06 | 🟡 | ⏳ Pending |

## Phase 3 — Foundations

| # | Task | Req. IDs | Priority | Status |
|---|---|---|---|---|
| 3.1 | Next.js app skeleton + Tailwind + i18n (EN/ES) | GEN-01, GEN-02 | 🔴 | ✅ Done — App Router, Tailwind, Spanish-default next-intl routing, localized homepage metadata and copy, accessible header language switcher. Lint/build pass; EN/ES keys match; `/es` and `/en` return localized pages. |
| 3.2 | FastAPI skeleton + SQLAlchemy + Alembic + Postgres (local Docker) | API-01, API-02 | 🔴 | 🔄 Verified and approved for commit/push/PR on `feature/API-01-API-02-backend-foundation`: API-01/API-02 implementation and focused local checks passed; all 14 application tables empty, migration at head, schema matches models, PostgreSQL healthy, and fresh-process HTTP checks passed. User confirmed DBeaver connection, table inspection, and relationship diagrams. No seed data; commit/push/PR authorized by user, publication in progress; merge pending separate approval. |
| 3.3 | Seed script from scraped data | API-06 | 🔴 | ⏳ Pending - start only after task 3.2 is finalized and merged. |
| 3.4 | Test setup: Vitest (frontend), pytest (backend) | TEST-01, TEST-02 | 🔴 | ⏳ Pending |
| 3.5 | CI on GitHub Actions: parallel jobs (lint, type check, tests, build), Postgres service, cache, `workflow_dispatch`, sharding ready | DEP-05, TEST-08, TEST-14 | 🔴 | ⏳ Pending |
| 3.6 | `.env.example` (frontend + backend), `.gitignore` | DEP-04 | 🔴 | ⏳ Pending |
| 3.7 | SVG icon set (logos come from 1.7–1.10) | GEN-09 | 🟡 | ⏳ Pending |
| 3.8 | Dockerfiles (backend multi-stage, frontend) + `docker-compose.yml` (postgres, api, worker, frontend) + `.dockerignore` | DOCK-01…05 | 🔴 | ⏳ Pending |
| 3.9 | Structured logging + request ID + problem+json errors + `/health` `/ready` (with tests) | ERR-01, ERR-02, ERR-08, TEST-18 | 🔴 | ⏳ Pending |
| 3.10 | API rate limiting with `slowapi` + login lockout (with tests) | RATE-01…04, TEST-16 | 🔴 | ⏳ Pending |
| 3.11 | Postgres job queue worker: SKIP LOCKED, retries/backoff, dead-letter, graceful shutdown (with tests) | WRK-01, WRK-03…06, TEST-17 | 🔴 | ⏳ Pending |
| 3.12 | Frontend error layer: API client mapping `code` → EN/ES messages, toasts, error boundaries, `error.tsx` / `not-found.tsx` | ERR-03…06 | 🔴 | ⏳ Pending |

## Phase 4 — Landing

| # | Task | Req. IDs | Priority | Status |
|---|---|---|---|---|
| 4.1 | Promo banner + header + nav + language switcher + Order button | HDR-01…05 | 🔴 | ⏳ Pending |
| 4.2 | Hero image carousel | HOME-02 | 🔴 | ⏳ Pending |
| 4.3 | Featured products carousel | HOME-03 | 🔴 | ⏳ Pending |
| 4.4 | Reviews carousel with real Google rating | HOME-04 | 🔴 | ⏳ Pending |
| 4.5 | Live opening hours + Open/Closed (with tests) | HOME-05, TEST-05 | 🔴 | ⏳ Pending |
| 4.6 | Contact + map | HOME-06 | 🔴 | ⏳ Pending |
| 4.7 | Footer | FTR-01, FTR-02 | 🔴 | ⏳ Pending |
| 4.8 | WhatsApp button, mock chatbot, Go to top | FLT-01…04 | 🔴 | ⏳ Pending |
| 4.9 | Favicon | GEN-11 | 🟡 | ⏳ Pending |
| 4.10 | Promo pop-up on site entry: show-once rules, a11y, lazy loaded (with tests) | PROMO-01…04, PROMO-06, TEST-11 | 🔴 | ⏳ Pending |

## Phase 5 — Menu & Cart

| # | Task | Req. IDs | Priority | Status |
|---|---|---|---|---|
| 5.1 | `/menu` page by category from the API | MENU-01, MENU-02, MENU-05 | 🔴 | ⏳ Pending |
| 5.2 | Cart store + persistence (with tests) | CART-01, CART-02, TEST-03 | 🔴 | ⏳ Pending |
| 5.3 | Promo engine (with tests) | CART-03, CART-05, TEST-03 | 🔴 | ⏳ Pending |
| 5.4 | Delivery / pickup | CART-04 | 🔴 | ⏳ Pending |
| 5.5 | WhatsApp order message (with tests) | CART-06, TEST-04 | 🔴 | ⏳ Pending |
| 5.6 | Empty cart with confirmation | CART-07 | 🔴 | ⏳ Pending |
| 5.7 | PDF menu EN/ES + QR + menu landing | MENU-03, MENU-04, MENU-06 | 🔴 | ⏳ Pending |
| 5.8 | Product search: as you type, ignores accents/case, combined with filters, header icon (with tests) | SRCH-01…05, HDR-06, TEST-10 | 🔴 | ⏳ Pending |
| 5.9 | Search endpoint `GET /api/products?q=` (with tests) | SRCH-06, TEST-10 | 🟡 | ⏳ Pending |
| 5.10 | `POST /api/orders` with Idempotency-Key, server-side total, outbox job in the same transaction (with tests) | CART-08, CART-10, IDEM-01…05, IDEM-07, TEST-15, TEST-19 | 🔴 | ⏳ Pending |
| 5.11 | Client checkout: disable button while sending, offline queue with retry, error messages | CART-09, IDEM-06, ERR-04, ERR-05 | 🔴 | ⏳ Pending |
| 5.12 | Worker jobs: order post-processing, media resize, `llms.txt`/PDF regeneration, cleanup | WRK-02 | 🟡 | ⏳ Pending |

## Phase 6 — Admin, Content Editor & Social

| # | Task | Req. IDs | Priority | Status |
|---|---|---|---|---|
| 6.1 | Auth: login with prefilled mock credentials, sessions (with tests) | ADM-02, ADM-03, API-04, TEST-06 | 🔴 | ⏳ Pending |
| 6.2 | Products / promos / hours / users CRUD (with tests) | ADM-04…07, TEST-07 | 🔴 | ⏳ Pending |
| 6.3 | Split-screen editor with live preview | ADM-08…10 | 🔴 | ⏳ Pending |
| 6.4 | Drag & drop reordering | ADM-11 | 🔴 | ⏳ Pending |
| 6.5 | Texts EN/ES, images, logo uploads, media library | ADM-12…14, ADM-18, API-09 | 🔴 | ⏳ Pending |
| 6.6 | Draft / publish, show/hide, undo | ADM-15…17, API-10 | 🟡 | ⏳ Pending |
| 6.7 | Social media post editor | SOC-01…07 | 🔴 | ⏳ Pending |
| 6.8 | Promo pop-up management in admin (content, dates, toggle, preview) | PROMO-05 | 🟡 | ⏳ Pending |

## Phase 7 — SEO & Agent Readability

| # | Task | Req. IDs | Priority | Status |
|---|---|---|---|---|
| 7.1 | Metadata, hreflang, OG, sitemap, robots | SEO-01…03 | 🔴 | ⏳ Pending |
| 7.2 | JSON-LD structured data | SEO-04 | 🔴 | ⏳ Pending |
| 7.3 | `/llms.txt` + `/llms-full.txt` generated from the DB (with tests) | SEO-05…07, TEST-09 | 🔴 | ⏳ Pending |

## Phase 8 — Polish

| # | Task | Req. IDs | Priority | Status |
|---|---|---|---|---|
| 8.1 | Transitions, animations, blur reveal on scroll | GEN-05…07 | 🟡 | ⏳ Pending |
| 8.2 | Custom scrollbar | GEN-08 | 🟢 | ⏳ Pending |
| 8.3 | Lazy loading + performance (Lighthouse ≥ 90) | GEN-04, GEN-13 | 🔴 | ⏳ Pending |
| 8.4 | Accessibility pass | GEN-12 | 🟡 | ⏳ Pending |
| 8.5 | Responsive check: mobile, laptop, desktop | GEN-03 | 🔴 | ⏳ Pending |

## Phase 9 — Release, Deploy & QA (only when everything is finished)

| # | Task | Req. IDs | Priority | Status |
|---|---|---|---|---|
| 9.1 | `release/1.0.0` from `develop`, full test run | — | 🔴 | ⏳ Pending |
| 9.2 | DB on Neon + migrations + seed | DEP-03 | 🔴 | ⏳ Pending |
| 9.3 | Backend on Render + `/health` + keep-alive | DEP-02, API-07 | 🔴 | ⏳ Pending |
| 9.4 | Frontend on Vercel (production from `main`) | DEP-01 | 🔴 | ⏳ Pending |
| 9.5 | Cross-device QA + merge release to `main` and `develop` | — | 🔴 | ⏳ Pending |

## Phase 10 — MCP (nice-to-have)

| # | Task | Req. IDs | Priority | Status |
|---|---|---|---|---|
| 10.1 | MCP server with read-only tools | MCP-01, MCP-02 | 🟢 | ⏳ Pending |
| 10.2 | `build_order` tool | MCP-03 | 🟢 | ⏳ Pending |
| 10.3 | Admin tools behind a token, docs, rate limiting | MCP-04…06 | ⚪ | ⏳ Pending |
