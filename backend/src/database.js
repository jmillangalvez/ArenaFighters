import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, '..', 'data', 'arena.db');

import fs from 'fs';
const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    provider TEXT,
    provider_subject TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS characters (
    id TEXT PRIMARY KEY,
    user_id TEXT UNIQUE NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  )
`);

const columns = db.prepare('PRAGMA table_info(users)').all().map(({ name }) => name);
if (!columns.includes('provider')) {
  db.exec('ALTER TABLE users ADD COLUMN provider TEXT');
}
if (!columns.includes('provider_subject')) {
  db.exec('ALTER TABLE users ADD COLUMN provider_subject TEXT');
}
db.exec(`
  CREATE UNIQUE INDEX IF NOT EXISTS users_provider_subject_unique
  ON users(provider, provider_subject)
`);

export default db;
