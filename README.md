# CloudMesh

CloudMesh is an inventory management service, built as a two-person student project on hybrid cloud deployment. It has a FastAPI backend and a React frontend, and is packaged as Docker images. The team ran it on a small K3s cluster whose nodes are connected over Tailscale.

The inventory application is kept simple on purpose. Most of the work is in authentication, the database layer and running several replicas safely against one shared database.

## Status at a glance

| Area | Status |
|---|---|
| Registration, login (bcrypt + JWT), inventory CRUD | Implemented on `main` |
| PostgreSQL with connection pooling and multi-replica-safe startup | Implemented on `main` |
| Docker images for backend and frontend | Implemented on `main` |
| K3s manifests: 3 backend and 3 frontend replicas, Traefik ingress | Implemented on `main` |
| One-time-password (OTP) step at login | Simulated (code printed to the server console); **currently disabled** |
| Role-based access control (user / admin) | Implemented on the `feature/admin-roles` branch, **not merged** |
| Admin monitoring (metrics, pod and node health) | **Planned only**: see `frontend/README.md` |
| PostgreSQL deployment manifest, container registry, TLS | **Not in this repository** |

## Backend

```text
app/
├── main.py            app setup, schema initialisation, /, /health, /db-health
├── auth.py            bcrypt hashing, JWT issue/verify, simulated OTP store
├── database.py        SQLAlchemy engine and session; requires DATABASE_URL
├── models.py          User, InventoryItem
├── schemas.py         Pydantic request/response models
└── routes/
    ├── auth.py        POST /register, POST /login
    └── inventory.py   GET/POST /inventory, GET/PUT/DELETE /inventory/{id}
```

- **Endpoints:** `GET /` returns the name of the Kubernetes node that served the request (from `NODE_NAME`), which makes it easy to see load balancing across replicas. `GET /db-health` runs a test query and returns 503 without exposing connection details.
- **Validation:** Pydantic enforces a minimum password length, a valid email, a price above 0 and a quantity of 0 or more.

## Authentication and access control

**On `main`**

1. `POST /register` hashes the password with bcrypt and rejects duplicate usernames or emails.
2. `POST /login` checks the password and returns a JWT (HS256, 30-minute expiry by default).
3. All `/inventory` routes require `Authorization: Bearer <token>`.

The OTP step is a simulation: a 6-digit code with a 5-minute expiry, kept in memory and printed to the server console instead of being emailed or texted. Its code is still present but commented out, so login currently returns a token directly.

**On `feature/admin-roles` (not merged)**

- Adds a `role` column (`user` or `admin`). Registration always creates `user`, and the request schema rejects a client-supplied role.
- Looks up the user's role in the database on every request rather than trusting the token, so a demoted or deleted account loses access at once.
- Adds an idempotent migration (`python -m app.migrations.add_user_role`) and a confirmation-gated command to promote an existing account to admin.
- Refuses to start if `JWT_SECRET_KEY` is missing, is the default, or is shorter than 32 characters.
- Includes 7 unit tests for these rules.

This branch was created before the switch to PostgreSQL, so it needs rebasing onto `main` before it can be merged.

## Database

Two tables, defined in `app/models.py`:

| Table | Columns |
|---|---|
| `users` | `id`, `username` (unique), `email` (unique), `hashed_password` |
| `inventory_items` | `id`, `name`, `category`, `price`, `quantity` |

- PostgreSQL is required in normal operation; the app refuses to start without `DATABASE_URL`. SQLite is used only by the tests.
- The engine uses a connection pool (`pool_pre_ping`, size 10, overflow 20, recycle 300 s).
- When several replicas start together, each takes a PostgreSQL advisory lock before creating tables, so only one runs the schema DDL at a time. Startup retries the database connection for up to 60 seconds.
- `migrate_sqlite_to_pg.py` copies data from the earlier SQLite database into PostgreSQL, keeping the original IDs.

## Docker and deployment

- **Backend image:** `python:3.12-slim`, runs Uvicorn on port 8000.
- **Frontend image:** multi-stage build that compiles with Node 22 and serves with nginx; unknown routes fall back to `index.html` so client-side routing works.
- **Cluster (`cmesh.yaml`):**
  - a `cloudmesh` namespace and a Secret holding the database connection string;
  - backend and frontend Deployments with 3 replicas each, rolling updates, readiness and liveness probes, and pod anti-affinity that prefers spreading replicas across nodes;
  - Traefik Ingresses that route `/` to the frontend and `/api` to the backend, with a middleware that strips the `/api` prefix.
- **Rollout (`upd.sh`):** builds both images, imports them into K3s's containerd (there is no registry), applies the manifest and waits for the rollout. Worker nodes need the images copied to them by hand; the script explains how.
- **PostgreSQL** is expected at `postgres-service.cloudmesh.svc.cluster.local`, but its Deployment or StatefulSet is not in this repository.

## Running locally

```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env     # point DATABASE_URL at a local PostgreSQL; set JWT_SECRET_KEY
uvicorn app.main:app --reload
```

API docs are served at `http://localhost:8000/docs`. For the frontend, see [`frontend/README.md`](frontend/README.md).

**Tests**

```bash
python -m pytest tests/
```

`tests/test_backend.py` has 8 tests covering schema creation, the auth flow, inventory CRUD, two sessions sharing one database, error responses that don't leak secrets, and the SQLite-to-PostgreSQL migration. The frontend has a small Vitest suite for its API client.

## Contributions

| Member | Work |
|---|---|
| Madhusudhanan Balaji | Original backend: models, schemas, bcrypt and JWT authentication, simulated OTP, inventory CRUD, Dockerfile. First version of the frontend. Role-based access control on `feature/admin-roles` |
| Siddharth Arumugam | K3s manifests and rollout scripts, the move to PostgreSQL (pooling, advisory-lock startup, migration script), `/db-health`, the backend test suite, and the frontend refactor |

AI coding assistants were used during development.

## Known issues

- `cmesh.yaml` stores the database password in plain text inside the Secret manifest, and it is in the git history. Rotate it before any real use, and move secrets out of version control.
- On `main`, `JWT_SECRET_KEY` falls back to an insecure default if it is not set; the unmerged branch fixes this.
- The OTP step and the admin role are not active on `main`.
