import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import db from '../database.js';

const SALT_ROUNDS = 10;
const statKeys = ['health', 'strength', 'speed', 'agility', 'mana', 'intelligence'];
const MAX_LEVEL = 100;
const BASE_EXPERIENCE_PER_LEVEL = 100;
const EXPERIENCE_GROWTH_RATE = 1.1;
const statUpgrades = {
  health: { label: 'HP', amount: 10, counter: 'health_upgrades' },
  strength: { label: 'Strength', amount: 2, counter: 'strength_upgrades' },
  speed: { label: 'Speed', amount: 5, counter: 'speed_upgrades' },
  agility: { label: 'Agility', amount: 1, cap: 30, counter: 'agility_upgrades' },
  mana: { label: 'Mana', amount: 10, counter: 'mana_upgrades' },
  intelligence: { label: 'Intelligence', amount: 2, cap: 50, counter: 'intelligence_upgrades' },
};
const starterLoadouts = {
  warrior: [
    ['weapon', 'Practice Sword', { strength: 2 }], ['skill', 'Defensive Strike', {}, 10, 2, 'Gain 6 Strength for 2 turns.', { type: 'boost', stat: 'strength', amount: 6, duration: 2 }],
    ['armor', 'Padded Armor', { health: 5 }], ['accessory', 'Novice Talisman', { mana: 5 }],
  ],
  assassin: [
    ['weapon', 'Practice Daggers', { speed: 2 }], ['skill', 'Quick Step', {}, 10, 2, 'Gain 5 Agility for 2 turns.', { type: 'boost', stat: 'agility', amount: 5, duration: 2 }],
    ['armor', 'Leather Vest', { agility: 2 }], ['accessory', 'Silent Charm', { speed: 1 }],
  ],
  mage: [
    ['weapon', 'Apprentice Staff', { intelligence: 2 }], ['skill', 'Arcane Spark', {}, 15, 2, 'Deal 30 skill damage.', { type: 'damage', amount: 30 }],
    ['armor', 'Cloth Robe', { mana: 5 }], ['accessory', 'Focus Crystal', { intelligence: 1 }],
  ],
  archer: [
    ['weapon', 'Training Bow', { strength: 1, speed: 1 }], ['skill', 'Aimed Shot', {}, 15, 2, 'Deal 25 skill damage.', { type: 'damage', amount: 25 }],
    ['armor', 'Scout Leathers', { agility: 2 }], ['accessory', 'Hawk Feather', { speed: 1 }],
  ],
};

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

function parseCombatEffect(combatEffect) {
  try {
    const parsed = JSON.parse(combatEffect || 'null');
    if (!parsed || typeof parsed !== 'object') return null;
    if (parsed.type === 'damage' && Number.isFinite(parsed.amount) && parsed.amount > 0) {
      return { type: 'damage', amount: parsed.amount };
    }
    if (parsed.type === 'boost' && statKeys.includes(parsed.stat) && Number.isFinite(parsed.amount) && parsed.amount > 0 && Number.isInteger(parsed.duration) && parsed.duration > 0) {
      return { type: 'boost', stat: parsed.stat, amount: parsed.amount, duration: parsed.duration };
    }
  } catch {
    return null;
  }
  return null;
}

