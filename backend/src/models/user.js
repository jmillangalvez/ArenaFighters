import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import db from '../database.js';

const SALT_ROUNDS = 10;
const statKeys = ['health', 'strength', 'speed', 'agility', 'mana', 'intelligence'];
const MAX_LEVEL = 100;
const BASE_EXPERIENCE_PER_LEVEL = 100;
const EXPERIENCE_GROWTH_RATE = 1.1;

function parseItemAttributes(attributes) {
  try {
    const parsed = JSON.parse(attributes || '{}');
    if (!parsed || Array.isArray(parsed) || typeof parsed !== 'object') return {};
    return Object.fromEntries(statKeys
      .filter((key) => Number.isFinite(parsed[key]))
      .map((key) => [key, parsed[key]]));
  } catch {
    return {};
  }
}

function withAttributes(item) {
  return { ...item, attributes: parseItemAttributes(item.attributes) };
}

export function createUser(email, password) {
  const id = uuidv4();
  const passwordHash = bcrypt.hashSync(password, SALT_ROUNDS);

  const stmt = db.prepare(
    'INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)'
  );
  stmt.run(id, email, passwordHash);

  return { id, email };
}

export function findUserByEmail(email) {
  return db.prepare('SELECT * FROM users WHERE email = ?').get(email);
}

export function findUserById(id) {
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id);
}

export function userHasCharacter(userId) {
  return Boolean(db.prepare('SELECT 1 FROM characters WHERE user_id = ?').get(userId));
}

export function findCharacterByUserId(userId) {
  return db.prepare(
    `SELECT id, user_id, name, appearance, fighter_class, level, experience, gold,
      health, strength, speed, agility, mana, intelligence, tutorial_completed_at, created_at
     FROM characters WHERE user_id = ?`
  ).get(userId);
}

export function createCharacter({ userId, name, fighterClass }) {
  const id = uuidv4();
  db.prepare(
    `INSERT INTO characters (
      id, user_id, name, appearance, fighter_class,
      health, strength, speed, agility, mana, intelligence
    ) VALUES (?, ?, ?, ?, ?, 100, 20, 50, 10, 100, 20)`
  ).run(id, userId, name, fighterClass, fighterClass);
  return findCharacterByUserId(userId);
}

export function completeTutorial(userId) {
  db.prepare(
    "UPDATE characters SET tutorial_completed_at = COALESCE(tutorial_completed_at, datetime('now')) WHERE user_id = ?"
  ).run(userId);
  return findCharacterByUserId(userId);
}

export function getEquipment(characterId) {
  const rows = db.prepare(`SELECT e.gear, i.id, i.name, i.fighter_class, i.rarity, i.attributes FROM character_equipment e JOIN items i ON i.id = e.item_id WHERE e.character_id = ?`).all(characterId).map(withAttributes);
  return Object.fromEntries(['weapon', 'secondary', 'armor', 'accessory'].map((gear) => [gear, rows.find((row) => row.gear === gear) || null]));
}

export function getCompatibleInventory(characterId, fighterClass, gear) {
  return db.prepare(`SELECT i.id, i.name, i.fighter_class, i.gear, i.rarity, i.attributes FROM character_inventory ci JOIN items i ON i.id = ci.item_id WHERE ci.character_id = ? AND i.fighter_class = ? AND i.gear = ? ORDER BY i.rarity, i.name`).all(characterId, fighterClass, gear).map(withAttributes);
}

export function getEffectiveStats(character) {
  const totals = Object.fromEntries(statKeys.map((key) => [key, character[key]]));
  Object.values(getEquipment(character.id)).filter(Boolean).forEach((item) => {
    Object.entries(item.attributes).forEach(([key, bonus]) => {
      totals[key] += bonus;
    });
  });
  return totals;
}

export function getExperienceToNextLevel(level) {
  if (level >= MAX_LEVEL) return 0;
  const requiredExperience = BASE_EXPERIENCE_PER_LEVEL * (EXPERIENCE_GROWTH_RATE ** Math.max(0, level - 1));
  return Math.ceil(Number(requiredExperience.toFixed(6)));
}

export function getLevelProgress(character) {
  if (character.level >= MAX_LEVEL) return { percent: 100, isMaxLevel: true };
  const requiredExperience = getExperienceToNextLevel(character.level);
  return {
    percent: Math.round(Math.max(0, Math.min(character.experience / requiredExperience, 1)) * 100),
    isMaxLevel: false,
  };
}

export function equipItem(characterId, itemId, fighterClass, gear) {
  const item = db.prepare(`SELECT i.id FROM character_inventory ci JOIN items i ON i.id = ci.item_id WHERE ci.character_id = ? AND i.id = ? AND i.fighter_class = ? AND i.gear = ?`).get(characterId, itemId, fighterClass, gear);
  if (!item) return null;
  db.prepare(`INSERT INTO character_equipment (character_id, gear, item_id) VALUES (?, ?, ?) ON CONFLICT(character_id, gear) DO UPDATE SET item_id = excluded.item_id`).run(characterId, gear, itemId);
  return getEquipment(characterId)[gear];
}

export function unequipItem(characterId, gear) {
  db.prepare('DELETE FROM character_equipment WHERE character_id = ? AND gear = ?').run(characterId, gear);
}

export function findUserByProvider(provider, providerSubject) {
  return db
    .prepare('SELECT * FROM users WHERE provider = ? AND provider_subject = ?')
    .get(provider, providerSubject);
}

export function createOAuthUser({ email, provider, providerSubject }) {
  const id = uuidv4();
  // OAuth-only accounts never receive a usable local password. This random value
  // satisfies the legacy non-null column while ensuring no password is stored.
  const passwordHash = bcrypt.hashSync(randomBytes(32).toString('hex'), SALT_ROUNDS);

  db.prepare(
    `INSERT INTO users (id, email, password_hash, provider, provider_subject)
     VALUES (?, ?, ?, ?, ?)`
  ).run(id, email, passwordHash, provider, providerSubject);

  return { id, email };
}

export function verifyPassword(password, hash) {
  return bcrypt.compareSync(password, hash);
}
