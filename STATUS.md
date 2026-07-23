# STATUS - what's real vs. scaffolded

This document exists because the original brief asks for a lot ("production-ready",
"supports millions of users", full native iOS/Android apps, a complete admin dashboard,
Kubernetes, CI/CD, full test suites) - more than can be built *and independently
verified end-to-end* in one sitting. Rather than claim everything is done, here is
exactly what was checked and how, so nothing here is taken on faith.

## ✅ Verified by actually running it

- **Backend (`backend/`)**: `npm install`, `npx tsc --noEmit` (clean), `npx nest build`
  (clean), `npx jest` (9 unit tests pass), `npx jest --config test/jest-e2e.json` (1 e2e
  test passes). All 5 disaster providers, auth (incl. the `/auth/social` Firebase-token
  verification path), users, locations, alerts, notifications (incl. retry sweep),
  admin stats, weather, and the AI assistant module compile and are wired into
  `app.module.ts`.
- **Admin dashboard (`admin-dashboard/`)**: `npm install` + `npm run build`
  (`tsc -b && vite build`) succeeds and produces a working static bundle.
- **Docker**: both `backend/Dockerfile` and `admin-dashboard/Dockerfile` are
  multi-stage and reference only dependencies that are actually declared in their
  respective `package.json` - not test-built here (no Docker daemon in this
  environment), but the underlying `npm run build` each one calls is verified above.

## ⚠️ Written carefully, not compiler-verified

- **Mobile app (`mobile/`)**: the Flutter SDK was not available in the environment this
  was built in, so none of the ~40 Dart files were run through `flutter analyze` or
  `flutter test`. They were written and manually re-checked for: correct import paths,
  API signatures matching the pinned package versions in `pubspec.yaml`
  (`go_router` 14.x `StatefulShellRoute`/`StatefulNavigationShell` API,
  `google_maps_flutter` 2.x `Marker`/`Circle` API, `vibration` 2.x nullable
  `hasVibrator()`, `share_plus` 9.x static `Share.share()`, Material icon names that
  actually exist in Flutter's `Icons` class - several icon names from the original
  concept, e.g. `Icons.volcano`/`Icons.flood`/`Icons.tornado`, do **not** exist in
  Flutter and were swapped for verified-real ones), and consistency between the Dart
  `DisasterType`/`RiskLevel` enums and the backend's TypeScript ones. **The first real
  compiler check for this code is the `flutter-ci.yml` GitHub Actions job**, or your own
  `flutter pub get && flutter analyze && flutter test` once you have the SDK. Treat it
  as a strong first draft, not a guarantee.
- **Native platform projects are not committed** (`mobile/android/`, `mobile/ios/`).
  Run `flutter create . --org com.sentinelearth --project-name sentinelearth` once
  (answer "no" to overwrite prompts for `lib/`/`pubspec.yaml`/`test/`) to generate them -
  this is standard practice (they're large, machine/SDK-version-specific, and normally
  regenerated rather than hand-edited), but it does mean the app has never been built to
  an APK/IPA in this session.

## 🚧 Deliberately deferred (documented, not silently missing)

- **Google/Apple native sign-in**: the backend endpoint (`POST /auth/social`, verified
  via `firebase-admin`) is real and wired up. The Flutter side has a placeholder button
  that explains what's missing rather than pretending to work - wiring `google_sign_in`/
  `sign_in_with_apple` to obtain the Firebase ID token needs a real Firebase project's
  config files, which can't be generated without one.
- **Firebase Cloud Messaging**: fully implemented on both ends (`FcmService` server-side,
  `PushNotificationService` + critical-alert Android channel client-side), but untestable
  without a real Firebase project - both sides degrade gracefully (log instead of throw)
  when credentials are absent, rather than crash.
- **Interactive map extras**: disaster markers + danger-radius circles are fully
  implemented (`DisasterMapScreen`). Safe shelters / hospitals / evacuation routes
  mentioned in the brief need a places/routing data source (e.g. Google Places,
  OpenStreetMap Overpass) that wasn't specified - not wired in yet.
- **Offline maps download**: not implemented - `google_maps_flutter` doesn't support
  offline tile caching out of the box; this needs either a different map SDK (Mapbox has
  first-class offline regions) or a custom tile-caching layer.
- **Emergency whistle sound**: the UI exists; playing an actual audio tone needs an
  audio-player package + a bundled asset, both left out to avoid shipping an unused
  dependency (see `EmergencyScreen`'s `_EmergencyWhistleSheet` comment).
- **Full i18n wiring**: all 7 languages have `.arb` files with a starter key set
  (`lib/l10n/`) and `l10n.yaml` is configured, but most UI strings are still hardcoded
  English - `AppLocalizations.of(context)!.xxx` needs to be threaded through each screen
  after running `flutter gen-l10n`.
- **App icons / splash screens / other binary assets**: none included (would need actual
  designed artwork); `pubspec.yaml` has no `assets:` section pending that.

## 🔭 Explicitly out of scope for "millions of users" at this stage

- No load testing was performed or claimed. The architecture notes in
  `docs/ARCHITECTURE.md` and the Kubernetes caveat in `docs/DEPLOYMENT.md` (ingestion
  cron duplicating across replicas) call out the specific changes (PostGIS, a real job
  queue, moving ingestion to a dedicated single-replica worker) needed before scaling
  API replicas horizontally is safe.
- CI (`backend-ci.yml`) builds and tests the backend but does not push images to a
  registry - add a `docker/build-push-action` step with your registry credentials to
  close that loop.
- Database migrations aren't generated/committed; `synchronize: true` is used in dev.
  Generate real migrations before any production deploy (see `docs/DEPLOYMENT.md` §4).

## Security posture

Implemented: bcrypt password hashing, JWT access/refresh tokens, `helmet`, CORS
allowlist, `class-validator` input validation with `whitelist: true` (rejects unknown
fields), per-route rate limiting (`@nestjs/throttler`, tighter limits on
auth/AI endpoints), role-gated admin routes, secrets read from environment only (never
hardcoded), Firebase ID tokens verified server-side (never trusting a client-asserted
identity). Not implemented/audited here: a dedicated OWASP Mobile Top 10 pass on the
Flutter app (certificate pinning, root/jailbreak detection), a dependency vulnerability
scan (`npm audit`/`flutter pub outdated` weren't run as part of this build), and
penetration testing - flagging these explicitly rather than claiming a security review
that didn't happen.
