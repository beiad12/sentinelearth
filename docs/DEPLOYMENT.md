# Deployment Guide

## 0. Desktop app (no server, no Docker)

For a single admin running the dashboard on their own PC, `desktop/` packages the
backend (SQLite - no Postgres/Redis to run) and the dashboard into one Windows program.
See [`../desktop/README.md`](../desktop/README.md). This is a different deployment shape
from everything below - no shared server, one local user, one local database file - and
isn't meant to scale past that.

## 1. Local development

```bash
cp backend/.env.example backend/.env
cp admin-dashboard/.env.example admin-dashboard/.env
docker compose up --build
```

Runs Postgres, Redis, the backend (`:3000`), and the admin dashboard (`:5173`). The
mobile app talks to the backend directly - see `mobile/README.md`.

## 2. Docker Compose (single-host production)

`docker-compose.yml` at the repo root is production-shaped (multi-stage Dockerfiles,
non-root users, health checks) but assumes a single host. For anything beyond a small
deployment, go to Kubernetes (below).

```bash
docker compose -f docker-compose.yml up -d --build
```

Point a reverse proxy (Caddy, Traefik, nginx) with TLS termination at the `backend` and
`admin-dashboard` containers' ports.

## 3. Kubernetes

Manifests live in `k8s/`, numbered for apply order:

```bash
kubectl apply -f k8s/00-namespace.yaml
kubectl apply -f k8s/10-configmap.yaml

# Fill in real secrets first - see the comment at the top of the file.
cp k8s/11-secret.example.yaml k8s/11-secret.yaml
$EDITOR k8s/11-secret.yaml
kubectl apply -f k8s/11-secret.yaml

# Dev/staging only - use managed Postgres/Redis in production instead.
kubectl apply -f k8s/20-postgres.yaml
kubectl apply -f k8s/21-redis.yaml

kubectl apply -f k8s/30-backend.yaml
kubectl apply -f k8s/31-admin-dashboard.yaml
kubectl apply -f k8s/40-ingress.yaml
```

Notes:

- `k8s/30-backend.yaml` references `ghcr.io/your-org/sentinelearth-backend:latest` -
  build and push real images first (the CI workflow in
  `.github/workflows/backend-ci.yml` builds and tests but does not push; wire in a
  `docker/build-push-action` step with your registry credentials to complete that).
- The backend `Deployment` starts at 3 replicas with an `HorizontalPodAutoscaler` (3-20,
  70% CPU target) - each replica runs its own `DisasterIngestionScheduler` cron, so at
  >1 replica **you will get duplicate ingestion polls**. For real multi-replica
  deployment, move ingestion to a single dedicated worker Deployment (replicas: 1, or
  guarded by a distributed lock via Redis) separate from the API-serving replicas. This
  is flagged here deliberately rather than silently shipped as "scale-ready."
- `40-ingress.yaml` assumes `ingress-nginx` + `cert-manager` are already installed;
  swap for your cluster's actual ingress controller/TLS setup.

## 4. Database migrations

Development uses `synchronize: true` (auto-sync schema from entities). For any real
deployment, switch to migrations:

```bash
cd backend
npm run migration:generate -- src/database/migrations/InitialSchema
npm run migration:run
```

Run `migration:run` as a Kubernetes `Job` (or CI step) before rolling out a new backend
image that depends on a schema change - not from inside the app's own startup, to avoid
N replicas racing to apply the same migration.

## 5. Mobile app release

See `mobile/README.md` for the one-time `flutter create .` / Firebase / Google Maps
setup this repo intentionally leaves to be generated locally. Once that's done:

```bash
flutter build appbundle --release --dart-define=API_BASE_URL=https://api.sentinelearth.example.com/api/v1
flutter build ipa --release --dart-define=API_BASE_URL=https://api.sentinelearth.example.com/api/v1
```

## 6. CI/CD

`.github/workflows/` runs on every push/PR: backend lint + unit + e2e tests + build,
admin dashboard build, and Flutter analyze/test/build (the Flutter job runs on a GitHub
Actions macOS/Linux runner where the Flutter SDK is actually available, which is also
the first real compile check this codebase gets - see `STATUS.md`).

## Required environment variables / credentials checklist

| Variable | Where | Required for |
|---|---|---|
| `DB_*` | backend | Always |
| `REDIS_*` | backend | Always (response caching) |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | backend | Always - generate with `openssl rand -base64 32` |
| `OPENWEATHER_API_KEY` | backend | Dashboard weather widget |
| `NASA_FIRMS_MAP_KEY` | backend | Wildfire layer (free key from firms.modaps.eosdis.nasa.gov) |
| `ANTHROPIC_API_KEY` | backend | Conversational AI assistant (falls back to static templates without it) |
| `FIREBASE_PROJECT_ID/CLIENT_EMAIL/PRIVATE_KEY` | backend | Push notifications + verifying Google/Apple sign-in |
| Firebase project + `google-services.json`/`GoogleService-Info.plist` | mobile | Push notifications, Google/Apple sign-in |
| Google Maps API key | mobile | The interactive map |
