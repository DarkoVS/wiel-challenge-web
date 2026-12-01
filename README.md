# Wiel Challenge — Holandés Errante Bar (E-commerce Web)

A production-style e-commerce website for **Holandés Errante Bar**. The home page is the landing page, there is a `/menu` page with a shopping cart that checks out through WhatsApp, a bilingual (EN/ES) downloadable PDF menu, and a mock admin panel at `/admin` with a social media post generator.

This document is the project specification: stack, execution order, requirements, and delivery phases.

---

## 1. Tech Stack

| Layer | Technology | Hosting (free tier) | Notes |
|---|---|---|---|
| Frontend | **Next.js** (App Router, TypeScript) | **Vercel** | SSR/SSG for faster first load and better SEO |
| Styling | Tailwind CSS + CSS variables (design tokens) | — | Brand palette taken from the logo, posts, and website |
| Animations | Framer Motion + CSS transitions | — | Subtle hover transitions, blur-in reveal on scroll |
| i18n | `next-intl` (EN / ES) | — | Locale-aware routes, PDF menu follows the site language |
| PDF | `@react-pdf/renderer` (or server-side generation in FastAPI) | — | Downloadable menu in EN / ES |
| QR | `qrcode` | — | QR code that links to the menu / PDF |
| Map | Leaflet + OpenStreetMap (or a Google Maps embed) | — | Contact section at the bottom |
| Admin drag & drop | `@dnd-kit` | — | Reorder sections, carousel slides, products, and categories |
| Admin live preview | `<iframe>` of the site in draft mode + `postMessage` | — | Side panel that shows content changes live, before publishing |
| Agent readability | `/llms.txt`, `/llms-full.txt`, JSON-LD (schema.org) | — | Lets AI agents and search engines read prices, hours, and what the site is about |
| Rate limiting | `slowapi` (FastAPI) — in-memory store; optional **Upstash Redis** (free) if there is more than one instance | — | Per-IP and per-route limits, `429` + `Retry-After` |
| Background worker | Postgres-backed job queue (`SELECT … FOR UPDATE SKIP LOCKED`) + outbox pattern | Same Render service (free) | No extra paid services; jobs survive restarts |
| Idempotency | `Idempotency-Key` header + unique constraint in Postgres | — | No duplicate orders on retries / double clicks |
| Containers | **Docker** + Docker Compose | — | `postgres`, `api`, `worker`, `frontend`; Render deploys the API from its Dockerfile |
| Logging / errors | Structured JSON logs (`structlog`), request IDs, RFC 7807 error format | — | Clear errors in the console and in the UI |
| MCP server (nice-to-have) | Official MCP Python SDK (`FastMCP`), mounted on the FastAPI app | Render (same service) | Lets AI assistants query the menu and hours, or build orders, via MCP |
| Backend | **Python + FastAPI** | **Render** (recommended) | REST API for products, users, sessions, and posts |
| ORM / Migrations | SQLAlchemy 2 + Alembic | — | |
| Database | **PostgreSQL** | **Neon** (recommended) | Serverless Postgres with a free tier |
| Design | **Figma** | — | The design is made in Figma first, then implemented |
| Scraping | Python (Playwright / httpx + BeautifulSoup), run by an agent | — | Menu, images, prices, descriptions, logo, reviews |

### 1.1 Backend hosting decision

| Option | Runs FastAPI natively | Free tier | Trade-offs | Verdict |
|---|---|---|---|---|
| **Render + Neon** | ✅ Yes (Docker or native Python) | Web service + Neon Postgres | Free instance sleeps after ~15 min idle, so the first request after idle is slow | ✅ **Recommended**: simplest setup, FastAPI runs without changes |
| Koyeb + Neon | ✅ Yes | 1 free web service | Scales to zero, smaller community | Good alternative |
| Railway | ✅ Yes | Trial credits only | Not free over time | ❌ |
| Cloudflare Workers (Python) | ⚠️ Partial (Pyodide runtime) | Generous | Limited native packages, no standard Postgres drivers; needs Hyperdrive or HTTP drivers | ❌ Not a fit for FastAPI + SQLAlchemy |
| Supabase (DB only) | — | Postgres + storage | Good DB, but the API still needs a host | Optional instead of Neon; useful for image storage |

> To avoid cold starts on Render during demos, add a keep-alive ping (for example a cron-job.org request to `/health`) or warm the API from the frontend.

---

## 2. Execution Order (Steps)

