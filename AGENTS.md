# AGENTS.md — AI Agent Configuration (mandatory)

This file is the **entry point for any AI agent** (Claude Code, Codex, Cursor, Copilot, etc.) and for any team member working on this repo. Following it is **mandatory**.

## 0. Session protocol (read first)

**At the start of every session**, before writing any code, read these files in order:

1. [`AGENTS.md`](./AGENTS.md) — this file: rules and project context.
2. [`LASTCONTEXT.md`](./LASTCONTEXT.md) — what happened in the last session, decisions, and the next step.
3. [`PENDING.md`](./PENDING.md) — all pending tasks and phases, with a traffic-light status.
4. [`README.md`](./README.md) — full specification (stack, requirements with IDs, phases).
5. [`docs/`](./docs/README.md) — detailed context (architecture, git workflow, testing, deployment, decisions).

**At the end of every task, before committing:**

1. Update [`PENDING.md`](./PENDING.md): change the task status and add any new tasks you found.
2. Update [`LASTCONTEXT.md`](./LASTCONTEXT.md): what you did, decisions made, problems found, and the exact next step.
3. Run the tests for the code you changed (see [`docs/testing.md`](./docs/testing.md)).
4. Commit the task (code + `PENDING.md` + `LASTCONTEXT.md`) in **one commit**.

This keeps context across sessions, agents, and team members, so it is never lost.

## 1. Project context

