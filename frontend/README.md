# CloudMesh frontend

React, TypeScript, and Vite frontend for the existing FastAPI API. The customer-facing workspace contains the dashboard and shared inventory flows. Low stock is derived from `VITE_LOW_STOCK_THRESHOLD` (default 10).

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
# Create the local environment file only if one does not already exist.
test -f .env || cp .env.example .env
npm install
npm run dev
```

Open the URL Vite prints (normally <http://localhost:5173>). By default `/api` is proxied to `http://localhost:8000`; set `VITE_DEV_API_TARGET` to change the development proxy. Or set `VITE_API_BASE_URL` to a reachable API base URL (that API must permit the browser origin). Simulated OTP is printed in the backend terminal; no email/SMS is sent. Access tokens remain in JavaScript memory; a page refresh ends the session.

Run `npm run test`, `npm run typecheck`, and `npm run build` for frontend checks.

## Admin access and monitoring prerequisites

Operations is intentionally absent from the frontend navigation and route table. The current backend has no trusted role in its user records, registration response, JWT, or authorization dependencies, so the frontend does not expose an admin experience. Hiding a page is not a security boundary; backend authorization is required before privileged monitoring endpoints or an admin UI can be enabled.

Backend work requiring approval before implementation:

1. Add a persisted role with a secure provisioning path (registration must not let a user select their own role). Include the authoritative role in the server-issued session or provide an authenticated identity endpoint.
2. Enforce admin authorization server-side on monitoring endpoints; frontend route checks alone are not security.
3. Instrument each API replica with request counters by replica and status, plus latency histograms, and collect them in a private Prometheus-compatible monitoring service. Provide a narrowly scoped admin API that queries those measurements.
4. Collect current pod readiness, node availability, and failure/recovery events from Kubernetes monitoring (for example, kube-state-metrics and cluster event/alert collection). Keep Kubernetes credentials and control-plane access on the server side.

The manifest's desired replica count and HTTP probes do not provide current replica state, traffic distribution, latency, failures, or recovery history. `GET /` can return the `NODE_NAME` for one request when that environment variable is set; it does not identify request totals or prove replica health or balancing. `GET /health` only confirms the API process answered. No live infrastructure or database telemetry is integrated, and no sample values are presented as live data.

## Docker

Build with `docker build --build-arg VITE_API_BASE_URL=https://your-api.example.com -t cloudmesh-frontend .`. Vite variables are embedded at build time; changing a container environment variable does not update compiled assets. Empty API base uses same-origin `/api`, so configure a reverse proxy in deployment infrastructure to route `/api/*` to FastAPI. Nginx serves static assets with SPA fallback. No cluster deployment is performed.
