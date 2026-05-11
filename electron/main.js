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
    if (await isPortOpen(BACKEND_PORT, BACKEND_HOST)) return true;
    await new Promise((r) => setTimeout(r, delayMs));
  }
  return false;
}

function startBackend(projectRoot) {
  const backendMain = path.join(projectRoot, 'backend', 'main.js');

  // --- resolve the node binary -------------------------------------------------
  let nodeCmd = 'node';
  if (process.platform === 'win32') {
    // try node.exe first on Windows
    const candidates = ['node.exe', 'node'];
    for (const c of candidates) {
      try {
        const which = require('child_process').execSync(`where ${c}`, { stdio: 'pipe' }).toString().trim();
        if (which) { nodeCmd = c; break; }
      } catch { /* not found */ }
    }
  }

  backendProcess = spawn(nodeCmd, [backendMain], {
    cwd: projectRoot,
    stdio: ['ignore', 'pipe', 'pipe'],
    detached: false,
  });

  backendStartedByElectron = true;

  const stderrChunks = [];
  backendProcess.stderr.on('data', (chunk) => {
    stderrChunks.push(chunk.toString());
  });

  backendProcess.on('error', (err) => {
    console.error('Backend error:', err.message);
  });

  backendProcess.on('exit', (code) => {
    if (code !== 0 && backendStartedByElectron) {
      const stderr = stderrChunks.join('');
      console.error(`Backend exited with code ${code}:\n${stderr}`);
    }
  });
}

async function ensureBackendRunning() {
  const alreadyRunning = await isPortOpen(BACKEND_PORT, BACKEND_HOST);
  if (alreadyRunning) return;

  const projectRoot = path.join(__dirname, '..');
  startBackend(projectRoot);

  const ready = await waitForBackend(20, 250);
  if (ready) return;

  // give it one more try (some machines are slow)
  const ready2 = await waitForBackend(10, 500);
  if (ready2) return;

  // kill the hung process
  if (backendProcess && !backendProcess.killed) {
    backendProcess.kill('SIGTERM');
  }
  backendProcess = null;
  backendStartedByElectron = false;

  throw new Error(
    'Falha ao iniciar backend.\n' +
    'Verifique se o Node.js está instalado e tente novamente.\n' +
    'Para debug: execute "node backend/main.js" manualmente no terminal.'
  );
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    show: false,
    backgroundColor: '#f0f0f0',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const isDev = process.argv.includes('--dev');

  mainWindow.once('ready-to-show', () => {
    if (!mainWindow.isDestroyed()) {
      mainWindow.show();
    }
  });

  const appUrl = `http://${BACKEND_HOST}:${BACKEND_PORT}`;
  mainWindow.loadURL(appUrl).catch((err) => {
    dialog.showErrorBox(
      'Falha ao carregar interface',
      `Não foi possível abrir ${appUrl}.\n${err.message}`
    );
  });

  if (isDev) {
    mainWindow.webContents.openDevTools();
  }

  mainWindow.on('closed', () => { mainWindow = null; });
}

app.whenReady().then(async () => {
  try {
    await ensureBackendRunning();
    createWindow();
  } catch (err) {
    dialog.showErrorBox(
      'Erro ao iniciar aplicação',
      err.message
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
