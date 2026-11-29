# Architecture

## Overview

```
 Browser (EN/ES)
   │
   ▼
 Next.js on Vercel  ──────────────►  FastAPI on Render  ──►  PostgreSQL on Neon
 - SSR/SSG pages (/, /menu, /admin)   - REST API (/api/*)      - products, categories, promos
 - Cart (client, localStorage)        - Auth + sessions        - users, sessions
 - /llms.txt, sitemap, JSON-LD        - Media upload ──────►   - site_content, media, posts
 - PDF menu + QR                      - /mcp (nice-to-have)    - reviews, opening_hours
   │                                        │
   └── WhatsApp deep link (checkout)        └──► Object storage (Cloudinary / Supabase Storage)
```

## Frontend modules (`frontend/`)

| Module | Responsibility | Requirement IDs |
|---|---|---|
| `app/[locale]/page.tsx` | Landing: promo banner, promo pop-up, hero, featured, reviews, hours, contact + map | HOME-*, HDR-*, PROMO-* |
| `app/[locale]/menu/` | Menu by category, product search, PDF download, QR | MENU-*, SRCH-* |
| `app/[locale]/admin/` | Login, CRUD, live-preview content editor, social editor | ADM-*, SOC-* |
| `lib/cart/` | **Pure functions**: add/remove, totals, promo engine, WhatsApp message | CART-* |
| `lib/hours/` | **Pure functions**: open/closed now, current day (bar timezone) | HOME-05 |
| `lib/search/` | **Pure functions**: normalize text (accents, case), match products | SRCH-* |
| `app/llms.txt/route.ts` | Generates `llms.txt` from the API | SEO-05…07 |

## Backend modules (`backend/app/`)

| Module | Responsibility |
|---|---|
| `api/auth.py` | Login / logout / me, hashed passwords, session table |
| `api/products.py` | Products, categories, search (`?q=`), featured |
| `api/promotions.py` | Promo rules (also used by the promo banner and pop-up) |
| `api/content.py` | Site texts, section order, visibility, draft/published |
| `api/media.py` | Upload images and logos to object storage (SVG sanitized) |
| `api/posts.py` | Social media post drafts |
| `api/orders.py` | Create orders with an `Idempotency-Key`; server-side total; outbox job |
| `core/` | Config, structured logging, problem+json errors, rate limiting, idempotency |
| `worker/` | Postgres job queue worker (`SKIP LOCKED`), retries, dead-letter. See [`reliability.md`](./reliability.md) |
| `mcp/` | MCP server (nice-to-have) |

## Key rule

Business logic (cart totals, promos, opening hours, search, WhatsApp message, llms.txt content) lives in **pure, testable functions**, kept separate from UI components and route handlers.