| # | Step | Owner | Depends on | Output |
|---|---|---|---|---|
| 0 | Create a **public repo on your personal GitHub**, set up Gitflow (`main` → `develop`), and the agent config (`AGENTS.md`, `PENDING.md`, `LASTCONTEXT.md`, `docs/`) | Dev + AI agent | — | Repo ready (REPO-*, AI-*) |
| 1 | Data scraping (menu, prices, descriptions, images, logo, Google rating, reviews) | AI agent | Reference links (§6) | `data/products.json`, `data/reviews.json`, `/public/images/*`, logo assets |
| 2 | Brand research and benchmark of non-generic reference sites | AI agent + dev | 1 | Palette, typography, list of reference sites |
| 3 | Write the Figma design prompt / brief (avoid "AI slop" styles) | AI agent | 2 | Design brief |
| 4 | Figma design (mobile, laptop, desktop) | Designer / AI agent with Figma | 3 | Figma file with components and tokens |
| 5 | Monorepo skeleton (`/frontend`, `/backend`), linting, tests, CI (GitHub Actions) | Dev | 0 | Project skeleton |
| 6 | Backend: FastAPI, Postgres schema, seed from scraped data | Dev | 1, 5 | Running API + DB |
| 7 | Frontend: layout, design system, landing sections | Dev | 4, 5 | Home page |
| 8 | Menu page, cart, WhatsApp checkout, PDF menu, QR | Dev | 6, 7 | `/menu` |
| 9 | Admin panel: content editor with drag & drop, live preview, media uploads, social media post generator | Dev | 6, 7 | `/admin` |
| 10 | i18n, SEO, `llms.txt`, structured data, performance, accessibility pass | Dev | 7–9 | Lighthouse report, `/llms.txt` |
| 10b | (Nice-to-have) MCP server for AI agents | Dev | 6 | `/mcp` endpoint |
| 11 | Deploy: frontend to Vercel, API to Render, DB to Neon | Dev | 6–10 | Public URLs |
| 12 | QA across devices and final review | Dev + reviewer | 11 | Release |

---

## 3. Project Structure (proposed)

```
wiel-challenge-web/
├── frontend/          # Next.js app (Vercel)
│   ├── app/[locale]/  # /, /menu, /admin
│   ├── components/
│   ├── messages/      # en.json, es.json
│   └── public/        # favicon, svg logos/icons, images
├── backend/           # FastAPI app (Render)
│   ├── app/
│   │   ├── api/       # routers: products, auth, sessions, posts, orders, content, media
│   │   ├── core/      # config, logging, errors, rate limit, idempotency
│   │   ├── worker/    # background job worker (orders, notifications)
│   │   ├── mcp/       # MCP server (nice-to-have)
│   │   ├── models/    # SQLAlchemy models
│   │   └── schemas/   # Pydantic schemas
│   ├── alembic/
│   └── seed/          # loads scraped data into the DB
├── docker-compose.yml # postgres + api + worker + frontend (local dev)
├── scraping/          # scraping scripts + raw output
├── design/            # Figma links, brief, exported tokens
└── README.md
```

---

## 4. Requirements

Priority: 🔴 must-have (blocking) · 🟡 should-have · 🟢 nice-to-have

### 4.1 General and Non-Functional

| ID | Requirement | Priority |
|---|---|---|
| GEN-01 | Built with Next.js to improve first load and SEO (SSR/SSG). Full SEO requirements are in §4.13. | 🔴 |
| GEN-02 | Bilingual site: **English / Spanish**, with a language switcher in the header. All UI text, the menu, and the PDF follow the selected language. | 🔴 |
| GEN-03 | Responsive versions: **mobile**, **laptop**, and **desktop**. | 🔴 |
| GEN-04 | Lazy loading for images, carousels, the map, and below-the-fold sections. | 🔴 |
| GEN-05 | Every element with a hover state has a subtle transition. | 🔴 |
| GEN-06 | Animations throughout the site, kept subtle and purposeful. | 🟡 |
| GEN-07 | Elements reveal on scroll with a blur-to-sharp fade-in effect. | 🟡 |
| GEN-08 | Custom scrollbar styled with the brand palette. | 🟢 |
| GEN-09 | All icons are **monochrome SVG**. | 🔴 |
| GEN-10 | All logos are **SVG**, themed to the brand. | 🔴 |
| GEN-11 | Custom favicon based on the brand logo. | 🟡 |
| GEN-12 | Accessibility: semantic HTML, alt text, keyboard navigation, `prefers-reduced-motion` support. | 🟡 |
| GEN-13 | Target Lighthouse scores of ≥ 90 for Performance, SEO, and Accessibility. | 🟡 |

### 4.2 Design and Branding

| ID | Requirement | Priority |
|---|---|---|
| DES-01 | Define a color palette from the brand logo, Instagram posts, and the existing website. | 🔴 |
| DES-02 | Design in **Figma** (create an account; the AI agent works in Figma and applies the design there). | 🔴 |
| DES-03 | Alternative to DES-02: the AI writes a Figma design prompt based on real reference sites it researches. | 🟡 |
| DES-04 | **No generic "AI slop" styles** (no default purple gradients, generic glassmorphism, or template layouts). Benchmark real bar and restaurant sites first, and ask the AI for concrete examples. | 🔴 |
| DES-05 | Design covers mobile, laptop, and desktop breakpoints. | 🔴 |
| DES-06 | Design tokens (colors, typography, spacing, radii) are exported and reused in the code. | 🟡 |

### 4.3 Data Acquisition (Scraping)