function withAttributes(item) {
  return { ...item, attributes: parseItemAttributes(item.attributes), combatEffect: parseCombatEffect(item.combat_effect) };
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
      health, strength, speed, agility, mana, intelligence,
      health_upgrades, strength_upgrades, speed_upgrades, agility_upgrades, mana_upgrades, intelligence_upgrades,
      pending_stat_points, tutorial_completed_at, created_at
     FROM characters WHERE user_id = ?`
  ).get(userId);
}

export function findCharacterByName(name) {
  return db.prepare(
    `SELECT id, user_id, name, appearance, fighter_class, level, experience, gold,
      health, strength, speed, agility, mana, intelligence,
      health_upgrades, strength_upgrades, speed_upgrades, agility_upgrades, mana_upgrades, intelligence_upgrades,
      pending_stat_points, tutorial_completed_at, created_at
     FROM characters WHERE name = ? COLLATE NOCASE`
  ).get(name);
}

export function createCharacter({ userId, name, fighterClass }) {
  const id = uuidv4();
  db.transaction(() => {
    db.prepare(
      `INSERT INTO characters (
        id, user_id, name, appearance, fighter_class,
        matchmaking_key, health, strength, speed, agility, mana, intelligence
      ) VALUES (?, ?, ?, ?, ?, (random() & 9223372036854775807) * 1.0 / 9223372036854775807.0, 100, 20, 50, 10, 100, 20)`
    ).run(id, userId, name, fighterClass, fighterClass);
    ensureStarterLoadout(id, fighterClass);
  })();
  return findCharacterByUserId(userId);
}

export function ensureStarterLoadout(characterId, fighterClass) {
  const loadout = starterLoadouts[fighterClass];
  if (!loadout) throw new Error('No starter loadout exists for this fighter class');
  const saveItem = db.prepare(`
    INSERT INTO items (id, name, fighter_class, gear, rarity, attributes, mana_cost, cooldown, effect, combat_effect, price)
    VALUES (?, ?, ?, ?, 'Common', ?, ?, ?, ?, ?, 15)
    ON CONFLICT(id) DO UPDATE SET effect = excluded.effect, combat_effect = excluded.combat_effect, price = COALESCE(items.price, excluded.price)
  `);
  const addToInventory = db.prepare('INSERT OR IGNORE INTO character_inventory (character_id, item_id) VALUES (?, ?)');
  const equipIfMissing = db.prepare(`
    INSERT INTO character_equipment (character_id, gear, item_id) VALUES (?, ?, ?)
    ON CONFLICT(character_id, gear) DO NOTHING
  `);

  loadout.forEach(([gear, name, attributes, manaCost = null, cooldown = null, effect = null, combatEffect = null]) => {
    const itemId = `starter-${fighterClass}-${gear}`;
    saveItem.run(itemId, name, fighterClass, gear, JSON.stringify(attributes), manaCost, cooldown, effect, JSON.stringify(combatEffect));
    addToInventory.run(characterId, itemId);
    equipIfMissing.run(characterId, gear, itemId);
  });
}

export function completeTutorial(userId) {
  db.prepare(
    "UPDATE characters SET tutorial_completed_at = COALESCE(tutorial_completed_at, datetime('now')) WHERE user_id = ?"
  ).run(userId);
  return findCharacterByUserId(userId);
}

export function getEquipment(characterId) {
  const rows = db.prepare(`SELECT e.gear, i.id, i.name, i.fighter_class, i.rarity, i.attributes, i.mana_cost, i.cooldown, i.effect, i.combat_effect, i.price FROM character_equipment e JOIN items i ON i.id = e.item_id WHERE e.character_id = ?`).all(characterId).map(withAttributes);
  return Object.fromEntries(['weapon', 'skill', 'armor', 'accessory'].map((gear) => [gear, rows.find((row) => row.gear === gear) || null]));
}

export function getBattleCombatant(character) {
  const equipment = getEquipment(character.id);
  return { name: character.name, stats: getEffectiveStats(character), skill: equipment.skill };
}

export function getCompatibleInventory(characterId, fighterClass, gear) {
  return db.prepare(`SELECT i.id, i.name, i.fighter_class, i.gear, i.rarity, i.attributes, i.mana_cost, i.cooldown, i.effect, i.combat_effect, i.price FROM character_inventory ci JOIN items i ON i.id = ci.item_id WHERE ci.character_id = ? AND i.fighter_class = ? AND i.gear = ? ORDER BY i.rarity, i.name`).all(characterId, fighterClass, gear).map(withAttributes);
}

export function getEffectiveStats(character) {
  const totals = getUpgradedBaseStats(character);
  Object.values(getEquipment(character.id)).filter((item) => item && item.gear !== 'skill').forEach((item) => {
    Object.entries(item.attributes).forEach(([key, bonus]) => {
      totals[key] += bonus;
    });
  });
  Object.entries(statUpgrades).forEach(([key, definition]) => {
    if (definition.cap) totals[key] = Math.min(totals[key], definition.cap);
  });
  return totals;
}

function getUpgradedBaseStats(character) {
  return Object.fromEntries(statKeys.map((key) => {
    const definition = statUpgrades[key];
    const value = character[key] + ((character[definition.counter] || 0) * definition.amount);
    return [key, definition.cap ? Math.min(value, definition.cap) : value];
  }));
}

export function getStatUpgradeOptions(character) {
  const effectiveStats = getEffectiveStats(character);
  const upgradedBaseStats = getUpgradedBaseStats(character);
  return Object.entries(statUpgrades).map(([key, definition]) => ({
    key,
    label: definition.label,
    value: effectiveStats[key],
    amount: definition.amount,
    isMaxed: Boolean(definition.cap && upgradedBaseStats[key] >= definition.cap),
  }));
}

export function upgradeCharacterStat(userId, stat) {
  const definition = statUpgrades[stat];
  if (!definition) return { error: 'Choose a valid stat' };

  return db.transaction(() => {
    const character = findCharacterByUserId(userId);
    if (!character) return { error: 'Create your character before upgrading a stat' };
    if (character.pending_stat_points < 1) return { error: 'No stat points are available' };
    if (definition.cap && getUpgradedBaseStats(character)[stat] >= definition.cap) return { error: `${definition.label} is already maxed out` };

    db.prepare(`UPDATE characters SET ${definition.counter} = ${definition.counter} + 1, pending_stat_points = pending_stat_points - 1 WHERE user_id = ?`).run(userId);
    return { character: findCharacterByUserId(userId) };
  })();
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

function clamp(value, minimum, maximum) {
  return Math.max(minimum, Math.min(value, maximum));
}

export function calculateGoldReward(baseGold, player, opponent = null) {
  const levelMultiplier = 1 + (Math.min(Math.max(player.level - 1, 0), 20) * 0.05);
  if (!opponent) return Math.max(1, Math.round(baseGold * levelMultiplier));

  const playerPower = getEffectiveStats(player).health + getEffectiveStats(player).strength;
  const opponentPower = getEffectiveStats(opponent).health + getEffectiveStats(opponent).strength;
  const levelDifference = opponent.level - player.level;
  const powerDifferenceRatio = (opponentPower - playerPower) / Math.max(playerPower, 1);
  const difficultyMultiplier = clamp(1 + (levelDifference * 0.1) + (powerDifferenceRatio * 0.25), 0.7, 1.5);
  return Math.max(1, Math.round(baseGold * levelMultiplier * difficultyMultiplier));
}

export function awardBattleRewards(userId, winner, opponent = null) {
  const character = findCharacterByUserId(userId);
  if (!character) return { error: 'Create your character before receiving battle rewards' };

  const baseRewards = winner === 'player'
    ? { experience: 75, gold: 25 }
    : winner === 'opponent'
      ? { experience: 20, gold: 5 }
      : { experience: 10, gold: 3 };
  const rewards = { ...baseRewards, gold: calculateGoldReward(baseRewards.gold, character, opponent) };
  let level = character.level;
  let experience = character.experience + rewards.experience;
  let levelsGained = 0;

  while (level < MAX_LEVEL && experience >= getExperienceToNextLevel(level)) {
    experience -= getExperienceToNextLevel(level);
    level += 1;
    levelsGained += 1;
  }

  db.prepare(`
    UPDATE characters
    SET level = ?, experience = ?, gold = gold + ?, pending_stat_points = pending_stat_points + ?
    WHERE user_id = ?
  `).run(level, experience, rewards.gold, levelsGained, userId);

  const updatedCharacter = findCharacterByUserId(userId);
  return {
    character: updatedCharacter,
    experienceAwarded: rewards.experience,
    goldAwarded: rewards.gold,
    leveledUp: levelsGained > 0,
    levelsGained,
    experienceToNextLevel: getExperienceToNextLevel(updatedCharacter.level),
    levelProgress: getLevelProgress(updatedCharacter),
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
