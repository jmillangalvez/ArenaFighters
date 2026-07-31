import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { completeTutorial, createCharacter, findCharacterByUserId } from '../models/user.js';

const router = Router();
const starterAppearances = new Set(['ember', 'sage', 'slate', 'violet']);
const characterNamePattern = /^[\p{L}\p{N}_ -]+$/u;

router.post('/', authMiddleware, (req, res) => {
  const name = req.body.name?.trim();
  const { appearance } = req.body;

  if (!name || name.length < 3 || name.length > 20) {
    return res.status(400).json({ error: 'Character name must be between 3 and 20 characters' });
  }
  if (!characterNamePattern.test(name)) {
    return res.status(400).json({ error: 'Use letters, numbers, spaces, underscores, or hyphens only' });
  }
  if (!starterAppearances.has(appearance)) {
    return res.status(400).json({ error: 'Choose a valid starter appearance' });
  }
  if (findCharacterByUserId(req.userId)) {
    return res.status(409).json({ error: 'This account already has a character' });
  }

  try {
    const character = createCharacter({ userId: req.userId, name, appearance });
    return res.status(201).json({ character });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ error: 'That character name is already taken' });
    }
    console.error('Character creation error:', error);
    return res.status(500).json({ error: 'Unable to create your character. Please try again.' });
  }
});

router.post('/tutorial/complete', authMiddleware, (req, res) => {
  const character = findCharacterByUserId(req.userId);
  if (!character) {
    return res.status(404).json({ error: 'Create your character before completing the tutorial' });
  }

  return res.json({ character: completeTutorial(req.userId) });
});

export default router;
