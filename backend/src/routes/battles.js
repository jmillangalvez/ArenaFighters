import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../database.js';
import { authMiddleware } from '../middleware/auth.js';
import { awardBattleRewards, findCharacterByName, findCharacterByUserId, getBattleCombatant, getEffectiveStats, getEquipment } from '../models/user.js';
import { simulateBattle } from '../services/battle-engine.js';

const router = Router();
const DAILY_BATTLE_LIMIT = 3;
const MATCH_CANDIDATE_LIMIT = 50;
// Temporary development switch. Disable this when daily battle limits return.
const UNLIMITED_BATTLES_FOR_TESTING = true;

function getTimeZone(timeZone) {
  const candidate = typeof timeZone === 'string' ? timeZone : 'UTC';
  try {
    Intl.DateTimeFormat('en-US', { timeZone: candidate }).format();
    return candidate;
  } catch {
    return 'UTC';
  }
}

function getBattleResetKey(timeZone, now = new Date()) {
  const parts = Object.fromEntries(Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now).filter(({ type }) => type !== 'literal').map(({ type, value }) => [type, value]));
  const currentDay = new Date(Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)));
  if (Number(parts.hour) < 12) currentDay.setUTCDate(currentDay.getUTCDate() - 1);
  return currentDay.toISOString().slice(0, 10);
}

function getBattleAllowance(userId, requestedTimeZone) {
  const timeZone = getTimeZone(requestedTimeZone);
  const resetKey = getBattleResetKey(timeZone);
  if (UNLIMITED_BATTLES_FOR_TESTING) {
    return { limit: DAILY_BATTLE_LIMIT, used: 0, remaining: DAILY_BATTLE_LIMIT, resetTime: '12:00 PM', timeZone, unlimited: true };
  }
  const usage = db.prepare('SELECT reset_key, battles_used FROM character_battle_allowances WHERE user_id = ?').get(userId);
  const used = usage?.reset_key === resetKey ? Math.min(usage.battles_used, DAILY_BATTLE_LIMIT) : 0;
  return { limit: DAILY_BATTLE_LIMIT, used, remaining: DAILY_BATTLE_LIMIT - used, resetTime: '12:00 PM', timeZone };
}

function parseJson(value, fallback = {}) {
  try { return value ? JSON.parse(value) : fallback; } catch { return fallback; }
}

function getHistoryLimit(value) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? Math.max(1, Math.min(parsed, 100)) : 50;
}

function consumeBattle(userId, requestedTimeZone) {
  const allowance = getBattleAllowance(userId, requestedTimeZone);
  if (allowance.unlimited) return { allowance };
  if (allowance.remaining < 1) return { error: 'Your daily battles are used. Come back after 12:00 PM.', allowance };

  const nextAllowance = { ...allowance, used: allowance.used + 1, remaining: allowance.remaining - 1 };
  db.prepare(`
    INSERT INTO character_battle_allowances (user_id, reset_key, battles_used, time_zone, updated_at)
    VALUES (?, ?, ?, ?, datetime('now'))
    ON CONFLICT(user_id) DO UPDATE SET
      reset_key = excluded.reset_key,
      battles_used = excluded.battles_used,
      time_zone = excluded.time_zone,
      updated_at = excluded.updated_at
  `).run(userId, getBattleResetKey(nextAllowance.timeZone), nextAllowance.used, nextAllowance.timeZone);
  return { allowance: nextAllowance };
}

function getCandidateLevels(level) {
  const levels = [level];
  for (let distance = 1; distance < 100; distance += 1) {
    if (level - distance >= 1) levels.push(level - distance);
    if (level + distance <= 100) levels.push(level + distance);
  }
  return levels;
}

