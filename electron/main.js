const { app, BrowserWindow, dialog } = require('electron');
const { fork, execSync } = require('child_process');
const path = require('path');
const net = require('net');
const fs = require('fs');
const os = require('os');
const { loadOrCreateConfig, getDatabaseDir, getAppDataDir } = require('./userData');

let mainWindow;
let backendProcess = null;
const BACKEND_HOST = '127.0.0.1';
let backendPort = null;

const STATUS_MSGS = [
  'Inicializando módulos do sistema…',
  'Conectando ao banco de dados…',
  'Carregando configurações…',
  'Preparando interface clínica…',
  'Sincronizando dados…',
  'Verificando atualizações…',
  'Pronto!',
];

function loadingHtml() {
  const msgs = JSON.stringify(STATUS_MSGS);
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{
  min-height:100vh;display:flex;align-items:center;justify-content:center;
  background:linear-gradient(135deg,#fff0f3,#eef4ff);
  font-family:system-ui,-apple-system,sans-serif;
  overflow:hidden;
}
.card{
  text-align:center;padding:48px 56px;
  background:#fff;border-radius:24px;
  box-shadow:0 8px 32px rgba(242,78,120,.12);
  max-width:400px;
}
.logo{
  width:56px;height:56px;margin:0 auto 20px;
  background:linear-gradient(135deg,#ff7da0,#7aadfa);
  border-radius:16px;display:flex;align-items:center;justify-content:center;
  font-size:26px;color:#fff;
  animation:pulse 1.4s ease-in-out infinite;
}
@keyframes pulse{
  0%,100%{transform:scale(1);opacity:1}
  50%{transform:scale(1.08);opacity:.85}
}
h1{
  font-size:20px;font-weight:600;color:#2f2f3a;margin-bottom:4px;
  font-family:'Fraunces',Georgia,serif;
}
.sub{font-size:13px;color:#9b9ba8;margin-bottom:28px}
.bar{
  height:4px;background:#ffd6de;border-radius:99px;overflow:hidden;margin-bottom:20px;
}
.bar-fill{
  height:100%;width:30%;background:linear-gradient(90deg,#f24e78,#4a8ef5);
  border-radius:99px;
  animation:bar 2s ease-in-out infinite;
}
@keyframes bar{
  0%{transform:translateX(-100%)}
  100%{transform:translateX(400%)}
}
#status{
  font-size:13px;color:#6b6b7a;transition:opacity .25s;
  min-height:1.4em;
}
</style>
</head>
<body>
<div class="card">
  <div class="logo">🌸</div>
  <h1>GestanteSaúde</h1>
  <p class="sub">Painel Clínico</p>
  <div class="bar"><div class="bar-fill"></div></div>
  <div id="status">${STATUS_MSGS[0]}</div>
</div>
<script>
const msgs = ${msgs};
let i = 0;
setInterval(() => {
  i = (i + 1) % msgs.length;
  document.getElementById('status').textContent = msgs[i];
}, 1800);
<\/script>
</body>
</html>`;
}

function getProjectRoot() {
  if (app.isPackaged) {
    return process.resourcesPath;
  }
  return path.join(__dirname, '..');
}

function isPortOpen(port, host = '127.0.0.1') {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(800);
    socket.once('connect', () => { socket.destroy(); resolve(true); });
    socket.once('timeout', () => { socket.destroy(); resolve(false); });
    socket.once('error', () => { resolve(false); });
    socket.connect(port, host);
  });
}

async function waitForBackend(port, maxTries = 40, delayMs = 400) {
  for (let i = 0; i < maxTries; i++) {
    if (await isPortOpen(port, BACKEND_HOST)) return true;
    await new Promise((r) => setTimeout(r, delayMs));
  }
  return false;
}

function startBackend(port) {
  const projectRoot = getProjectRoot();
  const backendMain = path.join(projectRoot, 'backend', 'main.js');

  if (!fs.existsSync(backendMain)) {
    throw new Error(`Arquivo do backend não encontrado:\n${backendMain}`);
  }

  const dbDir = getDatabaseDir();
  const dbPath = path.join(dbDir, 'gestante.db');

  backendProcess = fork(backendMain, [], {
    cwd: projectRoot,
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: '1',
      PORT: String(port),
      GESTANTE_DATA_DIR: dbDir,
      DATABASE_URL: dbPath,
    },
    stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
  });

  backendProcess.stdout.on('data', (data) => {
    console.log(`[backend] ${data.toString().trim()}`);
  });

  backendProcess.stderr.on('data', (data) => {
    console.error(`[backend-err] ${data.toString().trim()}`);
  });

  backendProcess.on('error', (err) => {
    console.error('Erro ao iniciar processo do backend:', err.message);
  });

  backendProcess.on('exit', (code) => {
    if (code !== 0 && code !== null) {
      console.error(`Backend encerrou com código ${code}`);
    }
    backendProcess = null;
  });
}

async function ensureBackendRunning(port) {
  if (await isPortOpen(port, BACKEND_HOST)) return;

  startBackend(port);

  const ready = await waitForBackend(port, 40, 400);
  if (ready) return;

  if (backendProcess && !backendProcess.killed) {
    backendProcess.kill('SIGTERM');
  }
  backendProcess = null;

  throw new Error(
    `Falha ao iniciar o backend na porta ${port}.\n` +
    `O servidor não respondeu a tempo.\n` +
    `Tente excluir o arquivo "config.json" em:\n${getAppDataDir()}\n` +
    `e reabrir o aplicativo.`
  );
}

function createWindow(url) {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    show: false,
    backgroundColor: '#f7f0f4',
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

  mainWindow.loadURL(url).catch((err) => {
    dialog.showErrorBox(
      'Falha ao carregar interface',
      `Não foi possível abrir ${url}.\n${err.message}`
    );
  });

  if (isDev) {
    mainWindow.webContents.openDevTools();
  }

  mainWindow.on('closed', () => { mainWindow = null; });
}

function navigateToApp(url) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  mainWindow.loadURL(url).catch((err) => {
    dialog.showErrorBox(
      'Falha ao carregar aplicativo',
      `Não foi possível abrir ${url}.\n${err.message}`
    );
  });
}

function recreateMainWindow() {
  const isBackendRunning = backendProcess !== null;
  if (isBackendRunning) {
    const appUrl = `http://${BACKEND_HOST}:${backendPort}`;
    createWindow(appUrl);
  } else {
    createWindow(`data:text/html;charset=utf-8,${encodeURIComponent(loadingHtml())}`);
    setImmediate(async () => {
      try {
        await ensureBackendRunning(backendPort);
        const appUrl = `http://${BACKEND_HOST}:${backendPort}`;
        navigateToApp(appUrl);
      } catch (err) {
        dialog.showErrorBox('Erro ao iniciar aplicação', err.message);
        app.quit();
      }
    });
  }
}

app.whenReady().then(async () => {
  try {
    const config = await loadOrCreateConfig();
    backendPort = config.port;
    console.log(`[GestanteSaude] Usando porta ${backendPort}`);
    console.log(`[GestanteSaude] Dados em: ${getAppDataDir()}`);

    createWindow(`data:text/html;charset=utf-8,${encodeURIComponent(loadingHtml())}`);

    setImmediate(async () => {
      try {
        await ensureBackendRunning(backendPort);
        signalReady();
        const appUrl = `http://${BACKEND_HOST}:${backendPort}`;
        navigateToApp(appUrl);
      } catch (err) {
        dialog.showErrorBox('Erro ao iniciar aplicação', err.message);
        app.quit();
      }
    });
  } catch (err) {
    dialog.showErrorBox('Erro ao iniciar aplicação', err.message);
    app.quit();
  }
});

function signalReady() {
  try {
    const signalPath = path.join(os.tmpdir(), '.gestante_ready');
    fs.writeFileSync(signalPath, 'ready', 'utf8');
  } catch (e) {
    // silent — loader may not be present
  }
}

app.on('window-all-closed', () => {
  if (backendProcess && !backendProcess.killed) {
    backendProcess.kill('SIGTERM');
  }
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', () => {
  if (backendProcess && !backendProcess.killed) {
    backendProcess.kill('SIGTERM');
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) recreateMainWindow();
});
