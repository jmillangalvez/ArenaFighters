import db from '../src/database.js';
import { completeTutorial, createCharacter, createUser, ensureStarterLoadout, findCharacterByUserId, findUserByEmail } from '../src/models/user.js';

const email = 'testuser@arenafighters.test';
const password = 'testUser123!';
const characterName = 'testUser';
const fighterClass = 'warrior';

let user = findUserByEmail(email);
if (!user) {
  user = createUser(email, password);
}

let character = findCharacterByUserId(user.id);
if (!character) {
  character = createCharacter({ userId: user.id, name: characterName, fighterClass });
}

ensureStarterLoadout(character.id, character.fighter_class);
completeTutorial(user.id);

const opponent = db.prepare(`
  SELECT name, fighter_class, level, experience, gold, health, strength, speed, agility, mana, intelligence
  FROM characters WHERE user_id = ?
`).get(user.id);

console.log(`Test opponent ready: ${opponent.name} (${opponent.fighter_class}), Level ${opponent.level}.`);