| ID | Requirement | Priority |
|---|---|---|
| DAT-01 | An agent scrapes the menu from Fudo: product names, categories, descriptions, prices, and images. | 🔴 |
| DAT-02 | Scrape or collect the brand logo and extra images from Instagram. | 🔴 |
| DAT-03 | Get the **real Google rating** (stars + total number of reviews) and a selection of reviews for the reviews carousel. | 🔴 |
| DAT-04 | Store the scraped data as JSON and use it to seed the database. | 🔴 |
| DAT-05 | Optimize images (WebP/AVIF, multiple sizes). | 🟡 |

#### Logo pipeline (image → SVG → AI-polished logo)

| ID | Requirement | Priority |
|---|---|---|
| LOGO-01 | **Download the logo images** at the highest resolution available (Instagram profile picture and posts, Fudo menu header) into `design/logo/source/`, recording where each one came from. | 🔴 |
| LOGO-02 | **Vectorize with an image-to-SVG tool** (e.g. `vtracer` for color, `potrace` for monochrome) into `design/logo/traced/`. Upscale and clean the source image first if it is low resolution. | 🔴 |
| LOGO-03 | **Give the traced SVG to the AI to polish it**: remove noise and stray nodes, simplify paths, fix curves and symmetry, set a clean `viewBox`, use the exact brand palette (DES-01), replace traced text with real outlined type when possible. Output goes to `design/logo/final/`. | 🔴 |
| LOGO-04 | Optimize the final SVG with **SVGO**; check that it renders correctly and stays sharp at 16 px and at 512 px. | 🔴 |
| LOGO-05 | Variants for the site: full logo, icon/mark, **monochrome**, light and dark backgrounds, horizontal header version, and the source for the favicon (GEN-11) and social posts (SOC). | 🔴 |
| LOGO-06 | Final logos are copied to `frontend/public/brand/` and to the admin media library as the default logos (ADM-14). | 🟡 |
| LOGO-07 | Keep the traced and the polished versions side by side in `design/logo/` so the team can compare them in review. | 🟢 |

### 4.4 Layout: Header, Nav, Promo Banner

| ID | Requirement | Priority |
|---|---|---|
| HDR-01 | **Thin horizontal promo banner** at the top of the header. | 🔴 |
| HDR-02 | Header with logo, navigation (including **Menu**), and the language switcher (EN/ES). | 🔴 |
| HDR-03 | Logo with a subtle hover effect and transition. | 🟡 |
| HDR-04 | **Highlighted "Order" button** in the top right of the header. | 🔴 |
| HDR-05 | Mobile hamburger menu with an animated open/close. | 🔴 |
| HDR-06 | Search icon in the header that opens the product search (SRCH-01). | 🟡 |

#### Promo pop-up

| ID | Requirement | Priority |
|---|---|---|
| PROMO-01 | **Promo pop-up (modal) on site entry**, showing the active promotion (image, title, text, CTA to `/menu` or WhatsApp). | 🔴 |
| PROMO-02 | Shown once per visitor: after it is closed, it doesn't appear again until the promo changes or expires (stored in localStorage). | 🔴 |
| PROMO-03 | Shows a short delay after load and doesn't block the first render or hurt Core Web Vitals (lazy loaded). | 🔴 |
| PROMO-04 | Can be closed with the X button, the Esc key, or a click outside. Focus is trapped while open (a11y). | 🔴 |
| PROMO-05 | Content (EN/ES), image, active dates, and on/off toggle are managed from `/admin`, with a live preview. | 🟡 |
| PROMO-06 | Not shown on `/admin`, and not shown when there is no active promo. | 🔴 |

### 4.5 Home (Landing)

| ID | Requirement | Priority |
|---|---|---|
| HOME-01 | The home page is the landing page of the site. | 🔴 |
| HOME-02 | Hero / header **image carousel**. | 🔴 |
| HOME-03 | **Featured products carousel**. | 🔴 |
| HOME-04 | **User reviews carousel** using real Google reviews, showing the real average rating and review count. | 🔴 |
| HOME-05 | **Opening hours section** with all days of the week. The current day is highlighted live, with an **Open / Closed** label based on the current time (bar timezone). | 🔴 |
| HOME-06 | **Contact section with a map** at the bottom of the page. | 🔴 |

### 4.6 Floating Widgets

| ID | Requirement | Priority |
|---|---|---|
| FLT-01 | **WhatsApp button** (floating) that opens a chat with the bar's number. | 🔴 |
| FLT-02 | **Mock chatbot** button that opens a chat panel with predefined answer buttons: **Location, Menu, Opening hours, How to order**, etc. | 🔴 |
| FLT-03 | Chatbot answers follow the site language. | 🔴 |
| FLT-04 | **Go to top** button that appears after scrolling. | 🔴 |

### 4.7 Menu Page (`/menu`) and Products

