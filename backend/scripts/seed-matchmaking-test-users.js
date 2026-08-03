import db from '../src/database.js';
import { completeTutorial, createCharacter, createUser, ensureStarterLoadout, findCharacterByUserId, findUserByEmail } from '../src/models/user.js';

const testFighters = [
  { level: 1, fighterClass: 'warrior', health: 100, strength: 20, speed: 50, agility: 10, mana: 100, intelligence: 20 },
  { level: 2, fighterClass: 'assassin', health: 108, strength: 24, speed: 61, agility: 13, mana: 105, intelligence: 22 },
  { level: 3, fighterClass: 'mage', health: 116, strength: 22, speed: 54, agility: 11, mana: 135, intelligence: 31 },
  { level: 4, fighterClass: 'archer', health: 128, strength: 30, speed: 64, agility: 15, mana: 110, intelligence: 24 },
  { level: 5, fighterClass: 'warrior', health: 155, strength: 36, speed: 55, agility: 12, mana: 115, intelligence: 23 },
  { level: 6, fighterClass: 'assassin', health: 142, strength: 38, speed: 75, agility: 19, mana: 120, intelligence: 26 },
  { level: 7, fighterClass: 'mage', health: 150, strength: 32, speed: 60, agility: 14, mana: 170, intelligence: 42 },
  { level: 8, fighterClass: 'archer', health: 168, strength: 46, speed: 80, agility: 20, mana: 130, intelligence: 30 },
  { level: 9, fighterClass: 'warrior', health: 205, strength: 53, speed: 62, agility: 16, mana: 140, intelligence: 28 },
  { level: 10, fighterClass: 'mage', health: 185, strength: 42, speed: 68, agility: 17, mana: 210, intelligence: 54 },
];

const updateCharacter = db.prepare(`
  UPDATE characters
  SET level = ?, experience = 0, gold = ?, health = ?, strength = ?, speed = ?, agility = ?, mana = ?, intelligence = ?,
    health_upgrades = 0, strength_upgrades = 0, speed_upgrades = 0, agility_upgrades = 0, mana_upgrades = 0, intelligence_upgrades = 0,
    pending_stat_points = 0, matchmaking_key = (random() & 9223372036854775807) * 1.0 / 9223372036854775807.0
  WHERE id = ?
`);

for (const fighter of testFighters) {
  const email = `testuser${fighter.level}@arenafighters.test`;
  const characterName = `testUser${fighter.level}`;
  let user = findUserByEmail(email);
  if (!user) user = createUser(email, 'testUser123!');

  let character = findCharacterByUserId(user.id);
  if (!character) character = createCharacter({ userId: user.id, name: characterName, fighterClass: fighter.fighterClass });

  updateCharacter.run(
    fighter.level,
    fighter.level * 20,
    fighter.health,
    fighter.strength,
    fighter.speed,
    fighter.agility,
    fighter.mana,
    fighter.intelligence,
    character.id,
  );
  ensureStarterLoadout(character.id, fighter.fighterClass);
  completeTutorial(user.id);
  console.log(`Ready: ${characterName} (Level ${fighter.level}, ${fighter.fighterClass})`);
}
