import db from '../src/database.js';

const user = db.prepare('SELECT id FROM users WHERE email = ?').get('test@gmail.com');
if (!user) throw new Error('test@gmail.com was not found');
const character = db.prepare('SELECT id, name, health, strength, speed, agility, mana, intelligence FROM characters WHERE user_id = ?').get(user.id);
if (!character || character.name !== 'JaimeMG') throw new Error('JaimeMG was not found for test@gmail.com');

const items = [
  ['warrior-iron-sword', 'Iron Sword', 'warrior', 'weapon', 'Common', { strength: 5 }], ['warrior-war-axe', 'War Axe', 'warrior', 'weapon', 'Rare', { strength: 9, speed: 2 }],
  ['warrior-round-shield', 'Round Shield', 'warrior', 'secondary', 'Common', { health: 15, strength: 1 }], ['warrior-tower-shield', 'Tower Shield', 'warrior', 'secondary', 'Epic', { health: 30, agility: 3 }],
  ['warrior-chainmail', 'Chainmail', 'warrior', 'armor', 'Common', { health: 20, agility: 2 }], ['warrior-plate-armor', 'Plate Armor', 'warrior', 'armor', 'Rare', { health: 35, strength: 3 }],
  ['warrior-iron-ring', 'Iron Ring', 'warrior', 'accessory', 'Common', { mana: 20, intelligence: 3 }], ['warrior-battle-charm', 'Battle Charm', 'warrior', 'accessory', 'Legendary', { health: 10, strength: 5, speed: 4 }],
  ['mage-oak-staff', 'Oak Staff', 'mage', 'weapon', 'Rare', { mana: 30, intelligence: 12 }],
];
const insertItem = db.prepare(`
  INSERT INTO items (id, name, fighter_class, gear, rarity, attributes) VALUES (?, ?, ?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET
    name = excluded.name, fighter_class = excluded.fighter_class, gear = excluded.gear,
    rarity = excluded.rarity, attributes = excluded.attributes
`);
const insertInventory = db.prepare('INSERT OR IGNORE INTO character_inventory (character_id, item_id) VALUES (?, ?)');
for (const [id, name, fighterClass, gear, rarity, attributes] of items) { insertItem.run(id, name, fighterClass, gear, rarity, JSON.stringify(attributes)); insertInventory.run(character.id, id); }
console.log(`Seeded ${items.length} items for ${character.name}.`);
console.log(`Stats: HP ${character.health}, Strength ${character.strength}, Speed ${character.speed}, Agility ${character.agility}, Mana ${character.mana}, Intelligence ${character.intelligence}.`);