| ID | Requirement | Priority |
|---|---|---|
| MENU-01 | `/menu` page lists all products by category, loaded from the backend. | 🔴 |
| MENU-02 | Each product shows image, name, description, price, and an **Add to cart** button. | 🔴 |
| MENU-03 | **Download PDF menu** button. The PDF is generated in the current site language (EN/ES). | 🔴 |
| MENU-04 | **QR code** on the menu page that can be scanned to open the menu / PDF. | 🔴 |
| MENU-05 | Category filter / quick navigation. | 🟡 |
| MENU-06 | Dedicated menu landing for the PDF (preview + download). | 🟡 |

#### Product search

| ID | Requirement | Priority |
|---|---|---|
| SRCH-01 | **Product search** on `/menu` (and from the header icon) by name, description, and category. | 🔴 |
| SRCH-02 | Results as you type (debounced). Accent- and case-insensitive (`cafe` finds `Café`), works in EN and ES. | 🔴 |
| SRCH-03 | Can be combined with the category filter. Shows a clear "no results" state with a reset button. | 🟡 |
| SRCH-04 | Add to cart straight from the search results. | 🟡 |
| SRCH-05 | Search query kept in the URL (`/menu?q=...`) so it can be shared and works with the back button. | 🟢 |
| SRCH-06 | Backend support: `GET /api/products?q=` (Postgres `unaccent` + `ILIKE`, or full-text search). | 🟡 |

### 4.8 Cart and WhatsApp Checkout

| ID | Requirement | Priority |
|---|---|---|
| CART-01 | Add products to the cart and change quantities; the cart is shown as a list. | 🔴 |
| CART-02 | Cart is saved between page reloads (localStorage). | 🔴 |
| CART-03 | **Calculate promotions** (for example 2x1, combos, % discounts) using rules from the backend. | 🔴 |
| CART-04 | Choose **delivery (address)** or **pickup**. | 🔴 |
| CART-05 | Show the **total price** with the promos applied. | 🔴 |
| CART-06 | **Buy** button builds an order message (items, quantities, promos, total, delivery/pickup, address) and opens WhatsApp with it, addressed to the bar's number. | 🔴 |
| CART-07 | **Empty cart** button with a **confirmation step** before emptying. | 🔴 |
| CART-08 | The order is **saved in the backend** (with an idempotency key, see §4.16) **before** WhatsApp opens, so the admin can see every order and none is lost. If the API is down, the WhatsApp message is still built and the order is queued locally and retried later. | 🔴 |
| CART-09 | The Buy button is disabled while the order is being sent (no double submit), with a loading state. | 🔴 |
| CART-10 | The total is **recalculated on the server**; the client total is never trusted. | 🔴 |

### 4.9 Footer

| ID | Requirement | Priority |
|---|---|---|
| FTR-01 | Footer with the logo, all contact details, social links, and opening hours. | 🔴 |
| FTR-02 | Copyright notice with the current year. | 🔴 |

### 4.10 Admin Panel (`/admin`)

| ID | Requirement | Priority |
|---|---|---|
| ADM-01 | Admin lives on the same site, at `/admin`. | 🔴 |
| ADM-02 | Login with a **mock user and password** that works for real (validated by the backend). The credentials are **prefilled** in the form, so the user only has to press the button to enter. | 🔴 |
| ADM-03 | Sessions handled by the backend (stored in the DB, httpOnly cookie or JWT). | 🔴 |
| ADM-04 | Product CRUD: create, edit, delete, set as featured, upload or link an image. | 🔴 |
| ADM-05 | User management (list, create, mock roles). | 🟡 |
| ADM-06 | Promotions management (used by the cart and the promo banner). | 🔴 |
| ADM-07 | Opening hours and promo banner text editable from the admin. | 🔴 |

#### Content editor (CMS-style)

| ID | Requirement | Priority |
|---|---|---|
| ADM-08 | **Split-screen editor**: editing controls on one side, a **live preview of the site** in a side panel on the other. | 🔴 |
| ADM-09 | The preview updates **in real time** as content changes (texts, images, order), before saving. | 🔴 |
| ADM-10 | Preview can switch between **mobile / laptop / desktop** widths and between **EN / ES**. | 🟡 |
| ADM-11 | **Drag & drop** to reorder: home sections, carousel slides (hero, featured products, reviews), menu categories, and products within a category. | 🔴 |
| ADM-12 | Edit **all site texts** in EN and ES (hero, promo banner, section titles, chatbot answers, footer, contact). | 🔴 |
| ADM-13 | **Upload and replace images** (hero carousel, products, sections) with drag & drop upload, preview, and alt text in EN/ES. | 🔴 |
| ADM-14 | **Upload logos** (SVG and PNG) for the header, footer, favicon, and social posts. | 🔴 |
| ADM-15 | Show/hide sections and individual items with a toggle. | 🟡 |
| ADM-16 | **Draft vs. published**: changes stay as a draft (visible only in the preview) until the user presses **Publish**. | 🟡 |
| ADM-17 | Undo / discard draft changes. | 🟢 |
| ADM-18 | Media library listing all uploaded images and logos, reusable across the site and social posts. | 🟡 |

### 4.11 Social Media Post Generator / Editor (Admin)

