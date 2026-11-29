# Deployment

> **Deploy only when the whole project is finished and tested** (Phase 9 in [`../PENDING.md`](../PENDING.md)). Until then, everything runs locally.

## Targets (free tiers)

| Part | Platform | Why |
|---|---|---|
| Frontend (Next.js) | **Vercel** | Native Next.js support, CDN, free tier |
| Backend (FastAPI) | **Render** (free web service) | Runs FastAPI with no changes, simple setup. Alternative: Koyeb |
| Database | **Neon** (free Postgres) | Serverless Postgres, branching, free tier |
| Media (images/logos) | **Cloudinary** or **Supabase Storage** (free) | Render's disk is ephemeral |

Cloudflare Workers was considered but rejected: its Python runtime doesn't fit FastAPI + SQLAlchemy + Postgres drivers.

## Notes

- Render's free tier sleeps after ~15 min idle. Add a keep-alive ping to `/health` (for example from cron-job.org) for demos.
- Connect Vercel only in Phase 9, and set production to deploy from `main` only. This avoids deploys before the project is finished.
- Environment variables are documented in `frontend/.env.example` and `backend/.env.example`.

## Steps (Phase 9)

1. `release/1.0.0` from `develop`; full test run.
2. Neon: create the DB, run `alembic upgrade head`, run the seed.
3. Render: create the web service from `backend/`, set env vars (`DATABASE_URL`, `CORS_ORIGINS`, storage keys, session secret).
4. Vercel: import `frontend/`, set `NEXT_PUBLIC_API_URL`, production branch = `main`.
5. Merge `release/1.0.0` → `main` (production deploy) and back into `develop`.
6. Cross-device QA on the production URL.
