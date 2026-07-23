# SentinelEarth

A global natural disaster early-warning system: real-time alerts sourced only from
verified official organizations (USGS, EMSC, NOAA/NWS, GDACS, NASA FIRMS), never from
prediction. SentinelEarth tells you what **is** happening and what to do about it - it
never claims to forecast an earthquake before it occurs.

> **New here?** Read [`STATUS.md`](./STATUS.md) first - it's the honest, current picture
> of what's fully working end-to-end vs. scaffolded and pending real credentials/devices.

## What's in this repo

| Path | What it is | Stack |
|---|---|---|
| `backend/` | REST API: ingests the 5 disaster feeds, matches users to nearby hazards, dispatches push notifications, serves the mobile app + admin dashboard | NestJS, PostgreSQL (TypeORM), Redis, Firebase Admin |
| `mobile/` | The SentinelEarth app end users install | Flutter, Riverpod, Material 3 |
| `admin-dashboard/` | Internal ops dashboard: active disasters, user stats, notification logs, system health | React, Vite, TypeScript |
| `docs/` | Architecture, API reference, database schema, deployment guide | - |
| `k8s/` | Kubernetes manifests for the backend + admin dashboard | - |
| `.github/workflows/` | CI: lint/test/build for each app | GitHub Actions |

## Quick start (local, Docker)

**Windows:** requires [Docker Desktop](https://www.docker.com/products/docker-desktop/)
to be installed and running, then just double-click:

- `install.bat` - creates `backend\.env` and builds the containers (first time only)
- `run.bat` - starts everything (backend, admin dashboard, Postgres, Redis)
- `stop.bat` - stops it

**macOS/Linux:**

```bash
cp backend/.env.example backend/.env
# fill in at least one of: nothing required to boot (USGS/EMSC/GDACS/NWS need no key),
# but set OPENWEATHER_API_KEY / NASA_FIRMS_MAP_KEY / ANTHROPIC_API_KEY / Firebase creds
# for the weather widget, wildfire layer, AI assistant, and push notifications respectively.

docker compose up --build
```

- Backend API: http://localhost:3000/api/v1 (Swagger docs at `/api/v1/docs`)
- Admin dashboard: http://localhost:5173

For the mobile app, see [`mobile/README.md`](./mobile/README.md) - it needs a one-time
`flutter create .` to generate native platform projects (deliberately not committed) plus
a Firebase project and a Google Maps API key.

## Documentation

- [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) - system design, data flow, diagrams
- [`docs/API.md`](./docs/API.md) - REST API reference
- [`docs/DATABASE_SCHEMA.md`](./docs/DATABASE_SCHEMA.md) - PostgreSQL schema
- [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md) - Docker Compose and Kubernetes deployment
- [`STATUS.md`](./STATUS.md) - what's verified, what's scaffolded, what's left

## Design principle: verified data only

Every disaster shown in the app traces back to one of five official sources
(`backend/src/modules/disasters/providers/`). There is no ML/forecasting model in this
system, and the AI assistant (`backend/src/modules/ai/`) is explicitly instructed to
ground every answer in that same data and to say so plainly when nothing official is
active nearby, rather than speculate.