- **What:** an e-commerce website for **Holandés Errante Bar**. It has a landing home, a `/menu` page with a cart that checks out through WhatsApp, a bilingual EN/ES PDF menu with a QR code, and an `/admin` panel. The admin has a live-preview content editor, drag & drop, media uploads, and a social media post generator.
- **Why:** a Wiel Studio challenge, built as if it were a real client project.
- **Frontend:** Next.js (App Router, TypeScript), Tailwind, Framer Motion, next-intl (EN/ES), deployed on Vercel.
- **Backend:** Python + FastAPI, SQLAlchemy 2 + Alembic, PostgreSQL. API on Render, DB on Neon (free tiers).
- **Agent readability:** `/llms.txt`, `/llms-full.txt`, JSON-LD. MCP server is a nice-to-have.
- **Source of truth for requirements:** [`README.md` §4](./README.md#4-requirements). Always reference requirement IDs (for example `CART-03`) in branches, commits, and PRs.

## 2. Git workflow (Gitflow) — mandatory

Full details: [`docs/git-workflow.md`](./docs/git-workflow.md).

| Branch | Branches from | Merges into | Purpose |
|---|---|---|---|
| `main` | — | — | Production. Only tested, finished work. |
| `develop` | `main` | `main` (via `release/*`) | Integration branch. |
| `feature/<id>-<slug>` | `develop` | `develop` (PR) | One feature or task, e.g. `feature/CART-03-promo-engine` |
| `fix/<slug>` | `develop` | `develop` (PR) | Bug fixes during development |
| `release/<version>` | `develop` | `main` + `develop` (PR) | Stabilization before merging to `main` |
| `hotfix/<slug>` | `main` | `main` + `develop` (PR) | Urgent production fixes |

Rules:
- **Never commit directly to `main` or `develop`.** Always use a branch and a PR.
- **One commit per task.** Use Conventional Commits: `feat(cart): add promo engine [CART-03]`.
- PRs to `develop` can be merged by an agent or by hand once the tests pass.
- Merges to `main` happen only when a set of work is **complete and tested** on `develop`.
- **Deploy only when the whole project is finished** (Phase 9 in `PENDING.md`).

## 3. Coding rules

- TypeScript strict mode in the frontend; type hints and Pydantic schemas in the backend.
- All UI text goes through i18n (EN + ES). No hardcoded user-facing strings.
- Icons are monochrome SVG; logos are SVG.
- Every hover state has a subtle transition; respect `prefers-reduced-motion`.
- Business logic (cart totals, promos, opening hours, WhatsApp message) lives in **pure functions** so it can be unit tested.
- Backend reliability ([`docs/reliability.md`](./docs/reliability.md)): every create endpoint that can be retried uses an **Idempotency-Key**; side effects go through the **outbox + worker**; all routes are **rate limited**; all errors use **problem+json** with `code` + `request_id`; the UI shows translated messages, never raw errors.
- Everything runs with `docker compose up`.
- Never commit secrets. Use `.env` (gitignored) and keep `.env.example` up to date.
- Do not add generic "AI slop" styling. Follow the Figma design and [`docs/`](./docs/README.md).

## 4. Testing (functional, not visual)

Write **functional and numeric tests**, not visual or snapshot tests. Examples: users, auth, sessions, cart totals, promos, opening hours, search, the promo pop-up rules, the WhatsApp message, and API CRUD. See [`docs/testing.md`](./docs/testing.md).

**Where to run them:**
- **Short suites → local.** Run only the tests related to what you changed (< ~1 min).
- **Heavy suites → cloud (GitHub Actions).** Run the full suites, anything that needs Postgres, and builds by pushing the branch or with `gh workflow run`, then check with `gh run watch`. The repo is public, so Actions minutes are free and unlimited. Parallelize with separate jobs and matrix sharding when a suite gets slow.

## 4b. Repository

- The project must live in a **public repository on the developer's personal GitHub account** (REPO-01). If it doesn't exist yet, **ask the user to create it** (or create it with `gh repo create <user>/<name> --public` once they approve), then push `main` and `develop`.

## 5. Definition of Done (per task)

- [ ] Requirement ID(s) covered.
- [ ] Tests for the logic added or updated, and passing.
- [ ] Lint and type check pass.
- [ ] EN/ES texts complete.
- [ ] `PENDING.md` and `LASTCONTEXT.md` updated.
- [ ] One commit on a feature branch, PR opened to `develop`.

## 6. Learning-first development

### Objective and starting point

Help the user become an independent developer while building a professional, functional application. The user is a beginner; do not assume prior knowledge of HTML, CSS, JavaScript, TypeScript, React, Next.js, Python, FastAPI, APIs, JSON, SQL, PostgreSQL, Docker, Git, or software architecture.

### Teaching approach

- Use an approximately 80% practical and 20% theoretical approach.
- Communicate with the user, including explanations and teaching, in English. Write all code, comments, commits, pull requests, and project documentation in English.
- Introduce technologies as they become relevant. Explain what is being built, why it is needed, how it works, and unfamiliar terms in simple, technically accurate language.
- Break implementation into small steps. Show the user where to work and explain important code; let them write meaningful portions themselves.
- Guide the user through reproducing errors, reading relevant messages, diagnosing likely causes, and making minimal fixes instead of immediately solving everything for them.
- Explain how files, components, and services connect. Pause at meaningful learning checkpoints and wait for the user's confirmation before continuing. Increase complexity as their understanding grows.

### Assistance and pace

- Do not implement an entire feature autonomously unless the user explicitly requests it.
- Automate repetitive work, boilerplate, and complex configuration when useful; do not make the user repeat tasks they already understand.
- Balance learning with practical progress. Avoid excessive theory, unnecessary complexity, redundant checks, and overengineering.
- Explain important architectural and technical decisions before implementing them. Include the user in UI/UX, Figma, and other creative decisions.
- Do not automatically start the next task. Wait for the user's instruction, and do not begin Phase 3 implementation until explicitly requested.

### Professional standards and continuity

- Continue to follow this file's Gitflow, security, architecture, testing, accessibility, performance, documentation, approval, and publication requirements.
- Never hide errors, incomplete work, or technical limitations.
- Update `PENDING.md` and `LASTCONTEXT.md` as required above. Preserve enough context to resume learning across sessions, context compaction, and model changes.
- The intended outcome is for the user to understand, explain, debug, maintain, and extend the application independently; delivering working software alone is not sufficient.
