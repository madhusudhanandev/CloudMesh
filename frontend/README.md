# CloudMesh frontend

React, TypeScript, and Vite frontend for the existing FastAPI API. The customer-facing workspace contains the dashboard and shared inventory flows. Low stock is derived from `VITE_LOW_STOCK_THRESHOLD` (default 10).

## Local development

Terminal 1, from repository root:

```sh
cd ~/cloudmesh
source .venv/bin/activate
# Confirm DATABASE_URL targets the intended local database and back it up first.
python -m app.migrations.add_user_role
export JWT_SECRET_KEY="$(python -c 'import secrets; print(secrets.token_urlsafe(32))')"
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The role migration is idempotent; it must be applied before starting the updated backend if the existing database has a legacy `users` table. See the migration section below and verify the database target before running it.

The backend now refuses the source-visible `change-me` JWT fallback. Use a newly generated local key for a development process; for replicas, inject the same strong secret into every backend process through the runtime secret mechanism. Do not put it in frontend variables. Replacing the old default signing key invalidates access tokens signed with it; users can sign in again without losing their accounts or inventory.

The backend's `GET /health` returns `{"status":"ok"}`. Auth routes are `/register`, `/login`, `/verify-otp`; JWT-protected inventory routes are `/inventory`.

Terminal 2:

```sh
cd ~/cloudmesh/frontend
# Create the local environment file only if one does not already exist.
test -f .env || cp .env.example .env
npm install
npm run dev
```

Open the URL Vite prints (normally <http://localhost:5173>). By default `/api` is proxied to `http://localhost:8000`; set `VITE_DEV_API_TARGET` to change the development proxy. Or set `VITE_API_BASE_URL` to a reachable API base URL (that API must permit the browser origin). Simulated OTP is printed in the backend terminal; no email/SMS is sent. Access tokens remain in JavaScript memory; a page refresh ends the session.

Run `npm run test`, `npm run typecheck`, and `npm run build` for frontend checks.

## Operations and monitoring status

Roles and server-side authorization are implemented. The Operations page is visible only after `/me` returns the database-backed `admin` role, and `/admin/operations` independently checks that role. The endpoint currently returns only the honest “Infrastructure monitoring is not configured yet” placeholder. No node, replica, latency, traffic, failure, or recovery measurements are available to the frontend.

To add monitoring in a later phase, instrument each API replica with request counters by replica and status plus latency histograms, collect pod readiness and node status from Kubernetes monitoring, and expose the data through a narrowly scoped admin-only backend API. Keep Kubernetes credentials on the server. The manifest's desired replica count and probes do not establish actual replica health or request distribution. `GET /` can return one request's `NODE_NAME`; it is not a health or balancing metric. `GET /health` only confirms the API process answered.

## Docker

Build with `docker build --build-arg VITE_API_BASE_URL=https://your-api.example.com -t cloudmesh-frontend .`. Vite variables are embedded at build time; changing a container environment variable does not update compiled assets. Empty API base uses same-origin `/api`, so configure a reverse proxy in deployment infrastructure to route `/api/*` to FastAPI. Nginx serves static assets with SPA fallback. No cluster deployment is performed.

## Roles and database migration

The backend role is authoritative. Public registration rejects unexpected fields (including `role`) and always stores `user`. After OTP, the frontend gets `/me` and renders Operations only for the returned database role. The server resolves that role from the user row on each request, so demotion takes effect immediately; `/admin/operations` returns only an authorization confirmation and the monitoring-not-configured placeholder. A browser role value cannot authorize backend requests.

This repository has no migration framework. Its configured local database currently falls back to SQLite at `./inventory.db` from the process working directory. Do not point these commands at a shared/production database without review and explicit approval. Before applying to a non-disposable database, take a verified backup and confirm `DATABASE_URL` targets the intended database. In the project virtual environment, from the repository root:

```sh
source .venv/bin/activate
python -m app.migrations.add_user_role
```

The idempotent migration adds only `users.role VARCHAR NOT NULL DEFAULT 'user'`; existing accounts keep their IDs, credentials, and data, and existing inventory rows are untouched. It was tested on a disposable SQLite database only. It has **not** been applied to the existing `inventory.db`. The backend now fails fast with the migration command if an old users table has not been migrated.

To promote a previously created account deliberately, first apply the migration, then run:

```sh
python -m app.provision_admin USERNAME
```

The command checks that the account exists and requires typing the exact username before changing only that account's role. It does not create accounts or choose an admin automatically. No account was promoted during this implementation.
