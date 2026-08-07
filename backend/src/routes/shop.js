import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../database.js';
import { authMiddleware } from '../middleware/auth.js';
import { findCharacterByUserId } from '../models/user.js';

const router = Router();
const rarities = ['Common', 'Rare', 'Epic'];
const classNames = { warrior: 'Warrior', assassin: 'Assassin', mage: 'Mage', archer: 'Archer' };
const gearCycle = ['weapon', 'skill', 'armor', 'accessory'];
const rarityPrices = { Common: 15, Rare: 35, Epic: 75 };
const catalogRarityCounts = { Common: 6, Rare: 4, Epic: 2 };
const dailyRarityCounts = { Common: 3, Rare: 2, Epic: 1 };
const stockVersion = '3';

function getTimeZone(timeZone) {
  const candidate = typeof timeZone === 'string' ? timeZone : 'UTC';
  try { Intl.DateTimeFormat('en-US', { timeZone: candidate }).format(); return candidate; } catch { return 'UTC'; }
}

function getResetKey(timeZone, now = new Date()) {
  const parts = Object.fromEntries(Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' })
    .formatToParts(now).filter(({ type }) => type !== 'literal').map(({ type, value }) => [type, value]));
  const date = new Date(Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)));
  if (Number(parts.hour) < 12) date.setUTCDate(date.getUTCDate() - 1);
  return `${date.toISOString().slice(0, 10)}-v${stockVersion}`;
}

function attributesFor(rarity, gear, index) {
  const amount = rarity === 'Epic' ? 8 : rarity === 'Rare' ? 5 : 3;
  if (gear === 'weapon') return { strength: amount + (index % 2) };
  if (gear === 'armor') return { health: amount * 4 };
  if (gear === 'accessory') return index % 2 ? { speed: amount } : { mana: amount * 3 };
  return {};
}

