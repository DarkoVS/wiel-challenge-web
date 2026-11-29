# Backend Reliability: Rate Limit, Idempotency, Worker, Docker, Errors

Requirement IDs: RATE-*, IDEM-*, WRK-*, DOCK-*, ERR-* ([`../README.md` §4.16](../README.md#416-backend-reliability-security-and-errors)).

## Order flow (no duplicates, nothing lost)

```
Cart (client)
  │ 1. Generate Idempotency-Key (UUID) once per checkout attempt; store it with the cart
  │ 2. POST /api/orders  (Idempotency-Key header, items, delivery/pickup)
  ▼
API ── rate limit (10/min/IP) ── validate ── recalculate total on the server
  │ 3. BEGIN TRANSACTION
  │      INSERT idempotency_keys (key UNIQUE, request_hash, status='processing')
  │      INSERT orders + order_items
  │      INSERT jobs ('order.created', order_id)        ← outbox
  │      UPDATE idempotency_keys SET status='done', response=…
  │    COMMIT
  │ 4. 201 { order_id, total, whatsapp_url }
  ▼
Client opens WhatsApp with the message
Worker ── picks up 'order.created' with FOR UPDATE SKIP LOCKED ── notify admin / stats
```

| Case | Result |
|---|---|
| Double click / network retry with the same key | Returns the stored response; no new order |
| Same key, different body | `422 IDEMPOTENCY_KEY_MISMATCH` |
| Same key while the first request is still processing | `409 REQUEST_IN_PROGRESS` → client retries after a short delay |
| API crashes mid-request | Transaction rolls back; the client retries with the same key → order created once |
| Worker crashes mid-job | Lock times out; the job is picked up again; the handler is idempotent |
| API unreachable from the client | Order stays in localStorage with its key, retried with backoff; the user still gets the WhatsApp message |

## Worker

- `jobs` table: `id, type, payload, status (queued|running|done|failed|dead), attempts, run_at, locked_at, last_error`.
- Fetch: `SELECT … WHERE status='queued' AND run_at <= now() ORDER BY run_at FOR UPDATE SKIP LOCKED LIMIT n`.
- Retry: `run_at = now() + base * 2^attempts` (plus jitter); after `max_attempts` → `dead` (listed in `/admin`).
- Same Docker image as the API, started with a different command (`python -m app.worker`).
- Free tier: on Render the worker can run as a background loop inside the API process (the code stays the same).

## Rate limiting

- `slowapi` with limits per route, configured through env vars. In-memory store with one instance; Upstash Redis (free) if it scales out.
- `429` + `Retry-After` + problem+json body with `code: RATE_LIMITED`.

## Docker

| Service | Image | Notes |
|---|---|---|
| `postgres` | `postgres:16-alpine` | Named volume, healthcheck `pg_isready` |
| `api` | `backend/Dockerfile` | Multi-stage, non-root, runs `alembic upgrade head` at start, healthcheck `/health` |
| `worker` | same as `api` | `command: python -m app.worker` |
| `frontend` | `frontend/Dockerfile` | Local dev / CI only (Vercel builds it in production) |

## Errors

API error body (RFC 7807):

```json
{
  "type": "https://wiel-challenge/errors/rate-limited",
  "title": "Too many requests",
  "status": 429,
  "code": "RATE_LIMITED",
  "detail": "Try again in 30 seconds.",
  "request_id": "b1f2…"
}
```

| Where | What is shown |
|---|---|
| Server console | Structured log line: level, time, `request_id`, method, route, status, duration; stack trace for 5xx. No secrets or personal data |
| Browser console (dev) | `console.error("[API] RATE_LIMITED", { request_id, route })` |
| UI | Translated message for the `code` (EN/ES), as a toast or an inline field error, with Retry when it makes sense; never the raw error |