| ID | Requirement | Priority |
|---|---|---|
| SOC-01 | Post editor in `/admin`, in the same content editor workspace (ADM-08): choose a product or promo, a template, the text, and the format (feed 1:1, story 9:16). | 🔴 |
| SOC-06 | Drag & drop elements inside the post canvas (logo, product image, text blocks, price tag). | 🟡 |
| SOC-07 | Use images and logos from the media library (ADM-18). | 🟡 |
| SOC-02 | Live preview using the brand palette, logo, and product image. | 🔴 |
| SOC-03 | Export the post as an image (PNG). | 🔴 |
| SOC-04 | Generate captions and hashtags (template-based, EN/ES). | 🟡 |
| SOC-05 | Save drafts in the backend. | 🟡 |

### 4.12 Backend (FastAPI + PostgreSQL)

| ID | Requirement | Priority |
|---|---|---|
| API-01 | FastAPI REST API with OpenAPI docs at `/docs`. | 🔴 |
| API-02 | PostgreSQL tables: `products`, `categories`, `users`, `sessions`, `promotions`, `posts`, `reviews`, `site_content` (texts, section order, visibility, draft/published), `media` (images, logos), `opening_hours`, `orders`, `order_items`, `idempotency_keys`, `jobs` (worker queue / outbox). | 🔴 |
| API-09 | Media upload endpoint (images, SVG/PNG logos). Files go to object storage (for example Cloudinary or Supabase Storage free tier), not the Render disk, which is ephemeral. SVG uploads are sanitized. | 🔴 |
| API-10 | Content endpoints for reading draft and published content, saving drafts, publishing, and reordering (drag & drop). | 🔴 |
| API-03 | Translations for products (EN/ES fields or a translations table). | 🔴 |
| API-04 | Auth endpoints (login/logout/me) with hashed passwords. | 🔴 |
| API-05 | CORS set up for the Vercel domain. | 🔴 |
| API-06 | Seed script that loads the scraped data. | 🔴 |
| API-07 | `/health` endpoint for keep-alive pings and monitoring. | 🟡 |
| API-08 | PDF menu endpoint (if PDFs are generated on the server). | 🟢 |

### 4.13 SEO and AI-Agent Readability

| ID | Requirement | Priority |
|---|---|---|
| SEO-01 | Per-page metadata (title, description) in EN and ES, plus canonical URLs and `hreflang` alternates. | 🔴 |
| SEO-02 | Open Graph and Twitter card images for the home and menu pages. | 🔴 |
| SEO-03 | `sitemap.xml` and `robots.txt`, generated by Next.js. `/admin` is excluded and set to `noindex`. | 🔴 |
| SEO-04 | **JSON-LD structured data** (schema.org): `BarOrPub` / `Restaurant` (address, geo, phone, `openingHoursSpecification`, `aggregateRating`), `Menu` / `MenuItem` with prices, and `Review`. | 🔴 |
| SEO-05 | **`/llms.txt`** at the site root, following the llms.txt convention. It is a Markdown summary for AI agents: what the bar is, location, contact, WhatsApp, **opening hours**, **menu with prices**, current promos, how to order, and links to key pages. | 🔴 |
| SEO-06 | `/llms-full.txt` with the full menu (all products, descriptions, and prices in EN and ES). | 🟡 |
| SEO-07 | `llms.txt` and JSON-LD are **generated from the database**, so prices, hours, and promos are always in sync with what the admin publishes. | 🔴 |
| SEO-08 | Semantic HTML and server-rendered content so crawlers and agents can read the menu without running JavaScript. | 🔴 |

### 4.14 MCP Server for AI Agents (Nice-to-have)

| ID | Requirement | Priority |
|---|---|---|
| MCP-01 | Expose an **MCP server** (Streamable HTTP transport, for example `/mcp` on the FastAPI service) so AI assistants can interact with the bar's data. | 🟢 |
| MCP-02 | Public read-only tools: `get_menu` (with category/language filters), `search_products`, `get_opening_hours` (includes "open now"), `get_location`, `get_promotions`. | 🟢 |
| MCP-03 | Tool `build_order`: takes items + delivery/pickup and returns the total with promos applied and a ready-to-send WhatsApp link, reusing the cart logic. No payment and no order is placed without the user. | 🟢 |
| MCP-04 | Optional admin tools (for example `update_promo_banner`, `draft_social_post`) protected by an API token and disabled by default. | 🟢 |
| MCP-05 | MCP endpoint documented in `llms.txt` and in this README, with a sample client config. | 🟢 |
| MCP-06 | Rate limiting on the MCP and public API endpoints. | 🟢 |

### 4.15 Deployment (final phase only)

| ID | Requirement | Priority |
|---|---|---|
| DEP-01 | Frontend deployed on **Vercel**. | 🔴 |
| DEP-02 | Backend deployed on a free-tier platform (**Render** recommended, see §1.1). | 🔴 |
| DEP-03 | Database on **Neon** (free Postgres). | 🔴 |
| DEP-04 | Environment variables documented in `.env.example` (frontend and backend). | 🔴 |
| DEP-05 | CI: lint + type check + tests + build on every pull request. | 🔴 |
| DEP-06 | Deploy **only when the whole project is finished and tested** (final phase). Vercel production deploys from `main` only. | 🔴 |

