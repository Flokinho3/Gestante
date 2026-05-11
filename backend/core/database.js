import Database from 'better-sqlite3';
import { settings } from './config.js';

const db = new Database(settings.databaseUrl, {});
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export default db;

export function getDb() {
  return db;
}