function getCandidateSample(userId, playerCharacterId, resetKey, level) {
  const cursor = Math.random();
  const getCandidatesFromRange = db.prepare(`
    SELECT c.* FROM characters c
    WHERE c.level = ? AND c.id <> ?
      AND c.matchmaking_key >= ?
      AND NOT EXISTS (
        SELECT 1 FROM character_daily_opponents history
        WHERE history.user_id = ? AND history.reset_key = ? AND history.opponent_character_id = c.id
      )
    ORDER BY c.matchmaking_key
    LIMIT ?
  `);
  const firstCandidates = getCandidatesFromRange.all(level, playerCharacterId, cursor, userId, resetKey, MATCH_CANDIDATE_LIMIT);
  if (firstCandidates.length >= MATCH_CANDIDATE_LIMIT) return firstCandidates;

  const remaining = MATCH_CANDIDATE_LIMIT - firstCandidates.length;
  const getWrappedCandidates = db.prepare(`
    SELECT c.* FROM characters c
    WHERE c.level = ? AND c.id <> ?
      AND c.matchmaking_key < ?
      AND NOT EXISTS (
        SELECT 1 FROM character_daily_opponents history
        WHERE history.user_id = ? AND history.reset_key = ? AND history.opponent_character_id = c.id
      )
    ORDER BY c.matchmaking_key
    LIMIT ?
  `);
  return firstCandidates.concat(getWrappedCandidates.all(level, playerCharacterId, cursor, userId, resetKey, remaining));
}

function findMatchmadeOpponent(player, timeZone) {
  const resetKey = getBattleResetKey(timeZone);
  for (const level of getCandidateLevels(player.level)) {
    const candidates = getCandidateSample(player.user_id, player.id, resetKey, level);
    if (!candidates.length) continue;
    const playerStats = getEffectiveStats(player);
    const playerPower = playerStats.health + playerStats.strength;
    const opponent = candidates
      .map((candidate) => {
        const stats = getEffectiveStats(candidate);
        return { candidate, stats, powerDifference: Math.abs(playerPower - (stats.health + stats.strength)) };
      })
      .sort((left, right) => left.powerDifference - right.powerDifference)[0];
    return { character: opponent.candidate, stats: opponent.stats, equipment: getEquipment(opponent.candidate.id) };
  }
  return null;
}

router.get('/test-opponent', authMiddleware, (_req, res) => {
  const character = findCharacterByName('testUser');
  if (!character) {
    return res.status(503).json({ error: 'The test opponent is not ready yet.' });
  }

  return res.json({
    character,
    stats: getEffectiveStats(character),
    equipment: getEquipment(character.id),
  });
});

router.get('/allowance', authMiddleware, (req, res) => {
  if (!findCharacterByUserId(req.userId)) return res.status(404).json({ error: 'Create your character before viewing battle availability.' });
  return res.json(getBattleAllowance(req.userId, req.query.timeZone));
});

router.post('/matchmaking/start', authMiddleware, (req, res) => {
  const player = findCharacterByUserId(req.userId);
  if (!player) return res.status(404).json({ error: 'Create your character before starting a battle.' });
  const createBattle = db.transaction(() => {
    const timeZone = getTimeZone(req.body?.timeZone);
    if (UNLIMITED_BATTLES_FOR_TESTING) {
      db.prepare('DELETE FROM character_daily_opponents WHERE user_id = ?').run(req.userId);
    }
    const opponent = findMatchmadeOpponent(player, timeZone);
    if (!opponent) return { error: 'No eligible opponents are available right now.', status: 503 };
    const consumption = consumeBattle(req.userId, req.body?.timeZone);
    if (consumption.error) return consumption;
    const battle = simulateBattle({ player: getBattleCombatant(player), opponent: getBattleCombatant(opponent.character) });
    const reward = awardBattleRewards(req.userId, battle.winner, opponent.character);
    if (reward.error) return reward;
    const summary = { winner: battle.winner, ...reward };
    const battleId = uuidv4();
    db.prepare(`
      INSERT INTO battle_results (
        id, user_id, battle_json, summary_json, resolved_at,
        opponent_character_id, opponent_name, opponent_class, opponent_level
      ) VALUES (?, ?, ?, ?, datetime('now'), ?, ?, ?, ?)
    `).run(
      battleId,
      req.userId,
      JSON.stringify(battle),
      JSON.stringify(summary),
      opponent.character.id,
      opponent.character.name,
      opponent.character.fighter_class,
      opponent.character.level,
    );
    if (!UNLIMITED_BATTLES_FOR_TESTING) {
      db.prepare('DELETE FROM character_daily_opponents WHERE user_id = ? AND reset_key <> ?').run(req.userId, getBattleResetKey(timeZone));
      db.prepare('INSERT INTO character_daily_opponents (user_id, reset_key, opponent_character_id) VALUES (?, ?, ?)').run(req.userId, getBattleResetKey(timeZone), opponent.character.id);
    }
    return { battleId, battle, opponent, battleAllowance: consumption.allowance, summary };
  });
  const result = createBattle();
  if (result.error) return res.status(result.status || 429).json({ error: result.error, battleAllowance: result.allowance });
  return res.json(result);
});