function ensureCatalog(fighterClass) {
  const className = classNames[fighterClass];
  if (!className) return;
  const insert = db.prepare(`
    INSERT OR IGNORE INTO items (id, name, fighter_class, gear, rarity, attributes, mana_cost, cooldown, effect, combat_effect, price)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  rarities.forEach((rarity) => {
    for (let index = 1; index <= catalogRarityCounts[rarity]; index += 1) {
      const gear = gearCycle[(index - 1) % gearCycle.length];
      const names = {
        weapon: `${rarity} ${className} Weapon ${index}`,
        skill: `${rarity} ${className} Skill ${index}`,
        armor: `${rarity} ${className} Armor ${index}`,
        accessory: `${rarity} ${className} Relic ${index}`,
      };
      const isSkill = gear === 'skill';
      const effect = isSkill ? `A ${rarity.toLowerCase()} ${className.toLowerCase()} technique.` : `${rarity} gear for ${className}s.`;
      insert.run(`shop-${fighterClass}-${rarity.toLowerCase()}-${index}`, names[gear], fighterClass, gear, rarity, JSON.stringify(attributesFor(rarity, gear, index)), isSkill ? 15 + index * 2 : null, isSkill ? 2 : null, effect, null, rarityPrices[rarity]);
    }
  });
}

function parseAttributes(attributes) {
  try { return JSON.parse(attributes || '{}'); } catch { return {}; }
}

function getHistoryLimit(value) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? Math.max(1, Math.min(parsed, 100)) : 50;
}

function getOffers(userId, character, timeZone) {
  const resetKey = getResetKey(timeZone);
  ensureCatalog(character.fighter_class);
  const existing = db.prepare('SELECT id FROM character_shop_offers WHERE user_id = ? AND reset_key = ? LIMIT 1').get(userId, resetKey);
  if (!existing) {
    const catalog = db.prepare('SELECT id, price, rarity FROM items WHERE fighter_class = ? AND id LIKE ?').all(character.fighter_class, `shop-${character.fighter_class}-%`);
    const dailyStock = rarities.flatMap((rarity) => catalog
      .filter((item) => item.rarity === rarity)
      .sort(() => Math.random() - 0.5)
      .slice(0, dailyRarityCounts[rarity]));
    const insert = db.prepare('INSERT INTO character_shop_offers (id, user_id, reset_key, item_id, price) VALUES (?, ?, ?, ?, ?)');
    db.transaction(() => dailyStock.forEach((item) => insert.run(uuidv4(), userId, resetKey, item.id, item.price)))();
  }
  const offers = db.prepare(`
    SELECT o.id AS offer_id, o.price AS offer_price, o.sold_at, i.id, i.name, i.fighter_class, i.gear, i.rarity,
      i.attributes, i.mana_cost, i.cooldown, i.effect, i.combat_effect, i.price
    FROM character_shop_offers o JOIN items i ON i.id = o.item_id
    WHERE o.user_id = ? AND o.reset_key = ? AND i.fighter_class = ?
    ORDER BY CASE i.rarity WHEN 'Common' THEN 1 WHEN 'Rare' THEN 2 WHEN 'Epic' THEN 3 ELSE 4 END, i.gear, i.name
  `).all(userId, resetKey, character.fighter_class).map((offer) => ({ ...offer, attributes: parseAttributes(offer.attributes), sold: Boolean(offer.sold_at), price: offer.offer_price }));
  return { items: offers, resetTime: '12:00 PM', timeZone };
}

router.get('/regular', authMiddleware, (req, res) => {
  const character = findCharacterByUserId(req.userId);
  if (!character) return res.status(404).json({ error: 'Create your character before visiting the shop.' });
  return res.json({ character, ...getOffers(req.userId, character, getTimeZone(req.query.timeZone)) });
});

router.post('/regular/:offerId/buy', authMiddleware, (req, res) => {
  const character = findCharacterByUserId(req.userId);
  if (!character) return res.status(404).json({ error: 'Create your character before buying an item.' });
  const resetKey = getResetKey(getTimeZone(req.body?.timeZone));
  const purchase = db.transaction(() => {
    const offer = db.prepare(`SELECT o.id, o.item_id, o.price, o.sold_at, i.name, i.fighter_class, i.gear, i.rarity FROM character_shop_offers o JOIN items i ON i.id = o.item_id WHERE o.id = ? AND o.user_id = ? AND o.reset_key = ? AND i.fighter_class = ?`).get(req.params.offerId, req.userId, resetKey, character.fighter_class);
    if (!offer) return { error: 'This shop item is no longer available.', status: 404 };
    if (offer.sold_at) return { error: 'This item has already been sold.', status: 409 };
    if (character.gold < offer.price) return { error: 'You do not have enough gold for this item.', status: 400 };
    if (db.prepare('SELECT 1 FROM character_inventory WHERE character_id = ? AND item_id = ?').get(character.id, offer.item_id)) return { error: 'You already own this item.', status: 409 };
    const sold = db.prepare("UPDATE character_shop_offers SET sold_at = datetime('now') WHERE id = ? AND sold_at IS NULL").run(offer.id);
    if (!sold.changes) return { error: 'This item has already been sold.', status: 409 };
    db.prepare('UPDATE characters SET gold = gold - ? WHERE id = ?').run(offer.price, character.id);
    db.prepare('INSERT OR IGNORE INTO character_inventory (character_id, item_id) VALUES (?, ?)').run(character.id, offer.item_id);
    db.prepare(`
      INSERT INTO shop_transactions (
        id, user_id, character_id, item_id, item_name, item_class, item_gear,
        item_rarity, shop_type, action, gold_amount
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'regular', 'buy', ?)
    `).run(uuidv4(), req.userId, character.id, offer.item_id, offer.name, offer.fighter_class, offer.gear, offer.rarity, offer.price);
    return { character: findCharacterByUserId(req.userId), offerId: offer.id };
  })();
  if (purchase.error) return res.status(purchase.status).json({ error: purchase.error });
  return res.json(purchase);
});

router.get('/inventory', authMiddleware, (req, res) => {
  const character = findCharacterByUserId(req.userId);
  if (!character) return res.status(404).json({ error: 'Create your character before viewing your gear.' });
  const items = db.prepare(`
    SELECT i.id, i.name, i.fighter_class, i.gear, i.rarity, i.attributes, i.mana_cost, i.cooldown, i.effect, i.price,
      EXISTS(SELECT 1 FROM character_equipment e WHERE e.character_id = ci.character_id AND e.item_id = ci.item_id) AS equipped
    FROM character_inventory ci JOIN items i ON i.id = ci.item_id
    WHERE ci.character_id = ?
    ORDER BY CASE i.rarity WHEN 'Common' THEN 1 WHEN 'Rare' THEN 2 WHEN 'Epic' THEN 3 WHEN 'Legendary' THEN 4 ELSE 5 END, i.name
  `).all(character.id).map((item) => ({ ...item, attributes: parseAttributes(item.attributes), equipped: Boolean(item.equipped), sellPrice: item.price, canSell: ['Common', 'Rare', 'Epic'].includes(item.rarity) && !item.equipped }));
  return res.json({ character, items });
});

router.post('/inventory/sell', authMiddleware, (req, res) => {
  const character = findCharacterByUserId(req.userId);
  const itemIds = [...new Set(Array.isArray(req.body?.itemIds) ? req.body.itemIds.filter((id) => typeof id === 'string') : [])];
  if (!character) return res.status(404).json({ error: 'Create your character before selling gear.' });
  if (!itemIds.length) return res.status(400).json({ error: 'Select at least one item to sell.' });
  const sale = db.transaction(() => {
    const placeholders = itemIds.map(() => '?').join(',');
    const items = db.prepare(`SELECT i.id, i.name, i.fighter_class, i.gear, i.price, i.rarity, EXISTS(SELECT 1 FROM character_equipment e WHERE e.character_id = ci.character_id AND e.item_id = ci.item_id) AS equipped FROM character_inventory ci JOIN items i ON i.id = ci.item_id WHERE ci.character_id = ? AND i.id IN (${placeholders})`).all(character.id, ...itemIds);
    if (items.length !== itemIds.length || items.some((item) => !['Common', 'Rare', 'Epic'].includes(item.rarity))) return { error: 'Only Common, Rare, and Epic gear can be sold here.', status: 400 };
    if (items.some((item) => item.equipped)) return { error: 'Unequip gear before selling it.', status: 400 };
    const goldEarned = items.reduce((total, item) => total + item.price, 0);
    db.prepare(`DELETE FROM character_inventory WHERE character_id = ? AND item_id IN (${placeholders})`).run(character.id, ...itemIds);
    db.prepare('UPDATE characters SET gold = gold + ? WHERE id = ?').run(goldEarned, character.id);
    const insertTransaction = db.prepare(`
      INSERT INTO shop_transactions (
        id, user_id, character_id, item_id, item_name, item_class, item_gear,
        item_rarity, shop_type, action, gold_amount
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'regular', 'sell', ?)
    `);
    items.forEach((item) => insertTransaction.run(uuidv4(), req.userId, character.id, item.id, item.name, item.fighter_class, item.gear, item.rarity, item.price));
    return { character: findCharacterByUserId(req.userId), soldItemIds: itemIds, goldEarned };
  })();
  if (sale.error) return res.status(sale.status).json({ error: sale.error });
  return res.json(sale);
});

router.get('/history', authMiddleware, (req, res) => {
  const shopType = req.query.shopType === 'online' ? 'online' : 'regular';
  const limit = getHistoryLimit(req.query.limit);
  const transactions = db.prepare(`
    SELECT id, item_id, item_name, item_class, item_gear, item_rarity,
      shop_type, action, gold_amount, created_at
    FROM shop_transactions
    WHERE user_id = ? AND shop_type = ?
    ORDER BY created_at DESC
    LIMIT ?
  `).all(req.userId, shopType, limit).map((transaction) => ({
    id: transaction.id,
    itemId: transaction.item_id,
    itemName: transaction.item_name,
    itemClass: transaction.item_class,
    itemGear: transaction.item_gear,
    itemRarity: transaction.item_rarity,
    shopType: transaction.shop_type,
    action: transaction.action,
    goldAmount: transaction.gold_amount,
    createdAt: transaction.created_at,
  }));
  return res.json({ shopType, transactions });
});

export default router;