### 4.16 Backend Reliability, Security, and Errors

Details: [`docs/reliability.md`](./docs/reliability.md).

#### Rate limiting

| ID | Requirement | Priority |
|---|---|---|
| RATE-01 | **API rate limiting** per IP and per route (for example: public GET 120/min, `POST /orders` 10/min, `POST /auth/login` 5/min, uploads 20/min, MCP 60/min). | 🔴 |
| RATE-02 | Over the limit → `429 Too Many Requests` with a `Retry-After` header and the standard error body (ERR-02). | 🔴 |
| RATE-03 | Login brute-force protection: temporary lockout after repeated failed attempts. | 🟡 |
| RATE-04 | Limits configured through env vars; the store can be swapped (memory → Redis) without code changes. | 🟡 |

#### Idempotency and no duplicate or lost orders

| ID | Requirement | Priority |
|---|---|---|
| IDEM-01 | Every `POST /api/orders` (and other create endpoints that can be retried) requires an **`Idempotency-Key`** header (UUID generated by the client once per checkout attempt). | 🔴 |
| IDEM-02 | Keys are stored in an `idempotency_keys` table (key, request hash, status, response, expiry) with a **unique constraint**. A retry with the same key returns the **original response** and creates nothing new. | 🔴 |
| IDEM-03 | Same key with a different body → `422`. Same key while the first request is still running → `409` (the client retries after a short delay). | 🔴 |
| IDEM-04 | **No duplicate orders**, even with double clicks, network retries, or concurrent requests (the DB enforces it, not only the UI). | 🔴 |
| IDEM-05 | **No lost orders**: the order and its follow-up jobs are written in **one DB transaction** (outbox pattern), so nothing is lost if the process crashes. | 🔴 |
| IDEM-06 | Client side: if the API is down, the order is kept in localStorage with its idempotency key and retried with backoff; the user is told what happened. | 🟡 |
| IDEM-07 | Expired idempotency keys are cleaned up by the worker (e.g. after 24 h). | 🟢 |

#### Worker

| ID | Requirement | Priority |
|---|---|---|
| WRK-01 | **Background worker** that processes jobs from a Postgres-backed queue (`jobs` table, `FOR UPDATE SKIP LOCKED`), so a job is never taken by two workers. | 🔴 |
| WRK-02 | Jobs: order post-processing (notify admin, update stats), media processing (image resize/optimization), cleanup (expired sessions and idempotency keys), regenerating `llms.txt` and the PDF menu after content changes. | 🔴 |
| WRK-03 | **Retries with exponential backoff** and a max attempt count; jobs that keep failing go to a **dead-letter** state that is visible in `/admin`. | 🔴 |
| WRK-04 | Job handlers are **idempotent** (running a job twice has the same effect as running it once). | 🔴 |
| WRK-05 | Graceful shutdown: finish or release the current job on `SIGTERM`; jobs stuck because of a crash are picked up again after a lock timeout. | 🟡 |
| WRK-06 | Runs as its own container locally; in production it can run inside the API service process to stay on the free tier. | 🟡 |

#### Docker

| ID | Requirement | Priority |
|---|---|---|
| DOCK-01 | **Dockerfile for the backend** (multi-stage, slim Python image, non-root user, healthcheck). The same image runs the API or the worker, depending on the command. | 🔴 |
| DOCK-02 | Dockerfile for the frontend (for local / CI use; Vercel builds it natively in production). | 🟡 |
| DOCK-03 | **`docker-compose.yml`**: `postgres`, `api`, `worker`, `frontend`, with a volume for the DB, healthchecks, and `depends_on`. `docker compose up` gives a working stack with migrations and seed data. | 🔴 |
| DOCK-04 | Compose profile / override to run the test suite against a throwaway Postgres (used locally and in CI). | 🟡 |
| DOCK-05 | `.dockerignore` files; no secrets in images. | 🔴 |

#### Error handling and messages

| ID | Requirement | Priority |
|---|---|---|
| ERR-01 | **Console (server)**: structured logs (JSON in production, readable in dev) with level, timestamp, **request ID**, route, status, and duration. Unhandled exceptions are logged with a stack trace. Secrets and personal data are never logged. | 🔴 |
| ERR-02 | **Consistent API error format** (RFC 7807 `application/problem+json`): `type`, `title`, `status`, `detail`, `code` (e.g. `ORDER_DUPLICATE`, `RATE_LIMITED`, `VALIDATION_ERROR`), `request_id`, and field errors for validation. | 🔴 |
| ERR-03 | **Console (browser)**: in dev, clear `console.error` / `console.warn` messages with the error code and request ID; in production, no noisy logs. | 🔴 |
| ERR-04 | **UI**: user-friendly, translated (EN/ES) messages mapped from the error `code`, shown as toasts or inline errors next to form fields, with a **Retry** action when it makes sense. Raw technical errors are never shown. | 🔴 |
| ERR-05 | UI states for every data request: loading, empty, error, and offline / API unavailable (for example "We couldn't load the menu, try again"). | 🔴 |
| ERR-06 | Next.js `error.tsx` / `not-found.tsx` pages (EN/ES) and React error boundaries per section, so one failing section doesn't break the whole page. | 🔴 |
| ERR-07 | The request ID is shown in admin error messages so they can be matched to server logs. | 🟡 |
| ERR-08 | Health endpoints: `/health` (liveness) and `/ready` (DB reachable, worker heartbeat). | 🟡 |

