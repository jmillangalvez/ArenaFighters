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
    matchmaking_key REAL NOT NULL DEFAULT 0.5,
    experience INTEGER NOT NULL DEFAULT 0,
    gold INTEGER NOT NULL DEFAULT 0,
    health INTEGER NOT NULL DEFAULT 100,
    strength INTEGER NOT NULL DEFAULT 20,
    speed INTEGER NOT NULL DEFAULT 50,
    agility INTEGER NOT NULL DEFAULT 10,
    mana INTEGER NOT NULL DEFAULT 100,
    intelligence INTEGER NOT NULL DEFAULT 20,
    health_upgrades INTEGER NOT NULL DEFAULT 0,
    strength_upgrades INTEGER NOT NULL DEFAULT 0,
    speed_upgrades INTEGER NOT NULL DEFAULT 0,
    agility_upgrades INTEGER NOT NULL DEFAULT 0,
    mana_upgrades INTEGER NOT NULL DEFAULT 0,
    intelligence_upgrades INTEGER NOT NULL DEFAULT 0,
    pending_stat_points INTEGER NOT NULL DEFAULT 0,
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
if (!characterColumns.includes('matchmaking_key')) db.exec('ALTER TABLE characters ADD COLUMN matchmaking_key REAL NOT NULL DEFAULT 0.5');
if (!characterColumns.includes('experience')) db.exec('ALTER TABLE characters ADD COLUMN experience INTEGER NOT NULL DEFAULT 0');
if (!characterColumns.includes('gold')) db.exec('ALTER TABLE characters ADD COLUMN gold INTEGER NOT NULL DEFAULT 0');
if (!characterColumns.includes('health')) db.exec('ALTER TABLE characters ADD COLUMN health INTEGER NOT NULL DEFAULT 100');
if (!characterColumns.includes('strength')) db.exec('ALTER TABLE characters ADD COLUMN strength INTEGER NOT NULL DEFAULT 20');
if (!characterColumns.includes('speed')) db.exec('ALTER TABLE characters ADD COLUMN speed INTEGER NOT NULL DEFAULT 50');
if (!characterColumns.includes('agility')) db.exec('ALTER TABLE characters ADD COLUMN agility INTEGER NOT NULL DEFAULT 10');
if (!characterColumns.includes('mana')) db.exec('ALTER TABLE characters ADD COLUMN mana INTEGER NOT NULL DEFAULT 100');
if (!characterColumns.includes('intelligence')) db.exec('ALTER TABLE characters ADD COLUMN intelligence INTEGER NOT NULL DEFAULT 20');
if (!characterColumns.includes('health_upgrades')) db.exec('ALTER TABLE characters ADD COLUMN health_upgrades INTEGER NOT NULL DEFAULT 0');
if (!characterColumns.includes('strength_upgrades')) db.exec('ALTER TABLE characters ADD COLUMN strength_upgrades INTEGER NOT NULL DEFAULT 0');
if (!characterColumns.includes('speed_upgrades')) db.exec('ALTER TABLE characters ADD COLUMN speed_upgrades INTEGER NOT NULL DEFAULT 0');
if (!characterColumns.includes('agility_upgrades')) db.exec('ALTER TABLE characters ADD COLUMN agility_upgrades INTEGER NOT NULL DEFAULT 0');
if (!characterColumns.includes('mana_upgrades')) db.exec('ALTER TABLE characters ADD COLUMN mana_upgrades INTEGER NOT NULL DEFAULT 0');
if (!characterColumns.includes('intelligence_upgrades')) db.exec('ALTER TABLE characters ADD COLUMN intelligence_upgrades INTEGER NOT NULL DEFAULT 0');
if (!characterColumns.includes('pending_stat_points')) db.exec('ALTER TABLE characters ADD COLUMN pending_stat_points INTEGER NOT NULL DEFAULT 0');
if (!characterColumns.includes('tutorial_completed_at')) db.exec('ALTER TABLE characters ADD COLUMN tutorial_completed_at TEXT');
db.exec('CREATE UNIQUE INDEX IF NOT EXISTS characters_name_unique ON characters(name COLLATE NOCASE)');
db.exec('CREATE INDEX IF NOT EXISTS characters_level_matchmaking_key_idx ON characters(level, matchmaking_key)');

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

const matchmakingKeyMigrationId = '2026-08-02-matchmaking-random-key';
if (!db.prepare('SELECT 1 FROM schema_migrations WHERE id = ?').get(matchmakingKeyMigrationId)) {
  db.prepare('UPDATE characters SET matchmaking_key = (random() & 9223372036854775807) * 1.0 / 9223372036854775807.0 WHERE matchmaking_key = 0.5').run();
  db.prepare('INSERT INTO schema_migrations (id) VALUES (?)').run(matchmakingKeyMigrationId);
}

