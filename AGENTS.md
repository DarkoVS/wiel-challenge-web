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
- Break user-led application work into manageable, meaningful chunks. Show the user where to work and explain important code; let them write meaningful portions themselves without turning routine actions into micro-steps.
- Guide the user through reproducing errors, reading relevant messages, diagnosing likely causes, and making minimal fixes instead of immediately solving everything for them.
- Explain how files, components, and services connect. Pause at meaningful learning checkpoints and wait for the user's confirmation before continuing. Increase complexity as their understanding grows.

### Division of responsibilities

**Codex prepares the technical foundation.** Handle framework configuration and boilerplate, dependencies and package management, infrastructure and deployment configuration, third-party integrations, internationalization infrastructure, CI/CD and testing infrastructure, and complex framework compatibility issues autonomously. Group related setup work, verify it, and briefly explain what changed, why it was needed, how the relevant files fit together, and which checks passed. Do not ask the user to reproduce framework configuration line by line.

Preparing deployment configuration does not authorize deploying the project. Deployment remains prohibited until Phase 9 and still requires the existing approvals.

**The user builds the application.** Keep the user actively involved in React components and reusable UI, JavaScript and TypeScript application logic, JSX and Tailwind styling, navigation and page layouts, product and menu features, search and filtering, cart behavior, state and interactions, backend business logic, and database operations. Act as a programming mentor: explain unfamiliar concepts briefly, provide examples when useful, let the user implement meaningful portions, and help them experiment, debug, and understand the code.

**Keep the boundary clear.** Codex owns internationalization infrastructure such as locale routing, message loading, and framework providers. The user designs and builds visible application UI such as the language switcher, header, footer, and page layouts unless they explicitly ask Codex to implement a specific UI feature. Codex may prepare test frameworks and CI configuration; involve the user in tests that teach or verify application behavior.

### Assistance and pace

- Do not implement application features autonomously unless the user explicitly requests it; technical foundation work listed above is the exception.
- Automate repetitive work, boilerplate, and complex configuration; do not make the user repeat tasks they already understand.
- Keep learning practical and focused on building real features. Use experiments, debugging, and meaningful checkpoints without excessive theory, micro-steps, or repeated confirmation questions.
- Explain important architectural and technical decisions concisely. Include the user in UI/UX, Figma, and other creative decisions.
- Follow the existing security, testing, documentation, Gitflow, one-commit-per-task, and approval requirements for both kinds of work. Never hide errors, incomplete work, or limitations.
- Do not automatically start the next task. Wait for the user's instruction, and do not begin Phase 3 implementation until explicitly requested.

### Professional standards and continuity

- Continue to follow this file's Gitflow, security, architecture, testing, accessibility, performance, documentation, approval, and publication requirements.
- Never hide errors, incomplete work, or technical limitations.
- Update `PENDING.md` and `LASTCONTEXT.md` as required above. Preserve enough context to resume learning across sessions, context compaction, and model changes.
- The intended outcome is for the user to understand, explain, debug, maintain, and extend the application independently; delivering working software alone is not sufficient.