### 4.17 Testing (functional and numeric, not visual)

Details: [`docs/testing.md`](./docs/testing.md).

| ID | Requirement | Priority |
|---|---|---|
| TEST-01 | Frontend logic tests with **Vitest**, on pure functions in `lib/`. | 🔴 |
| TEST-02 | Backend tests with **pytest** + FastAPI `TestClient`, against an isolated test Postgres. | 🔴 |
| TEST-03 | Cart and promos: totals, quantities, 2x1, % discounts, combos, delivery fee, rounding (money in integer cents / `Decimal`). | 🔴 |
| TEST-04 | WhatsApp order message: content, encoding, number, EN/ES. | 🔴 |
| TEST-05 | Opening hours: open/closed, boundaries, schedules past midnight, timezone. | 🔴 |
| TEST-06 | Users, auth, and sessions: login, wrong password, logout, expiry, protected routes, hashed passwords. | 🔴 |
| TEST-07 | API CRUD: products, categories, promos, users, content, reorder, draft/publish. | 🔴 |
| TEST-08 | Tests run in CI on every PR; a failing test blocks the merge. | 🔴 |
| TEST-09 | `llms.txt` reflects current DB prices, hours, and promos. | 🟡 |
| TEST-10 | Product search: accents, case, partial matches, EN/ES, no results. | 🔴 |
| TEST-11 | Promo pop-up rules: first visit, dismissed, expired, no active promo. | 🟡 |
| TEST-12 | i18n: EN and ES message files have the same keys. | 🟡 |
| TEST-13 | **No visual or snapshot tests.** | 🔴 |
| TEST-15 | Idempotency: the same key sent twice → one order; N concurrent requests with the same key → one order; same key with a different body → 422. | 🔴 |
| TEST-16 | Rate limit: request N+1 → 429 with `Retry-After`; the limit resets after the time window. | 🔴 |
| TEST-17 | Worker: job processed once; a failed job is retried with backoff; dead-letter after max attempts; two workers never take the same job. | 🔴 |
| TEST-18 | Errors: every error response follows the problem+json format and includes `code` + `request_id`; each error code maps to an EN and an ES UI message. | 🟡 |
| TEST-19 | Server-side order total equals the cart engine total for the same input (front and back stay in sync). | 🔴 |
| TEST-14 | **Where to run tests:** short suites (unit tests, the module being changed) run **locally**. Heavy suites (full backend + DB, full suite, build) run **in the cloud on GitHub Actions**, parallelized with a matrix and sharding. Standard runners are free with no minute limit on public repos. | 🔴 |

### 4.18 Repository and AI Agent Setup

| ID | Requirement | Priority |
|---|---|---|
| REPO-01 | The project lives in a **public repository on the developer's personal GitHub account**. Create it at the start (or fork this one) and push `main` + `develop` there. Being public also gives free, unlimited GitHub Actions minutes for CI (TEST-14). | 🔴 |
| REPO-02 | **Gitflow**: `develop` branches from `main`; `feature/*` branches come from `develop` and go back through a PR; `release/*` merges into `main` only when the work is complete and tested. See [`docs/git-workflow.md`](./docs/git-workflow.md). | 🔴 |
| REPO-03 | **One commit per task**, using Conventional Commits + requirement ID (e.g. `feat(cart): promo engine [CART-03]`). | 🔴 |
| REPO-04 | PRs into `develop` are merged by an AI agent or by hand once CI passes. | 🔴 |
| REPO-05 | Branch protection on `main` and `develop`: PR required, CI must pass. | 🟡 |
| AI-01 | **AI agent configuration is mandatory**: [`AGENTS.md`](./AGENTS.md) holds the project context and rules; `CLAUDE.md` imports it. | 🔴 |
| AI-02 | [`PENDING.md`](./PENDING.md) (tasks and phases, with a traffic-light status) and [`LASTCONTEXT.md`](./LASTCONTEXT.md) (last session state) are linked from `AGENTS.md` and **read at the start of every session**. | 🔴 |
| AI-03 | **Before every task commit**, the agent updates `PENDING.md` and `LASTCONTEXT.md`, so context is never lost. | 🔴 |
| AI-04 | [`docs/`](./docs/README.md) folder with project context (architecture, workflow, testing, deployment, decisions) for agents and for team reviews. | 🔴 |

---

## 5. Delivery Phases

