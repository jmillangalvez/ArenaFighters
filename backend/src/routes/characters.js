import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { completeTutorial, createCharacter, equipItem, findCharacterByUserId, getCompatibleInventory, getEffectiveStats, getEquipment, getLevelProgress, getStatUpgradeOptions, unequipItem, upgradeCharacterStat } from '../models/user.js';

const router = Router();
const fighterClasses = new Set(['warrior', 'assassin', 'mage', 'archer']);
const characterNamePattern = /^[\p{L}\p{N}_ -]+$/u;

router.post('/', authMiddleware, (req, res) => {
  const name = req.body.name?.trim();
  const { fighterClass } = req.body;

  if (!name || name.length < 3 || name.length > 20) {
    return res.status(400).json({ error: 'Character name must be between 3 and 20 characters' });
  }
  if (!characterNamePattern.test(name)) {
    return res.status(400).json({ error: 'Use letters, numbers, spaces, underscores, or hyphens only' });
  }
  if (!fighterClasses.has(fighterClass)) {
    return res.status(400).json({ error: 'Choose a valid fighter class' });
  }
  if (findCharacterByUserId(req.userId)) {
    return res.status(409).json({ error: 'This account already has a character' });
  }

  try {
    const character = createCharacter({ userId: req.userId, name, fighterClass });
    return res.status(201).json({ character });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ error: 'That character name is already taken' });
    }
    console.error('Character creation error:', error);
    return res.status(500).json({ error: 'Unable to create your character. Please try again.' });
  }
});

router.get('/me', authMiddleware, (req, res) => {
  const character = findCharacterByUserId(req.userId);
  if (!character) {
    return res.status(404).json({ error: 'Create your character before viewing your profile' });
  }

  return res.json({
    character,
    equipment: getEquipment(character.id),
    stats: getEffectiveStats(character),
    levelProgress: getLevelProgress(character),
    levelUpOptions: getStatUpgradeOptions(character),
  });
});

const gearSlots = new Set(['weapon', 'skill', 'armor', 'accessory']);
router.get('/me/inventory', authMiddleware, (req, res) => {
  const character = findCharacterByUserId(req.userId);
  const { gear } = req.query;
  if (!character || !gearSlots.has(gear)) return res.status(400).json({ error: 'Choose a valid equipment slot' });
  return res.json({
    items: getCompatibleInventory(character.id, character.fighter_class, gear),
    equippedItem: getEquipment(character.id)[gear],
  });
});
router.put('/me/equipment/:gear', authMiddleware, (req, res) => {
  const character = findCharacterByUserId(req.userId); const { gear } = req.params;
  if (!character || !gearSlots.has(gear)) return res.status(400).json({ error: 'Choose a valid equipment slot' });
  if (!req.body.itemId) { unequipItem(character.id, gear); return res.json({ equipment: getEquipment(character.id), stats: getEffectiveStats(character) }); }
  if (!equipItem(character.id, req.body.itemId, character.fighter_class, gear)) return res.status(400).json({ error: 'That item cannot be equipped here' });
  return res.json({ equipment: getEquipment(character.id), stats: getEffectiveStats(character) });
});

router.post('/me/stats/upgrade', authMiddleware, (req, res) => {
  const result = upgradeCharacterStat(req.userId, req.body.stat);
  if (result.error) return res.status(400).json({ error: result.error });
  return res.json({
    character: result.character,
    stats: getEffectiveStats(result.character),
    levelUpOptions: getStatUpgradeOptions(result.character),
  });
});

router.post('/tutorial/complete', authMiddleware, (req, res) => {
  const character = findCharacterByUserId(req.userId);
  if (!character) {
    return res.status(404).json({ error: 'Create your character before completing the tutorial' });
  }

  return res.json({ character: completeTutorial(req.userId) });
});

export default router;
