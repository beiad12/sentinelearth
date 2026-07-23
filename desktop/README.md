# SentinelEarth Desktop

A double-clickable Windows program that wraps the backend + admin dashboard together -
no Docker, no Node.js install, no terminal commands for the end user. It's the control
panel: view/manage active disasters, users, notification logs, and system health from
the backend. (There's no live Android/iOS app installed anywhere yet - the mobile app
hasn't been built/published - so there's nothing on a phone to "control" yet; see
`../STATUS.md`.)

## How it works

`main.js` (Electron's main process):

1. Generates (once) and persists a local JWT signing secret in the OS's per-user app
   data folder.
2. Forks the compiled backend (`backend/dist/main.js`) as a child process, in **SQLite
   mode** (`DB_TYPE=sqlite`) - one local database file, no Postgres/Redis to install or
   run. The child process is a plain Node process (`ELECTRON_RUN_AS_NODE=1`), not a
   second Electron instance.
3. Waits for `GET /api/v1/health` to return 200.
4. Opens a window loading the built admin dashboard (`admin-dashboard/dist/index.html`
   via `file://`), which talks to the backend over `http://localhost:3000/api/v1` exactly
   like it does in the Docker setup.

On first launch, since the SQLite database starts empty, the backend auto-creates one
admin account with a random password (see `backend/src/modules/auth/first-run-bootstrap.service.ts`)
and writes it to `FIRST-RUN-ADMIN-CREDENTIALS.txt` next to the database file (also logged
to the console). Sign in with those, then change the password from Settings.

## Building the Windows installer

You need Node.js only on the **build machine** (not on the end user's PC - the packaged
`.exe` is self-contained). From the repo root:

```bash
cd backend && npm ci && npm run build && cd ..
cd admin-dashboard && npm ci && npm run build && cd ..
cd desktop && npm ci && npm run dist
```

`npm run dist` (electron-builder) produces both an NSIS installer and a portable `.exe`
under `desktop/release/`. electron-builder automatically rebuilds `better-sqlite3` (a
native module) against Electron's own Node ABI as part of this step - that's a real,
somewhat slow step the first time (it compiles/downloads a prebuilt binary), not a hang.

This wasn't run to completion in the environment this project was built in (no Windows
machine / GUI available there) - see `../STATUS.md`. The `.github/workflows/desktop-ci.yml`
workflow builds it for real on a `windows-latest` GitHub Actions runner and uploads the
installer as a workflow artifact.

## Dev mode (without packaging)

```bash
cd backend && npm run build && cd ..
cd admin-dashboard && npm run build && cd ..
cd desktop && npm install && npm start
```
