# SentinelEarth

A global natural disaster early-warning system: real-time alerts sourced only from
verified official organizations (USGS, EMSC, NOAA/NWS, GDACS, NASA FIRMS), never from
prediction. SentinelEarth tells you what **is** happening and what to do about it - it
never claims to forecast an earthquake before it occurs.

## Status

See `STATUS.md` for the authoritative, up-to-date picture of what's verified end-to-end
vs. scaffolded and pending real credentials/devices - read that before assuming
something works. Short version: the backend and admin dashboard install, build, and
pass their tests; the Flutter mobile app was written carefully but has not been run
through a Flutter compiler in this environment (no SDK available) - the
`flutter-ci.yml` GitHub Actions job is its first real check.

## Project layout

```
smmprime/
├── CLAUDE.md
├── README.md                  # start here
├── STATUS.md                  # honest verified/scaffolded/deferred breakdown
├── docker-compose.yml          # local dev: postgres + redis + backend + admin dashboard
├── backend/                    # NestJS API
│   └── src/
│       ├── modules/
│       │   ├── auth/            # email/password + Google/Apple (Firebase-verified) + anonymous
│       │   ├── users/           # profile, preferences, device (FCM) registration
│       │   ├── locations/       # favorite locations
│       │   ├── disasters/       # entity + 5 live provider adapters + ingestion scheduler
│       │   │   └── providers/    # usgs, emsc, nws, gdacs, nasa_firms
│       │   ├── alerts/          # proximity matching, ETA estimates, dispatch
│       │   ├── notifications/   # FCM push + retry/offline queue
│       │   ├── weather/         # OpenWeather proxy for the dashboard widget
│       │   ├── ai/               # grounded AI safety assistant (Anthropic API + fallback)
│       │   ├── admin/            # stats/health endpoints for the admin dashboard
│       │   └── health/
│       └── common/               # guards, filters, decorators, geo utils, firebase-admin helper
├── mobile/                     # Flutter app (Riverpod, clean architecture, Material 3)
│   └── lib/
│       ├── core/                 # config, theming, networking, routing, DI, location, notifications
│       └── features/             # dashboard, map, alerts, disaster_guide, ai_assistant,
│                                  # emergency, settings, favorites, auth, disasters
├── admin-dashboard/            # React/Vite ops dashboard
├── docs/                        # ARCHITECTURE.md, API.md, DATABASE_SCHEMA.md, DEPLOYMENT.md
├── k8s/                          # Kubernetes manifests
└── .github/workflows/           # per-app CI (backend, admin-dashboard, flutter)
```

## Architecture

Three independently-replaceable layers - see `docs/ARCHITECTURE.md` for diagrams:

1. **Data layer** (`backend/src/modules/disasters/providers/`) - one adapter per official
   source (USGS, EMSC, NWS, GDACS, NASA FIRMS), each implementing
   `DisasterProvider.fetchEvents()`. Adding a new source means writing one new provider
   class and registering it in `DisastersModule`.
2. **Domain layer** (`disasters/`, `alerts/`, `notifications/`) - normalizes provider
   output into a single `Disaster` entity, matches it against subscribed/nearby users,
   and dispatches push notifications with retry.
3. **Delivery layer** (`mobile/`, `admin-dashboard/`, the REST API) - pure consumers of
   the domain layer's API; neither knows anything about USGS/GDACS/etc. directly.

## Data sources (all free, no key required unless noted)

- **USGS** - earthquakes (GeoJSON feed)
- **EMSC** - denser European/Mediterranean/global seismicity
- **NOAA/NWS** - active US CAP alerts (tornado, hurricane, flood, severe thunderstorm, etc.)
- **GDACS** - multi-hazard global alerts (earthquake, cyclone, flood, volcano, wildfire, tsunami)
- **NASA FIRMS** - wildfire hotspot detections, grid-clustered into events (needs a free `NASA_FIRMS_MAP_KEY`)
- **OpenWeather** - current conditions for the dashboard widget (needs `OPENWEATHER_API_KEY`)
- **Anthropic API** - powers the AI safety assistant, grounded in the active-disaster data
  above (needs `ANTHROPIC_API_KEY`; falls back to static safety-guide templates without it)

## Running

```bash
cp backend/.env.example backend/.env
docker compose up --build
```

- Backend: http://localhost:3000/api/v1 (Swagger at `/api/v1/docs`)
- Admin dashboard: http://localhost:5173
- Mobile: see `mobile/README.md` (needs a one-time `flutter create .` to generate
  native platform projects, which are deliberately not committed)

## Environment variables

See `backend/.env.example` for the full list. Nothing is required to boot the backend
(USGS/EMSC/NWS/GDACS need no key), but set `OPENWEATHER_API_KEY` / `NASA_FIRMS_MAP_KEY` /
`ANTHROPIC_API_KEY` / Firebase credentials to light up the weather widget, wildfire
layer, AI assistant, and push notifications respectively.

## Design principle: verified data only

Every disaster shown in the app traces back to one of the five official sources above.
There is no ML/forecasting model in this system, and the AI assistant is explicitly
instructed to ground every answer in that same data and say so plainly when nothing
official is active nearby, rather than speculate.

## Documentation

- `README.md` - quick start
- `docs/ARCHITECTURE.md` - system design, data flow, diagrams
- `docs/API.md` - REST API reference
- `docs/DATABASE_SCHEMA.md` - PostgreSQL schema
- `docs/DEPLOYMENT.md` - Docker Compose and Kubernetes deployment
- `STATUS.md` - what's verified, what's scaffolded, what's left
