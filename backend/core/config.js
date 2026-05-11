import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { existsSync } from 'fs';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const ROOT_DIR = resolve(__dirname, '..', '..');
const LEGACY_DB_PATH = resolve(ROOT_DIR, 'gestante.db');
const BACKEND_DB_PATH = resolve(ROOT_DIR, 'backend', 'bd', 'gestante.db');
const DEFAULT_DB_PATH = existsSync(LEGACY_DB_PATH) ? LEGACY_DB_PATH : BACKEND_DB_PATH;

function resolveDbPath(val) {
  // Strip sqlite:/// prefix if present (legacy from Python/SQLAlchemy config)
  return val.replace(/^sqlite:\/\//, '');
}

export const settings = {
  appName: process.env.APP_NAME || 'GestanteSaúde',
  databaseUrl: resolveDbPath(process.env.DATABASE_URL || DEFAULT_DB_PATH),
  secretKey: process.env.SECRET_KEY || 'super-secret-key-change-in-production',
  algorithm: process.env.ALGORITHM || 'HS256',
  accessTokenExpireMinutes: parseInt(process.env.ACCESS_TOKEN_EXPIRE_MINUTES || '480', 10),
};

export const ROOT_DIR_ABS = ROOT_DIR;