db.exec(`
  CREATE TABLE IF NOT EXISTS items (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, fighter_class TEXT NOT NULL,
    gear TEXT NOT NULL, rarity TEXT NOT NULL, attributes TEXT NOT NULL DEFAULT '{}',
    mana_cost INTEGER, cooldown INTEGER, effect TEXT, combat_effect TEXT, price INTEGER NOT NULL DEFAULT 0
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

db.exec(`
  CREATE TABLE IF NOT EXISTS battle_results (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    battle_json TEXT NOT NULL,
    summary_json TEXT,
    resolved_at TEXT,
    viewed_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
`);

const battleResultColumns = db.prepare('PRAGMA table_info(battle_results)').all().map(({ name }) => name);
if (!battleResultColumns.includes('viewed_at')) db.exec('ALTER TABLE battle_results ADD COLUMN viewed_at TEXT');
if (!battleResultColumns.includes('opponent_character_id')) db.exec('ALTER TABLE battle_results ADD COLUMN opponent_character_id TEXT');
if (!battleResultColumns.includes('opponent_name')) db.exec('ALTER TABLE battle_results ADD COLUMN opponent_name TEXT');
if (!battleResultColumns.includes('opponent_class')) db.exec('ALTER TABLE battle_results ADD COLUMN opponent_class TEXT');
if (!battleResultColumns.includes('opponent_level')) db.exec('ALTER TABLE battle_results ADD COLUMN opponent_level INTEGER');
db.exec(`
  CREATE INDEX IF NOT EXISTS battle_results_user_history_idx
  ON battle_results(user_id, resolved_at DESC, created_at DESC)
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS character_battle_allowances (
    user_id TEXT PRIMARY KEY,
    reset_key TEXT NOT NULL,
    battles_used INTEGER NOT NULL DEFAULT 0,
    time_zone TEXT NOT NULL DEFAULT 'UTC',
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS character_daily_opponents (
    user_id TEXT NOT NULL,
    reset_key TEXT NOT NULL,
    opponent_character_id TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (user_id, reset_key, opponent_character_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (opponent_character_id) REFERENCES characters(id) ON DELETE CASCADE
  );
  CREATE INDEX IF NOT EXISTS character_daily_opponents_lookup_idx
  ON character_daily_opponents(user_id, reset_key, opponent_character_id);
`);

const itemColumns = db.prepare('PRAGMA table_info(items)').all().map(({ name }) => name);
if (!itemColumns.includes('mana_cost')) db.exec('ALTER TABLE items ADD COLUMN mana_cost INTEGER');
if (!itemColumns.includes('cooldown')) db.exec('ALTER TABLE items ADD COLUMN cooldown INTEGER');
if (!itemColumns.includes('effect')) db.exec('ALTER TABLE items ADD COLUMN effect TEXT');
if (!itemColumns.includes('combat_effect')) db.exec('ALTER TABLE items ADD COLUMN combat_effect TEXT');
if (!itemColumns.includes('price')) db.exec('ALTER TABLE items ADD COLUMN price INTEGER NOT NULL DEFAULT 0');
db.prepare('UPDATE items SET price = 15 WHERE price = 0').run();

db.exec(`
  CREATE TABLE IF NOT EXISTS character_shop_offers (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    reset_key TEXT NOT NULL,
    item_id TEXT NOT NULL,
    price INTEGER NOT NULL,
    sold_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(user_id, reset_key, item_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE CASCADE
  );
  CREATE INDEX IF NOT EXISTS character_shop_offers_lookup_idx
  ON character_shop_offers(user_id, reset_key, sold_at);

  CREATE TABLE IF NOT EXISTS shop_transactions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    character_id TEXT NOT NULL,
    item_id TEXT NOT NULL,
    item_name TEXT NOT NULL,
    item_class TEXT NOT NULL,
    item_gear TEXT NOT NULL,
    item_rarity TEXT NOT NULL,
    shop_type TEXT NOT NULL CHECK(shop_type IN ('regular', 'online')),
    action TEXT NOT NULL CHECK(action IN ('buy', 'sell')),
    gold_amount INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE
  );
  CREATE INDEX IF NOT EXISTS shop_transactions_user_history_idx
  ON shop_transactions(user_id, shop_type, created_at DESC);
`);
db.exec(`
  INSERT OR IGNORE INTO shop_transactions (
    id, user_id, character_id, item_id, item_name, item_class, item_gear,
    item_rarity, shop_type, action, gold_amount, created_at
  )
  SELECT 'legacy-buy-' || offers.id, offers.user_id, characters.id, items.id,
    items.name, items.fighter_class, items.gear, items.rarity,
    'regular', 'buy', offers.price, offers.sold_at
  FROM character_shop_offers offers
  JOIN characters ON characters.user_id = offers.user_id
  JOIN items ON items.id = offers.item_id
  WHERE offers.sold_at IS NOT NULL
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS friendships (
    user_one_id TEXT NOT NULL,
    user_two_id TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (user_one_id, user_two_id),
    CHECK (user_one_id < user_two_id),
    FOREIGN KEY (user_one_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (user_two_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS friend_requests (
    id TEXT PRIMARY KEY,
    sender_user_id TEXT NOT NULL,
    recipient_user_id TEXT NOT NULL,
    relationship_key TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'accepted', 'rejected')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    responded_at TEXT,
    CHECK (sender_user_id <> recipient_user_id),
    FOREIGN KEY (sender_user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (recipient_user_id) REFERENCES users(id) ON DELETE CASCADE
  );
  CREATE UNIQUE INDEX IF NOT EXISTS friend_requests_pending_pair_idx
  ON friend_requests(relationship_key) WHERE status = 'pending';
  CREATE INDEX IF NOT EXISTS friend_requests_recipient_idx
  ON friend_requests(recipient_user_id, status, created_at DESC);

  CREATE TABLE IF NOT EXISTS direct_messages (
    id TEXT PRIMARY KEY,
    sender_user_id TEXT NOT NULL,
    recipient_user_id TEXT NOT NULL,
    body TEXT NOT NULL CHECK(length(body) BETWEEN 1 AND 1000),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    read_at TEXT,
    CHECK (sender_user_id <> recipient_user_id),
    FOREIGN KEY (sender_user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (recipient_user_id) REFERENCES users(id) ON DELETE CASCADE
  );
  CREATE INDEX IF NOT EXISTS direct_messages_conversation_idx
  ON direct_messages(sender_user_id, recipient_user_id, created_at DESC);
  CREATE INDEX IF NOT EXISTS direct_messages_unread_idx
  ON direct_messages(recipient_user_id, read_at, created_at DESC);
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS clans (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL COLLATE NOCASE UNIQUE,
    visibility TEXT NOT NULL CHECK(visibility IN ('public', 'private')),
    max_members INTEGER NOT NULL DEFAULT 20 CHECK(max_members BETWEEN 2 AND 100),
    leader_user_id TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (leader_user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS clan_memberships (
    clan_id TEXT NOT NULL,
    user_id TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL DEFAULT 'member' CHECK(role IN ('leader', 'member')),
    joined_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (clan_id, user_id),
    FOREIGN KEY (clan_id) REFERENCES clans(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
  CREATE INDEX IF NOT EXISTS clan_memberships_clan_idx
  ON clan_memberships(clan_id, role, joined_at);

  CREATE TABLE IF NOT EXISTS clan_join_requests (
    id TEXT PRIMARY KEY,
    clan_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'accepted', 'rejected')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    responded_at TEXT,
    FOREIGN KEY (clan_id) REFERENCES clans(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
  CREATE UNIQUE INDEX IF NOT EXISTS clan_join_requests_pending_idx
  ON clan_join_requests(clan_id, user_id) WHERE status = 'pending';
  CREATE INDEX IF NOT EXISTS clan_join_requests_clan_idx
  ON clan_join_requests(clan_id, status, created_at);

  CREATE TABLE IF NOT EXISTS clan_messages (
    id TEXT PRIMARY KEY,
    clan_id TEXT NOT NULL,
    sender_user_id TEXT NOT NULL,
    message_type TEXT NOT NULL DEFAULT 'user' CHECK(message_type IN ('user', 'system')),
    body TEXT NOT NULL CHECK(length(body) BETWEEN 1 AND 1000),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (clan_id) REFERENCES clans(id) ON DELETE CASCADE,
    FOREIGN KEY (sender_user_id) REFERENCES users(id) ON DELETE CASCADE
  );
  CREATE INDEX IF NOT EXISTS clan_messages_history_idx
  ON clan_messages(clan_id, created_at DESC);
`);

const clanMessageColumns = db.prepare('PRAGMA table_info(clan_messages)').all().map(({ name }) => name);
if (!clanMessageColumns.includes('message_type')) {
  db.exec("ALTER TABLE clan_messages ADD COLUMN message_type TEXT NOT NULL DEFAULT 'user' CHECK(message_type IN ('user', 'system'))");
}

const skillSlotMigrationId = '2026-08-01-replace-secondary-with-skill';
if (!db.prepare('SELECT 1 FROM schema_migrations WHERE id = ?').get(skillSlotMigrationId)) {
  db.prepare("UPDATE character_equipment SET gear = 'skill' WHERE gear = 'secondary'").run();
  db.prepare(`
    UPDATE items
    SET gear = 'skill', attributes = '{}', mana_cost = COALESCE(mana_cost, 0),
      cooldown = COALESCE(cooldown, 0), effect = COALESCE(effect, 'Effect not configured.')
    WHERE gear = 'secondary'
  `).run();
  db.prepare('INSERT INTO schema_migrations (id) VALUES (?)').run(skillSlotMigrationId);
}

export default db;
