import { resolve, dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { existsSync, mkdirSync } from 'fs';
import { homedir } from 'os';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const ROOT_DIR = resolve(__dirname, '..', '..');

function findDocumentsDir() {
  const home = homedir();
  const candidates = [
    join(home, 'Documents'),
    join(home, 'Documentos'),
    join(home, 'OneDrive', 'Documentos'),
    join(home, 'OneDrive', 'Documents'),
  ];
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  return home;
}

function resolveDataDir() {
  if (process.env.GESTANTE_DATA_DIR) return process.env.GESTANTE_DATA_DIR;
  const dir = join(findDocumentsDir(), 'GestanteSaude', 'data');
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  return dir;
}

function resolveDbPath(val) {
  return val.replace(/^sqlite:\/\//, '');
}

function defaultDbPath() {
  const dataDir = resolveDataDir();
  return join(dataDir, 'gestante.db');
}

export const settings = {
  appName: process.env.APP_NAME || 'GestanteSaúde',
  databaseUrl: resolveDbPath(process.env.DATABASE_URL || defaultDbPath()),
  secretKey: process.env.SECRET_KEY || 'super-secret-key-change-in-production',
  algorithm: process.env.ALGORITHM || 'HS256',
  accessTokenExpireMinutes: parseInt(process.env.ACCESS_TOKEN_EXPIRE_MINUTES || '480', 10),
};

export const ROOT_DIR_ABS = ROOT_DIR;
