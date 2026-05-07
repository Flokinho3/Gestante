const { app, BrowserWindow, dialog } = require('electron');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const net = require('net');

let mainWindow;
let backendProcess = null;
let backendStartedByElectron = false;
const BACKEND_HOST = '127.0.0.1';
const BACKEND_PORT = 8000;

function isPortOpen(port, host = '127.0.0.1') {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(800);

    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('timeout', () => {
      socket.destroy();
      resolve(false);
    });
    socket.once('error', () => {
      resolve(false);
    });

    socket.connect(port, host);
  });
}

async function waitForBackend(maxTries = 30, delayMs = 300) {
  for (let i = 0; i < maxTries; i++) {
    // eslint-disable-next-line no-await-in-loop
    if (await isPortOpen(BACKEND_PORT, BACKEND_HOST)) return true;
    // eslint-disable-next-line no-await-in-loop
    await new Promise((r) => setTimeout(r, delayMs));
  }
  return false;
}

function resolvePythonCandidates(projectRoot) {
  if (process.platform === 'win32') {
    return [
      { cmd: path.join(projectRoot, '.venv', 'Scripts', 'python.exe'), args: [] },
      { cmd: 'python', args: [] },
      { cmd: 'py', args: ['-3'] },
    ];
  }

  return [
    { cmd: path.join(projectRoot, '.venv', 'bin', 'python'), args: [] },
    { cmd: 'python3', args: [] },
    { cmd: 'python', args: [] },
  ];
}

async function startBackendWithCandidate(projectRoot, candidate) {
  const backendArgs = ['-m', 'uvicorn', 'backend.main:app', '--host', BACKEND_HOST, '--port', String(BACKEND_PORT)];
  backendProcess = spawn(candidate.cmd, [...candidate.args, ...backendArgs], {
    cwd: projectRoot,
    stdio: 'ignore',
    detached: false,
  });
  backendStartedByElectron = true;

  const ready = await waitForBackend(12, 250);
  if (ready) return true;

  if (backendProcess && !backendProcess.killed) {
    backendProcess.kill('SIGTERM');
  }
  backendProcess = null;
  backendStartedByElectron = false;
  return false;
}

async function ensureBackendRunning() {
  const alreadyRunning = await isPortOpen(BACKEND_PORT, BACKEND_HOST);
  if (alreadyRunning) return;

  const projectRoot = path.join(__dirname, '..');
  const candidates = resolvePythonCandidates(projectRoot);

  for (const candidate of candidates) {
    if (candidate.cmd.includes(path.sep) && !fs.existsSync(candidate.cmd)) {
      continue;
    }
    // eslint-disable-next-line no-await-in-loop
    const ok = await startBackendWithCandidate(projectRoot, candidate);
    if (ok) return;
  }

  throw new Error('Falha ao iniciar backend. Instale Python 3 no Windows ou inclua um runtime Python no pacote.');
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    },
    show: false
  });

  const isDev = process.argv.includes('--dev');

  if (isDev) {
    mainWindow.loadURL(`http://${BACKEND_HOST}:${BACKEND_PORT}`);
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadURL(`http://${BACKEND_HOST}:${BACKEND_PORT}`);
  }

  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.on('closed', () => { mainWindow = null; });
}

app.whenReady().then(async () => {
  try {
    await ensureBackendRunning();
    createWindow();
  } catch (err) {
    dialog.showErrorBox(
      'Erro ao iniciar aplicação',
      `${err.message}\n\nDica: no Windows, instale Python 3 e tente novamente.`
    );
    app.quit();
  }
});

app.on('window-all-closed', () => {
  if (backendStartedByElectron && backendProcess && !backendProcess.killed) {
    backendProcess.kill('SIGTERM');
  }
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});