| Phase | Name | Scope (requirement IDs) | Depends on | Status |
|---|---|---|---|---|
| 0 | 🔴 Repo & Agent Setup | REPO-01…05, AI-01…04 | — | 🔄 In progress |
| 1 | 🔴 Research & Data | DAT-01…05, LOGO-01…07, DES-01 | — | ⏳ Pending |
| 2 | 🔴 Design | DES-02…06 | 1 | ⏳ Pending |
| 3 | 🔴 Foundations | Repo structure, GEN-01, GEN-02, GEN-09/10, API-01…06, DEP-04, DEP-05, TEST-01, TEST-02, TEST-08, TEST-14, DOCK-01…05, ERR-01…03, ERR-08, RATE-01…04, WRK-01, WRK-03…06 | 0 | ⏳ Pending |
| 4 | 🔴 Landing | HDR-01…06, PROMO-01…06, HOME-01…06, FTR-01…02, FLT-01…04, GEN-11 | 2, 3 | ⏳ Pending |
| 5 | 🔴 Menu, Search & Cart | MENU-01…06, SRCH-01…06, CART-01…10, IDEM-01…07, WRK-02, ERR-04…07 | 3, 4 | ⏳ Pending |
| 6 | 🔴 Admin, Content Editor & Social | ADM-01…18, SOC-01…07, API-09…10 | 3, 4 | ⏳ Pending |
| 7 | 🔴 SEO & Agent Readability | SEO-01…08 | 5, 6 | ⏳ Pending |
| 8 | 🟡 Polish | GEN-03…08, GEN-12, GEN-13 (motion, blur reveal, scrollbar, lazy loading, a11y) | 4–7 | ⏳ Pending |
| 9 | 🔴 Deploy & QA | DEP-01…05, API-07, cross-device QA | 8 | ⏳ Pending |
| 10 | 🟢 MCP (nice-to-have) | MCP-01…06 | 9 | ⏳ Pending |

> The live task-by-task status is tracked in [`PENDING.md`](./PENDING.md). AI agents start from [`AGENTS.md`](./AGENTS.md).

### Definition of Done (per phase)
- Functional tests pass (locally for short suites, on GitHub Actions for the full suite).
- Works on mobile, laptop, and desktop.
- EN/ES texts are complete.
- No console errors; lint and type check pass.
- Hover states have transitions; motion respects `prefers-reduced-motion`.

---

## 6. Reference Links

| Resource | URL | Used for |
|---|---|---|
| Fudo online menu | https://menu.fu.do/holandeserrante | Menu, prices, descriptions, product images, logo (DAT-01) |
| Instagram | https://www.instagram.com/holandeserrantebar/ | Extra images, logo, brand palette (DAT-02, DES-01) |
| Google Maps / Business profile | https://maps.app.goo.gl/c6UShGBzMUcmyoVEA | User-observed rating/count dated 2026-11-30 (DAT-03); individual reviews and reuse permissions pending. Map location (HOME-06). |
| Figma file | _To be added_ | Design (DES-02) |

> Scraping note: only collect publicly available data, respect each site's terms, and use the content solely for this challenge.

---

## 7. Development Workflow

| Topic | Rule | Details |
|---|---|---|
| Agent config | Read `AGENTS.md` → `LASTCONTEXT.md` → `PENDING.md` at the start of every session | [`AGENTS.md`](./AGENTS.md) |
| Branching | Gitflow: `feature/*` → `develop` → `release/*` → `main` | [`docs/git-workflow.md`](./docs/git-workflow.md) |
| Commits | One commit per task; update `PENDING.md` + `LASTCONTEXT.md` first | [`docs/git-workflow.md`](./docs/git-workflow.md) |
| Tests | Functional/numeric only. Short suites run locally; heavy suites run on GitHub Actions in parallel | [`docs/testing.md`](./docs/testing.md) |
| Deploy | Only at the end: Vercel (front) + Render (API) + Neon (DB) | [`docs/deployment.md`](./docs/deployment.md) |

## 8. Local Development

### Frontend (available)

From the repository root, run:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`; it redirects to the default Spanish route `/es`. English is available at `/en`. Run `npm run lint` and `npm run build` from `frontend/` for the local frontend checks.

### Full stack and backend (pending Phase 3)

The Docker, API, database, and backend commands below depend on the remaining Phase 3 setup tasks.

```bash
# Planned full-stack Docker command (pending Phase 3 setup)
cp backend/.env.example backend/.env && cp frontend/.env.example frontend/.env.local
docker compose up --build      # postgres + api + worker + frontend
# Frontend http://localhost:3000 · API http://localhost:8000/docs
```

Planned backend commands (pending Phase 3 setup):

```bash
# Backend
cd backend
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
alembic upgrade head
python -m seed
uvicorn app.main:app --reload   # http://localhost:8000/docs
```

### Mock admin credentials (prefilled in the login form)
| User | Password |
|---|---|
| `admin@holandeserrante.demo` | `admin123` |

> Mock credentials for the demo only. Change them before any real use.

---

© Wiel Studio — Challenge project.
