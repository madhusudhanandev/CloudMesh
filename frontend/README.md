# CloudMesh frontend

React, TypeScript, and Vite frontend for the existing FastAPI API. Inventory metrics use API data. Low stock is derived from `VITE_LOW_STOCK_THRESHOLD` (default 10). Activity, account profile, node/cluster/database telemetry are not exposed by the backend and are not fabricated.

## Local development

Terminal 1, from repository root:

```sh
cd ~/cloudmesh
source .venv/bin/activate
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The backend's `GET /health` returns `{"status":"ok"}`. Auth routes are `/register`, `/login`, `/verify-otp`; JWT-protected inventory routes are `/inventory`.

Terminal 2:

```sh
cd ~/cloudmesh/frontend
cp .env.example .env
npm install
npm run dev
```

Open the URL Vite prints (normally <http://localhost:5173>). By default `/api` is proxied to `http://localhost:8000`; set `VITE_DEV_API_TARGET` to change the development proxy. Or set `VITE_API_BASE_URL` to a reachable API base URL (that API must permit the browser origin). Simulated OTP is printed in the backend terminal; no email/SMS is sent. Access tokens remain in JavaScript memory; a page refresh ends the session.

Run `npm run typecheck` and `npm run build` for frontend checks.

## Docker

Build with `docker build --build-arg VITE_API_BASE_URL=https://your-api.example.com -t cloudmesh-frontend .`. Vite variables are embedded at build time; changing a container environment variable does not update compiled assets. Empty API base uses same-origin `/api`, so configure a reverse proxy in deployment infrastructure to route `/api/*` to FastAPI. Nginx serves static assets with SPA fallback. No cluster deployment is performed.

## Backend limitations

Only inspected endpoints are called. Health means only `GET /health` responded. The backend has no profile, history, infrastructure telemetry, or CockroachDB status endpoints. The infrastructure page is explanatory content, not live telemetry.
