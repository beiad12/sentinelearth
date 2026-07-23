# Database Schema

PostgreSQL, managed via TypeORM entities under `backend/src/modules/*/entities/`.
In development, `synchronize: true` keeps the schema in sync automatically
(`app.module.ts`); in production, generate and run migrations instead:

```bash
cd backend
npm run migration:generate -- src/database/migrations/InitialSchema
npm run migration:run
```

## Entity-relationship overview

```mermaid
erDiagram
    USERS ||--o{ FAVORITE_LOCATIONS : "saves"
    USERS ||--o{ NOTIFICATION_LOGS : "receives"
    DISASTERS ||--o{ NOTIFICATION_LOGS : "triggers"

    USERS {
        uuid id PK
        varchar email UK "nullable - anonymous accounts have none"
        varchar passwordHash "select:false"
        varchar displayName
        enum authProvider "email|google|apple|anonymous"
        varchar providerSubject UK "Firebase uid for social login"
        enum role "user|admin"
        varchar fcmToken
        simple_array subscribedDisasterTypes
        int notificationRadiusKm
        boolean notificationsEnabled
        varchar language
        varchar themePreference "light|dark|system"
        double lastLat
        double lastLng
        timestamptz lastLocationAt
        simple_json emergencyContacts
        timestamptz createdAt
        timestamptz updatedAt
    }

    FAVORITE_LOCATIONS {
        uuid id PK
        uuid userId FK
        varchar label
        double lat
        double lng
        int radiusKm
        timestamptz createdAt
    }

    DISASTERS {
        uuid id PK
        enum source "usgs|emsc|nws|gdacs|nasa_firms"
        varchar externalId "unique with source"
        enum type "12 hazard types"
        varchar title
        text description
        enum riskLevel "green|yellow|orange|red"
        double magnitude
        double lat
        double lng
        double radiusKm
        varchar country
        varchar region
        varchar sourceUrl
        timestamptz eventTime
        timestamptz expiresAt
        boolean isActive
        jsonb metadata
        timestamptz createdAt
        timestamptz updatedAt
    }

    NOTIFICATION_LOGS {
        uuid id PK
        uuid userId FK
        uuid disasterId FK "nullable"
        varchar title
        text body
        boolean critical
        enum status "queued|sent|failed|retrying"
        int attempts
        text lastError
        timestamptz sentAt
        timestamptz createdAt
        timestamptz updatedAt
    }
```

## Notable indexes

- `disasters (source, externalId)` - unique; this is the upsert key ingestion uses to
  dedupe the same event across polling ticks.
- `disasters (type, isActive)` - the hot path for `GET /disasters` filtering.
- `disasters (lat)`, `disasters (lng)` - proximity queries currently filter in
  application code after a bounded DB fetch (haversine isn't index-friendly without
  PostGIS); see "Scaling the schema" below.
- `users (email)`, `users (providerSubject)` - unique, partial (`WHERE ... IS NOT NULL`)
  since anonymous users have neither.
- `notification_logs (userId)`, `notification_logs (disasterId)`, `notification_logs (status)`.

## Scaling the schema

At the "millions of users" scale mentioned in the brief, two schema changes are the
natural next step (not implemented here, to keep the schema plain SQL/TypeORM without a
hard PostGIS dependency for a first pass):

1. Add the **PostGIS** extension and a `geography(Point)` column on `disasters` (and
   `users.lastLocation`), replacing the in-app haversine filtering in
   `DisastersService.findActive` with a `ST_DWithin` index-accelerated query.
2. Partition `notification_logs` by month (`createdAt`) once retention policy is defined -
   it's the highest-write-volume table by far.
