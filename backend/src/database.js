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
    fighter_class TEXT NOT NULL DEFAULT 'warrior',
    level INTEGER NOT NULL DEFAULT 1,
    experience INTEGER NOT NULL DEFAULT 0,
    gold INTEGER NOT NULL DEFAULT 0,
    health INTEGER NOT NULL DEFAULT 100,
    strength INTEGER NOT NULL DEFAULT 20,
    speed INTEGER NOT NULL DEFAULT 50,
    agility INTEGER NOT NULL DEFAULT 10,
    mana INTEGER NOT NULL DEFAULT 100,
    intelligence INTEGER NOT NULL DEFAULT 20,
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
if (!characterColumns.includes('fighter_class')) db.exec("ALTER TABLE characters ADD COLUMN fighter_class TEXT NOT NULL DEFAULT 'warrior'");
if (!characterColumns.includes('level')) db.exec('ALTER TABLE characters ADD COLUMN level INTEGER NOT NULL DEFAULT 1');
if (!characterColumns.includes('experience')) db.exec('ALTER TABLE characters ADD COLUMN experience INTEGER NOT NULL DEFAULT 0');
if (!characterColumns.includes('gold')) db.exec('ALTER TABLE characters ADD COLUMN gold INTEGER NOT NULL DEFAULT 0');
if (!characterColumns.includes('health')) db.exec('ALTER TABLE characters ADD COLUMN health INTEGER NOT NULL DEFAULT 100');
if (!characterColumns.includes('strength')) db.exec('ALTER TABLE characters ADD COLUMN strength INTEGER NOT NULL DEFAULT 20');
if (!characterColumns.includes('speed')) db.exec('ALTER TABLE characters ADD COLUMN speed INTEGER NOT NULL DEFAULT 50');
if (!characterColumns.includes('agility')) db.exec('ALTER TABLE characters ADD COLUMN agility INTEGER NOT NULL DEFAULT 10');
if (!characterColumns.includes('mana')) db.exec('ALTER TABLE characters ADD COLUMN mana INTEGER NOT NULL DEFAULT 100');
if (!characterColumns.includes('intelligence')) db.exec('ALTER TABLE characters ADD COLUMN intelligence INTEGER NOT NULL DEFAULT 20');
if (!characterColumns.includes('tutorial_completed_at')) db.exec('ALTER TABLE characters ADD COLUMN tutorial_completed_at TEXT');
db.exec('CREATE UNIQUE INDEX IF NOT EXISTS characters_name_unique ON characters(name COLLATE NOCASE)');

db.exec(`
  CREATE TABLE IF NOT EXISTS schema_migrations (
    id TEXT PRIMARY KEY,
    applied_at TEXT NOT NULL DEFAULT (datetime('now'))
  )
`);

const baseStatsMigrationId = '2026-07-31-base-character-stats';
if (!db.prepare('SELECT 1 FROM schema_migrations WHERE id = ?').get(baseStatsMigrationId)) {
  db.prepare(`
    UPDATE characters
    SET health = 100, strength = 20, speed = 50, agility = 10, mana = 100, intelligence = 20
  `).run();
  db.prepare('INSERT INTO schema_migrations (id) VALUES (?)').run(baseStatsMigrationId);
}

db.exec(`
  CREATE TABLE IF NOT EXISTS items (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, fighter_class TEXT NOT NULL,
    gear TEXT NOT NULL, rarity TEXT NOT NULL, attributes TEXT NOT NULL DEFAULT '{}'
  );
  CREATE TABLE IF NOT EXISTS character_inventory (
    character_id TEXT NOT NULL, item_id TEXT NOT NULL,
    PRIMARY KEY (character_id, item_id),
    FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE,
    FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS character_equipment (
    character_id TEXT NOT NULL, gear TEXT NOT NULL, item_id TEXT NOT NULL,
    PRIMARY KEY (character_id, gear),
    FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE,
    FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE CASCADE
  );
`);

export default db;
