# Backend foundation

This folder contains the FastAPI application, SQLAlchemy database models, and Alembic migrations. The root `docker-compose.yml` runs only the local PostgreSQL database for task 3.2.

## Requirements

- Python 3.12 (verified with 3.12.10 on Windows)
- Docker Desktop with the Compose plugin
- Optional: DBeaver Community for browsing the database visually

## Start the local database

From the repository root in PowerShell:

```powershell
docker compose up -d --wait postgres
```

The database listens only on this computer at `127.0.0.1:5432`. Its data is kept in a named Docker volume between restarts. The committed password is for local development only and must not be reused outside this machine.

## Install and run the API

From the repository root in PowerShell:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m alembic upgrade head
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

Open `http://127.0.0.1:8000/docs` for interactive API documentation. The `GET /api/v1` endpoint returns basic service information. Stop the API with Ctrl+C and stop PostgreSQL from the repository root with `docker compose stop postgres`.

Using the virtual environment's Python directly avoids PowerShell activation-policy issues. `app/core/config.py` supplies the database URL to both SQLAlchemy and Alembic. Defaults match Compose; optionally copy `.env.example` to `.env` inside `backend/` to override them. An existing `DATABASE_URL` environment variable takes precedence. Run backend commands from `backend/` so the optional `.env` file is found. Hosted database credentials belong only in ignored local configuration or the hosting platform's secret settings.

## Restart after initial setup

Start Docker Desktop and wait for its engine to be running. If `.venv` and the initial migration are already set up, run this shorter sequence from the repository root in PowerShell; there is no need to recreate the environment or reinstall unchanged dependencies:

```powershell
docker compose up -d --wait postgres
cd backend
.\.venv\Scripts\python.exe -m alembic current
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

Before starting Uvicorn, check that Alembic reports `0001_initial_schema (head)`. This read-only command confirms that the backend's configured database is reachable and reports its applied migration; it does not create tables or insert data. If it fails or shows a different revision, resolve that before continuing using the setup and verification sections above. Keep the API terminal open, then visit `http://127.0.0.1:8000/docs`. A response from `/api/v1` alone does not verify the database connection.

## How the pieces connect

- Docker Desktop uses WSL 2 to run the Linux PostgreSQL container. Compose describes its port, credentials, healthcheck, and persistent volume.
- PostgreSQL stores tables and enforces relationships and constraints. The volume preserves data when the container stops.
- SQLAlchemy maps Python model classes in `app/models/` to tables and connects through the Psycopg driver. Models alone do not create the tables.
- Alembic applies versioned schema changes from `alembic/versions/`. `alembic_version` records the applied revision. `alembic/script.py.mako` is the template for future migrations.
- Uvicorn serves the FastAPI application in `app/main.py`. The current information endpoint does not query the database; database connectivity is checked separately.
- DBeaver connects directly to PostgreSQL using its JDBC driver. The frontend is not yet connected to this backend.

## Verify the foundation

From `backend/`, with PostgreSQL running:

```powershell
.\.venv\Scripts\python.exe -m pip check
.\.venv\Scripts\python.exe -m compileall -q app alembic
.\.venv\Scripts\python.exe -m alembic current
.\.venv\Scripts\python.exe -m alembic check
```

These commands check installed dependency compatibility, Python syntax, the applied migration revision, and model/schema agreement. Expected revision: `0001_initial_schema (head)`; expected schema result: `No new upgrade operations detected.` They do not insert application data. `compileall` creates ignored bytecode cache files. From the repository root, `docker compose ps` should show PostgreSQL as healthy; `docker compose config --quiet` validates Compose without starting services.

Task 3.2 verification on 2026-12-01: package compatibility, syntax, Compose validation/health, migration application, model/schema agreement, SQLAlchemy relationship configuration, and actual HTTP responses at `/api/v1`, `/docs`, and `/openapi.json` passed. Final review reconfirmed all 14 application tables were empty, primary keys were present, and foreign-key/check-constraint counts matched the models. The Alembic revision template rendered valid Python. HTTP checks were repeated against a fresh temporary API process, which was stopped afterward. The broader pytest/CI setup, business endpoints, and reliability middleware are separate tasks.

## Inspect PostgreSQL with DBeaver

Create a connection through **Database > New Database Connection**, choose **PostgreSQL**, then enter:

| Field | Local value |
|---|---|
| Host | `127.0.0.1` |
| Port | `5432` |
| Database | `wiel` |
| Username | `wiel` |
| Password | `local-dev-only` |

Select **Test Connection**. If prompted, download the PostgreSQL driver (the component DBeaver needs to communicate with PostgreSQL). Once successful, select **Finish**. See the [official connection guide](https://dbeaver.com/docs/dbeaver/Create-Connection/).

Expand the connection, the `wiel` database if shown, then **Schemas > public > Tables**. Expect 14 application tables plus `alembic_version`. Open `products`: its columns describe one product, and each future row will represent one product. `id` is the primary key (its unique identifier); `category_id` is a foreign key linking to `categories.id`. `price_cents` stores whole minor currency units to avoid floating-point rounding; `NULL` means a value is absent. The Data tab should currently be empty. `alembic_version` has one technical row recording the migration revision.

The initial migration creates only the schema; task 3.2 does not insert scraped or invented business data. The local schema has also been inspected successfully through DBeaver, including its relationship diagrams.

The database tables are empty until task 3.3 imports the approved scraped data. Never use `docker compose down -v` unless you intend to delete the local database volume.
