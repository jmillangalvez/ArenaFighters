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
    name TEXT NOT NULL COLLATE NOCASE UNIQUE,
    appearance TEXT NOT NULL,
    level INTEGER NOT NULL DEFAULT 1,
    experience INTEGER NOT NULL DEFAULT 0,
    gold INTEGER NOT NULL DEFAULT 0,
    tutorial_completed_at TEXT,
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

const characterColumns = db.prepare('PRAGMA table_info(characters)').all().map(({ name }) => name);
if (!characterColumns.includes('name')) db.exec('ALTER TABLE characters ADD COLUMN name TEXT');
if (!characterColumns.includes('appearance')) db.exec('ALTER TABLE characters ADD COLUMN appearance TEXT');
if (!characterColumns.includes('level')) db.exec('ALTER TABLE characters ADD COLUMN level INTEGER NOT NULL DEFAULT 1');
if (!characterColumns.includes('experience')) db.exec('ALTER TABLE characters ADD COLUMN experience INTEGER NOT NULL DEFAULT 0');
if (!characterColumns.includes('gold')) db.exec('ALTER TABLE characters ADD COLUMN gold INTEGER NOT NULL DEFAULT 0');
if (!characterColumns.includes('tutorial_completed_at')) db.exec('ALTER TABLE characters ADD COLUMN tutorial_completed_at TEXT');
db.exec('CREATE UNIQUE INDEX IF NOT EXISTS characters_name_unique ON characters(name COLLATE NOCASE)');

export default db;
