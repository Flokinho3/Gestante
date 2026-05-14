const path = require('path');
const fs = require('fs');
const os = require('os');
const net = require('net');

const APP_FOLDER_NAME = 'GestanteSaude';
const CONFIG_FILE = 'config.json';
const DATA_FOLDER = 'data';
const MIN_PORT = 49152;
const MAX_PORT = 65535;

function getDocumentsPath() {
  const home = os.homedir();
  const candidates = [
    path.join(home, 'Documents'),
    path.join(home, 'Documentos'),
    path.join(home, 'OneDrive', 'Documentos'),
    path.join(home, 'OneDrive', 'Documents'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return home;
}

function getAppDataDir() {
  const dir = path.join(getDocumentsPath(), APP_FOLDER_NAME);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function getDatabaseDir() {
  const dir = path.join(getAppDataDir(), DATA_FOLDER);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function getConfigPath() {
  return path.join(getAppDataDir(), CONFIG_FILE);
}

function isPortFree(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.unref();
    server.once('error', () => resolve(false));
    server.listen(port, '127.0.0.1', () => {
      server.close(() => resolve(true));
    });
  });
}

async function pickRandomFreePort(maxAttempts = 30) {
  for (let i = 0; i < maxAttempts; i++) {
    const candidate = Math.floor(Math.random() * (MAX_PORT - MIN_PORT + 1)) + MIN_PORT;
    if (await isPortFree(candidate)) return candidate;
  }
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      server.close(() => resolve(port));
    });
  });
}

function readConfig() {
  const configPath = getConfigPath();
  if (!fs.existsSync(configPath)) return {};
  try {
    const raw = fs.readFileSync(configPath, 'utf8');
    return JSON.parse(raw) || {};
  } catch {
    return {};
  }
}

function writeConfig(config) {
  const configPath = getConfigPath();
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf8');
}

async function loadOrCreateConfig() {
  const config = readConfig();
  let changed = false;

  if (!config.port || typeof config.port !== 'number') {
    config.port = await pickRandomFreePort();
    changed = true;
  } else if (!(await isPortFree(config.port))) {
    config.port = await pickRandomFreePort();
    changed = true;
  }

  if (!config.databaseDir) {
    config.databaseDir = getDatabaseDir();
    changed = true;
  }

  if (!config.createdAt) {
    config.createdAt = new Date().toISOString();
    changed = true;
  }

  if (changed) writeConfig(config);

  return config;
}

module.exports = {
  getDocumentsPath,
  getAppDataDir,
  getDatabaseDir,
  getConfigPath,
  isPortFree,
  pickRandomFreePort,
  readConfig,
  writeConfig,
  loadOrCreateConfig,
};