router.post('/test-opponent/resolve', authMiddleware, (req, res) => {
  const battleId = String(req.body?.battleId || '');
  const resolveBattle = db.transaction(() => {
    const result = db.prepare('SELECT battle_json, summary_json FROM battle_results WHERE id = ? AND user_id = ?').get(battleId, req.userId);
    if (!result) return { error: 'This battle could not be found.' };
    if (result.summary_json) return { summary: JSON.parse(result.summary_json) };

    const battle = JSON.parse(result.battle_json);
    const reward = awardBattleRewards(req.userId, battle.winner);
    if (reward.error) return reward;
    const summary = { winner: battle.winner, ...reward };
    db.prepare("UPDATE battle_results SET summary_json = ?, resolved_at = datetime('now') WHERE id = ?").run(JSON.stringify(summary), battleId);
    return { summary };
  });

  const result = resolveBattle();
  if (result.error) return res.status(404).json({ error: result.error });
  return res.json(result.summary);
});

router.get('/pending-summary', authMiddleware, (req, res) => {
  const result = db.prepare(`
    SELECT id, summary_json FROM battle_results
    WHERE user_id = ? AND summary_json IS NOT NULL AND viewed_at IS NULL
    ORDER BY resolved_at ASC, created_at ASC
    LIMIT 1
  `).get(req.userId);
  if (!result) return res.json({ summary: null });
  return res.json({ battleId: result.id, summary: JSON.parse(result.summary_json) });
});

router.get('/history', authMiddleware, (req, res) => {
  const limit = getHistoryLimit(req.query.limit);
  const rows = db.prepare(`
    SELECT id, summary_json, opponent_character_id, opponent_name, opponent_class,
      opponent_level, resolved_at, created_at
    FROM battle_results
    WHERE user_id = ? AND summary_json IS NOT NULL
    ORDER BY COALESCE(resolved_at, created_at) DESC, created_at DESC
    LIMIT ?
  `).all(req.userId, limit);
  const battles = rows.map((row) => {
    const summary = parseJson(row.summary_json);
    return {
      id: row.id,
      outcome: summary.winner === 'player' ? 'victory' : summary.winner === 'opponent' ? 'defeat' : 'draw',
      opponent: {
        id: row.opponent_character_id,
        name: row.opponent_name || 'Opponent',
        fighterClass: row.opponent_class,
        level: row.opponent_level,
      },
      experienceAwarded: summary.experienceAwarded ?? 0,
      goldAwarded: summary.goldAwarded ?? 0,
      createdAt: row.resolved_at || row.created_at,
    };
  });
  return res.json({ battles });
});

router.post('/results/:battleId/viewed', authMiddleware, (req, res) => {
  const update = db.prepare(`
    UPDATE battle_results SET viewed_at = datetime('now')
    WHERE id = ? AND user_id = ? AND summary_json IS NOT NULL
  `).run(req.params.battleId, req.userId);
  if (!update.changes) return res.status(404).json({ error: 'This battle summary could not be found.' });
  return res.status(204).end();
});

export default router;
