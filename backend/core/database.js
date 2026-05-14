import { DatabaseSync } from 'node:sqlite';
import { settings } from './config.js';

const db = new DatabaseSync(settings.databaseUrl);
db.exec('PRAGMA journal_mode = WAL');
db.exec('PRAGMA foreign_keys = ON');

export default db;

export function getDb() {
  return db;
}
