# Testing Strategy — Functional and Numeric Only

**No visual, screenshot, or snapshot tests.** They are slow to maintain and add little here. Test the logic and the data: numbers, rules, permissions, and API contracts.

## Tools

| Layer | Tool | Runs on |
|---|---|---|
| Frontend logic | **Vitest** | Pure functions in `lib/` (cart, promos, hours, search, WhatsApp message, i18n) |
| Backend API | **pytest** + `httpx` (FastAPI `TestClient`) | Isolated test Postgres (Docker locally, service container in CI) |
| CI | GitHub Actions | Every PR to `develop` and `main` |

## What to test

| ID | Area | Example cases |
|---|---|---|
| TEST-03 | **Cart & promos** | Add/remove/update quantity; subtotal; 2x1 with odd quantities; % discount rounding; combos; promos that don't stack; delivery fee vs. pickup; empty cart = 0; cart survives a reload (serialization) |
| TEST-04 | **WhatsApp message** | Contains every item, quantity, unit price, promos, total, delivery/pickup, and address; correct URL encoding; correct bar number; EN/ES versions |
| TEST-05 | **Opening hours** | Open/closed at boundary times; schedules past midnight (e.g. 20:00–02:00); bar timezone vs. visitor timezone; days the bar is closed; correct current day |
| TEST-06 | **Auth & sessions** | Login OK with mock credentials; wrong password → 401; logout invalidates the session; expired session → 401; admin routes reject anonymous users; passwords are stored hashed |
| TEST-07 | **API CRUD** | Products / categories / promos / users / content: create, read, update, delete, validation errors (422), reorder (drag & drop order is saved), draft vs. published |
| TEST-10 | **Search** | Accent- and case-insensitive (`cafe` finds `Café`); partial matches; matches name and description; EN/ES; empty query returns everything; no results |
| TEST-11 | **Promo pop-up rules** | Shown on the first visit; not shown again after it is closed (until it expires or the promo changes); not shown when there is no active promo |
| TEST-09 | **llms.txt** | Generated content includes current prices, hours, and active promos from the DB |
| TEST-15 | **Idempotency** | Same key twice → 1 order; 10 concurrent requests with the same key → 1 order; same key with a different body → 422; in progress → 409 |
| TEST-16 | **Rate limit** | Request N+1 → 429 + `Retry-After`; the window resets |
| TEST-17 | **Worker** | Job runs once; failure → retry with backoff; dead-letter after max attempts; two workers never take the same job |
| TEST-18 | **Errors** | problem+json shape, `code` + `request_id`; every code has EN and ES UI messages |
| TEST-19 | **Server total** | Server order total == client cart engine total for the same fixtures |
| TEST-12 | **i18n** | EN and ES message files have the same keys (no missing translations) |

## Local vs. cloud (instructions for AI agents)

The repo is **public**, so standard GitHub Actions runners are **free with no minute limit**. Use them for anything heavy, and keep the local machine for fast feedback.

| Run where | What | Typical time | How |
|---|---|---|---|
| **Local** | Unit tests for the module you are changing; Vitest in watch mode; one pytest file | < ~1 min | `npm run test -- lib/cart`, `pytest tests/test_cart.py` |
| **Cloud (GitHub Actions)** | Full frontend suite, full backend suite with Postgres, build, lint + type check, and anything that needs a DB or takes > ~1 min | Any | Push the branch / open the PR; or `gh workflow run ci.yml --ref <branch>` |

Agent workflow:
1. While coding, run only the **short, related** tests locally.
2. Before opening the PR, **push and let CI run the heavy batteries in the cloud**. Don't run the full suite locally.
3. Check results with `gh run watch` / `gh run view --log-failed`, fix, and push again.
4. A PR is mergeable only when every CI job is green.

### Parallelization in CI

- Split into **independent jobs** that run at the same time: `frontend-lint`, `frontend-test`, `frontend-build`, `backend-lint`, `backend-test`.
- **Shard heavy suites with a matrix** when they grow (for example once a suite takes more than ~3 min):
  - Vitest: `strategy.matrix.shard: [1, 2, 3, 4]` → `vitest run --shard=${{ matrix.shard }}/4`
  - pytest: `pytest-split` (`--splits 4 --group ${{ matrix.group }}`) or `pytest-xdist` (`-n auto`) within a job
- Backend jobs use a **Postgres service container** (`services: postgres`), one per shard, so shards don't share state.
- Cache dependencies (`actions/setup-node` with `cache: npm`, `actions/setup-python` with `cache: pip`).
- Use `concurrency` with `cancel-in-progress: true` so a new push cancels the outdated run on the same branch.
- Trigger on `pull_request` to `develop` / `main` and on `push` to `develop`; also allow `workflow_dispatch` so agents can run it on demand.

## Rules

- Every task that adds logic adds tests in the same commit.
- Tests must pass before opening a PR; CI blocks the merge if they fail.
- Money: use integer cents (or `Decimal` in Python) in logic and tests. Never use floats.
