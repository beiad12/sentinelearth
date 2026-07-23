const { app, BrowserWindow, shell, dialog } = require('electron');
const { fork } = require('child_process');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const http = require('http');

const BACKEND_PORT = 3000;
const HEALTH_URL = `http://127.0.0.1:${BACKEND_PORT}/api/v1/health`;

let backendProcess = null;
let mainWindow = null;

/** In dev this is the repo checkout; when packaged, extraResources land under resourcesPath. */
function resourcePath(...segments) {
  const base = app.isPackaged ? process.resourcesPath : path.join(__dirname, '..');
  return path.join(base, ...segments);
}

/** Persists a random JWT secret pair across launches, generated once on first run. */
function loadOrCreateSecrets() {
  const secretsPath = path.join(app.getPath('userData'), 'secrets.json');
  if (fs.existsSync(secretsPath)) {
    return JSON.parse(fs.readFileSync(secretsPath, 'utf8'));
  }
  const secrets = {
    accessSecret: crypto.randomBytes(32).toString('hex'),
    refreshSecret: crypto.randomBytes(32).toString('hex'),
  };
  fs.mkdirSync(path.dirname(secretsPath), { recursive: true });
  fs.writeFileSync(secretsPath, JSON.stringify(secrets, null, 2), { mode: 0o600 });
  return secrets;
}

function startBackend() {
  const secrets = loadOrCreateSecrets();
  const sqlitePath = path.join(app.getPath('userData'), 'sentinelearth.sqlite');
  const backendMain = resourcePath('backend', 'dist', 'main.js');

  backendProcess = fork(backendMain, [], {
    cwd: resourcePath('backend'),
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: '1', // run the Electron binary as plain Node for this child process
      NODE_ENV: 'production',
      DB_TYPE: 'sqlite',
      DB_SQLITE_PATH: sqlitePath,
      PORT: String(BACKEND_PORT),
      JWT_ACCESS_SECRET: secrets.accessSecret,
      JWT_REFRESH_SECRET: secrets.refreshSecret,
      // No REDIS_HOST - runs with the in-memory cache. No CORS_ORIGINS - reflects the
      // file:// origin the dashboard loads from.
    },
    silent: false,
  });

  backendProcess.on('exit', (code) => {
    if (code !== 0 && code !== null) {
      dialog.showErrorBox('SentinelEarth', `The backend process exited unexpectedly (code ${code}). The app will close.`);
      app.quit();
    }
  });
}

function waitForBackend(timeoutMs = 30_000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      http
        .get(HEALTH_URL, (res) => {
          if (res.statusCode === 200) return resolve();
          retry();
        })
        .on('error', retry);
    };
    const retry = () => {
      if (Date.now() - start > timeoutMs) {
        reject(new Error('Backend did not become healthy in time'));
        return;
      }
      setTimeout(attempt, 300);
    };
    attempt();
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    title: 'SentinelEarth',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // Open external links (e.g. "view official source") in the OS browser, not inside the app window.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.loadFile(resourcePath('admin-dashboard', 'dist', 'index.html'));
}

app.whenReady().then(async () => {
  startBackend();
  try {
    await waitForBackend();
  } catch (err) {
    dialog.showErrorBox('SentinelEarth', `Could not start the backend: ${err.message}`);
    app.quit();
    return;
  }
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', () => {
  if (backendProcess && !backendProcess.killed) {
    backendProcess.kill();
  }
});
