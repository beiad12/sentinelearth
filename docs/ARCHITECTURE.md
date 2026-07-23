# Architecture

## System overview

```mermaid
flowchart LR
    subgraph Official Sources
        USGS[USGS Earthquakes]
        EMSC[EMSC Seismicity]
        NWS[NOAA / NWS Alerts]
        GDACS[GDACS Multi-hazard]
        FIRMS[NASA FIRMS Wildfires]
        OWM[OpenWeather]
    end

    subgraph Backend [NestJS Backend]
        Ingest[Disaster Ingestion Scheduler\n(cron, every minute)]
        Providers[5 Provider Adapters]
        DisastersSvc[DisastersService\n(normalize + upsert)]
        AlertsSvc[AlertsService\n(proximity match + ETA)]
        NotifSvc[NotificationsService\n(queue, retry)]
        FCM[FcmService]
        AI[AiService\n(grounded assistant)]
        API[REST API]
        DB[(PostgreSQL)]
        Cache[(Redis)]
    end

    Mobile[Flutter Mobile App]
    Admin[Admin Dashboard]

    USGS & EMSC & NWS & GDACS & FIRMS --> Providers --> Ingest --> DisastersSvc --> DB
    DisastersSvc -- new events --> AlertsSvc --> NotifSvc --> FCM --> Mobile
    OWM --> API
    DB --> API
    API <-- reads/writes --> Cache
    API --> Mobile
    API --> Admin
    Mobile --> AI --> DisastersSvc
```

## Layered design

Three independently-replaceable layers, matching the brief's "swap YOLO for MobileNet"
philosophy applied to a disaster-alerting domain:

1. **Data layer (`disasters/providers/`)** - one adapter per official source, each
   implementing `DisasterProvider.fetchEvents(): Promise<NormalizedDisasterEvent[]>`.
   Adding a new source (e.g. a national met service) means writing one new provider class
   and registering it in `DisastersModule` - nothing else changes.
2. **Domain layer (`disasters/`, `alerts/`, `notifications/`)** - normalizes provider
   output into a single `Disaster` entity, matches it against subscribed/nearby users, and
   dispatches notifications. This is the only layer that understands "what to do" with a
   hazard.
3. **Delivery layer (`mobile/`, `admin-dashboard/`, REST `API`)** - pure consumers of the
   domain layer's REST API; neither knows anything about USGS/GDACS/etc. directly.

## Alert dispatch sequence

```mermaid
sequenceDiagram
    participant Cron as Ingestion Scheduler
    participant Prov as Provider (e.g. USGS)
    participant DB as DisastersService
    participant Alerts as AlertsService
    participant Users as UsersService
    participant Notif as NotificationsService
    participant FCM as Firebase Cloud Messaging
    participant App as Mobile App

    Cron->>Prov: fetchEvents()
    Prov-->>Cron: NormalizedDisasterEvent[]
    Cron->>DB: upsertEvents(events)
    DB-->>Cron: newly-created Disaster[]
    Cron->>Alerts: dispatchForNewDisasters(new)
    Alerts->>Users: findAlertCandidates(type)
    Users-->>Alerts: subscribed users w/ last known location
    Alerts->>Alerts: filter by distanceKm <= user.notificationRadiusKm
    Alerts->>Notif: queue(userId, title, body, critical)
    Notif->>FCM: send(token, payload)
    FCM-->>App: push notification (critical alerts request DND override)
    Notif-->>Notif: on failure, mark RETRYING for the next sweep (offline queue)
```

## Why polling, not webhooks

None of USGS, EMSC, NWS, GDACS, or NASA FIRMS offer push delivery to third-party
consumers - polling their public feeds on a short interval (every minute for disasters,
via `@nestjs/schedule`) is the standard integration pattern other disaster-alert
consumers of these feeds use. A production deployment tunes the interval per source
(e.g. NWS could poll more aggressively than FIRMS, which only updates a few times/day)
via `DisasterIngestionScheduler`.

## Concurrency & scale notes

- Ingestion, alert matching, and notification delivery all run inside the same NestJS
  process's cron jobs today. At real scale, the intended split is: ingestion workers ->
  a message queue (e.g. BullMQ on the existing Redis) -> a pool of notification-dispatch
  workers, so a slow FCM batch never delays the next ingestion tick. The `DisastersService`
  / `AlertsService` / `NotificationsService` boundaries were drawn so that split is a
  deployment change, not a rewrite.
- `GET /disasters` is cached in Redis for 15s (`@nestjs/cache-manager`, keyed by full
  query string) since ingestion itself only runs once/minute - this absorbs bursty client
  polling without serving meaningfully stale data.
- Rate limiting (`@nestjs/throttler`) protects auth and AI-assistant endpoints from abuse.

## Mobile app architecture

Flutter, Clean Architecture + MVVM-ish via Riverpod, one folder per feature:

```
lib/features/<feature>/
├── data/          # Repository: talks to the REST API via a shared Dio client
├── domain/        # Plain Dart models, no Flutter/network imports
├── application/   # Riverpod StateNotifier "controllers" - the MVVM ViewModel layer
└── presentation/  # Widgets/screens - read state, call controller methods
```

`core/` holds cross-cutting concerns (DI via Riverpod providers, theming, routing via
go_router, the Dio-based API client with token refresh, location services) that every
feature depends on but that don't belong to any one feature.

See [`../mobile/README.md`](../mobile/README.md) for the mobile-specific setup steps and
[`../STATUS.md`](../STATUS.md) for what's been verified.
