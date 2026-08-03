import db from '../src/database.js';
import { ensureStarterLoadout } from '../src/models/user.js';

const user = db.prepare('SELECT id FROM users WHERE email = ?').get('test@gmail.com');
if (!user) throw new Error('test@gmail.com was not found');
const character = db.prepare('SELECT id, name, health, strength, speed, agility, mana, intelligence FROM characters WHERE user_id = ?').get(user.id);
if (!character || character.name !== 'JaimeMG') throw new Error('JaimeMG was not found for test@gmail.com');

const items = [
  ['warrior-iron-sword', 'Iron Sword', 'warrior', 'weapon', 'Common', { strength: 5 }, null, null, null, null], ['warrior-war-axe', 'War Axe', 'warrior', 'weapon', 'Rare', { strength: 9, speed: 2 }, null, null, null, null],
  ['warrior-round-shield', 'Shield Bash', 'warrior', 'skill', 'Common', {}, 20, 2, 'Deal 20 skill damage.', { type: 'damage', amount: 20 }], ['warrior-tower-shield', 'Battle Cry', 'warrior', 'skill', 'Epic', {}, 35, 4, 'Gain 8 Strength for 2 turns.', { type: 'boost', stat: 'strength', amount: 8, duration: 2 }],
  ['warrior-chainmail', 'Chainmail', 'warrior', 'armor', 'Common', { health: 20, agility: 2 }, null, null, null, null], ['warrior-plate-armor', 'Plate Armor', 'warrior', 'armor', 'Rare', { health: 35, strength: 3 }, null, null, null, null],
  ['warrior-iron-ring', 'Iron Ring', 'warrior', 'accessory', 'Common', { mana: 20, intelligence: 3 }, null, null, null, null], ['warrior-battle-charm', 'Battle Charm', 'warrior', 'accessory', 'Legendary', { health: 10, strength: 5, speed: 4 }, null, null, null, null],
  ['mage-oak-staff', 'Oak Staff', 'mage', 'weapon', 'Rare', { mana: 30, intelligence: 12 }, null, null, null, null],
];
const insertItem = db.prepare(`
  INSERT INTO items (id, name, fighter_class, gear, rarity, attributes, mana_cost, cooldown, effect, combat_effect) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET
    name = excluded.name, fighter_class = excluded.fighter_class, gear = excluded.gear,
    rarity = excluded.rarity, attributes = excluded.attributes, mana_cost = excluded.mana_cost,
    cooldown = excluded.cooldown, effect = excluded.effect, combat_effect = excluded.combat_effect
`);
const insertInventory = db.prepare('INSERT OR IGNORE INTO character_inventory (character_id, item_id) VALUES (?, ?)');
for (const [id, name, fighterClass, gear, rarity, attributes, manaCost, cooldown, effect, combatEffect] of items) { insertItem.run(id, name, fighterClass, gear, rarity, JSON.stringify(attributes), manaCost, cooldown, effect, JSON.stringify(combatEffect)); insertInventory.run(character.id, id); }
ensureStarterLoadout(character.id, 'warrior');
console.log(`Seeded ${items.length} items for ${character.name}.`);
console.log(`Stats: HP ${character.health}, Strength ${character.strength}, Speed ${character.speed}, Agility ${character.agility}, Mana ${character.mana}, Intelligence ${character.intelligence}.`);
