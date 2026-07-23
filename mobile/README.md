# SentinelEarth - Mobile App (Flutter)

Clean-architecture Flutter/Riverpod app: `core/` (config, theming, networking, routing,
DI) + `features/<feature>/{data,domain,application,presentation}`. Talks to the
NestJS backend in `../backend`.

## First-time setup (required before this builds)

This source tree was written by hand without a Flutter SDK available to compile it, so a
few one-time steps are needed before it runs - see `../STATUS.md` for the full picture of
what's verified vs. not.

1. **Generate native platform projects** (this repo intentionally does not commit the
   generated `android/`, `ios/` folders - they're large, environment-specific, and normally
   machine-generated):
   ```bash
   flutter create . --org com.sentinelearth --project-name sentinelearth
   ```
   Answer "no" if prompted about overwriting `lib/`, `pubspec.yaml`, `test/`, `.gitignore`.

2. **Install dependencies and generate localizations:**
   ```bash
   flutter pub get   # also runs `flutter gen-l10n` via l10n.yaml (generate: true)
   ```

3. **Wire `AppLocalizations`** (only the plumbing is scaffolded - see `lib/app.dart`):
   add `AppLocalizations.delegate` to `localizationsDelegates` and start replacing
   hardcoded strings with `AppLocalizations.of(context)!.xxx`.

4. **Firebase project** (for push notifications + Google/Apple sign-in):
   - Create a project at https://console.firebase.google.com
   - Run `flutterfire configure` (from the `flutterfire_cli` package) to generate
     `lib/firebase_options.dart`, `android/app/google-services.json`, and
     `ios/Runner/GoogleService-Info.plist`.
   - Pass `options: DefaultFirebaseOptions.currentPlatform` to `Firebase.initializeApp()`
     in `lib/main.dart`.

5. **Google Maps API key:**
   ```bash
   flutter run --dart-define=GOOGLE_MAPS_API_KEY=your_key --dart-define=API_BASE_URL=http://<your-pc-lan-ip>:3000/api/v1
   ```
   Also add the key natively per the `google_maps_flutter` setup docs (AndroidManifest
   `meta-data` tag / iOS `AppDelegate.swift`).

6. **Point the app at your backend:** `--dart-define=API_BASE_URL=...` (defaults to the
   Android emulator's loopback to `localhost:3000`, i.e. `10.0.2.2`).

## Running

```bash
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:3000/api/v1
```

## Testing

```bash
flutter test
```

Two starter suites are included: `test/disaster_type_test.dart` (pure Dart mapping
logic) and `test/risk_indicator_test.dart` (a widget test).

## What's implemented vs. deferred

See `../STATUS.md` for the authoritative list. In short: all screens/state
management/API wiring described in the architecture are written; native platform
scaffolding, a real Firebase project, Google Maps billing key, and on-device testing are
the environment-specific pieces left for whoever runs this with a real Flutter SDK.
