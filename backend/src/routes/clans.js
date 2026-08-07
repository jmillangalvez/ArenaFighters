import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../database.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();
const clanNamePattern = /^[\p{L}\p{N}_ -]+$/u;

function getMembership(userId) {
  return db.prepare(`
    SELECT clan_memberships.*, clans.name, clans.visibility, clans.max_members,
      clans.leader_user_id, clans.created_at,
      (SELECT COUNT(*) FROM clan_memberships members WHERE members.clan_id = clans.id) AS member_count
    FROM clan_memberships
    JOIN clans ON clans.id = clan_memberships.clan_id
    WHERE clan_memberships.user_id = ?
  `).get(userId);
}

function getClanMembers(clanId) {
  return db.prepare(`
    SELECT users.id AS user_id, characters.id AS character_id, characters.name,
      characters.fighter_class, characters.level, characters.appearance,
      clan_memberships.role, clan_memberships.joined_at
    FROM clan_memberships
    JOIN users ON users.id = clan_memberships.user_id
    JOIN characters ON characters.user_id = users.id
    WHERE clan_memberships.clan_id = ?
    ORDER BY CASE clan_memberships.role WHEN 'leader' THEN 0 ELSE 1 END,
      clan_memberships.joined_at, characters.name COLLATE NOCASE
  `).all(clanId);
}

function getPendingRequests(clanId) {
  return db.prepare(`
    SELECT clan_join_requests.id, clan_join_requests.created_at,
      users.id AS user_id, characters.id AS character_id, characters.name,
      characters.fighter_class, characters.level, characters.appearance
    FROM clan_join_requests
    JOIN users ON users.id = clan_join_requests.user_id
    JOIN characters ON characters.user_id = users.id
    WHERE clan_join_requests.clan_id = ? AND clan_join_requests.status = 'pending'
    ORDER BY clan_join_requests.created_at
  `).all(clanId);
}

function getCharacterName(userId) {
  return db.prepare('SELECT name FROM characters WHERE user_id = ?').get(userId)?.name || 'A fighter';
}

function addSystemMessage(clanId, actorUserId, body) {
  db.prepare(`
    INSERT INTO clan_messages (id, clan_id, sender_user_id, message_type, body)
    VALUES (?, ?, ?, 'system', ?)
  `).run(uuidv4(), clanId, actorUserId, body);
}

router.get('/me', authMiddleware, (req, res) => {
  const membership = getMembership(req.userId);
  if (!membership) return res.json({ clan: null, currentUserId: req.userId });
  const clan = {
    id: membership.clan_id,
    name: membership.name,
    visibility: membership.visibility,
    max_members: membership.max_members,
    member_count: membership.member_count,
    leader_user_id: membership.leader_user_id,
    created_at: membership.created_at,
  };
  const joinRequests = membership.role === 'leader' && membership.visibility === 'private'
    ? getPendingRequests(membership.clan_id)
    : [];
  return res.json({
    clan,
    membership: { role: membership.role, joined_at: membership.joined_at },
    members: getClanMembers(membership.clan_id),
    joinRequests,
    currentUserId: req.userId,
  });
});

router.get('/search', authMiddleware, (req, res) => {
  if (getMembership(req.userId)) return res.status(409).json({ error: 'Leave your current clan before joining another one' });
  const query = String(req.query.q || '').trim();
  if (query.length > 40) return res.status(400).json({ error: 'Search text is too long' });
  const clans = db.prepare(`
    SELECT clans.id, clans.name, clans.visibility, clans.max_members,
      (SELECT COUNT(*) FROM clan_memberships WHERE clan_id = clans.id) AS member_count,
      CASE WHEN EXISTS (
        SELECT 1 FROM clan_join_requests
        WHERE clan_id = clans.id AND user_id = @userId AND status = 'pending'
      ) THEN 'pending' ELSE 'none' END AS join_status
    FROM clans
    WHERE @query = '' OR clans.name LIKE @search ESCAPE '!'
    ORDER BY CASE WHEN lower(clans.name) = lower(@query) THEN 0 ELSE 1 END,
      member_count DESC, clans.name COLLATE NOCASE
    LIMIT 50
  `).all({
    userId: req.userId,
    query,
    search: `%${query.replace(/[!%_]/g, '!$&')}%`,
  });
  return res.json({ clans });
});

const createClan = db.transaction((userId, name, visibility) => {
  if (getMembership(userId)) return { error: 'You already belong to a clan', status: 409 };
  const clan = { id: uuidv4(), name, visibility, leaderUserId: userId };
  db.prepare(`
    INSERT INTO clans (id, name, visibility, leader_user_id)
    VALUES (@id, @name, @visibility, @leaderUserId)
  `).run(clan);
  db.prepare(`
    INSERT INTO clan_memberships (clan_id, user_id, role) VALUES (?, ?, 'leader')
  `).run(clan.id, userId);
  db.prepare(`
    UPDATE clan_join_requests SET status = 'rejected', responded_at = datetime('now')
    WHERE user_id = ? AND status = 'pending'
  `).run(userId);
  return { clanId: clan.id };
});

router.post('/', authMiddleware, (req, res) => {
  const name = String(req.body.name || '').trim();
  const visibility = req.body.visibility;
  if (name.length < 3 || name.length > 24) return res.status(400).json({ error: 'Clan name must be between 3 and 24 characters' });
  if (!clanNamePattern.test(name)) return res.status(400).json({ error: 'Use letters, numbers, spaces, underscores, or hyphens only' });
  if (!['public', 'private'].includes(visibility)) return res.status(400).json({ error: 'Choose a public or private clan' });
  try {
    const result = createClan(req.userId, name, visibility);
    if (result.error) return res.status(result.status).json({ error: result.error });
    return res.status(201).json({ clanId: result.clanId, joined: true });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') return res.status(409).json({ error: 'That clan name is already taken' });
    console.error('Clan creation error:', error);
    return res.status(500).json({ error: 'Unable to create the clan. Please try again.' });
  }
});

const joinClan = db.transaction((userId, clanId) => {
  if (getMembership(userId)) return { error: 'You already belong to a clan', status: 409 };
  const clan = db.prepare(`
    SELECT clans.*, (SELECT COUNT(*) FROM clan_memberships WHERE clan_id = clans.id) AS member_count
    FROM clans WHERE id = ?
  `).get(clanId);
  if (!clan) return { error: 'Clan not found', status: 404 };
  if (clan.member_count >= clan.max_members) return { error: 'This clan is full', status: 409 };
  if (clan.visibility === 'public') {
    db.prepare('INSERT INTO clan_memberships (clan_id, user_id) VALUES (?, ?)').run(clanId, userId);
    db.prepare(`
      UPDATE clan_join_requests
      SET status = CASE WHEN clan_id = ? THEN 'accepted' ELSE 'rejected' END,
        responded_at = datetime('now')
      WHERE user_id = ? AND status = 'pending'
    `).run(clanId, userId);
    addSystemMessage(clanId, userId, `${getCharacterName(userId)} joined the clan`);
    return { joined: true };
  }
  const pending = db.prepare(`SELECT id FROM clan_join_requests WHERE clan_id = ? AND user_id = ? AND status = 'pending'`).get(clanId, userId);
  if (pending) return { requested: true, requestId: pending.id };
  const requestId = uuidv4();
  db.prepare('INSERT INTO clan_join_requests (id, clan_id, user_id) VALUES (?, ?, ?)').run(requestId, clanId, userId);
  return { requested: true, requestId };
});

router.post('/:clanId/join', authMiddleware, (req, res) => {
  const result = joinClan(req.userId, req.params.clanId);
  if (result.error) return res.status(result.status).json({ error: result.error });
  return res.status(result.joined ? 200 : 202).json(result);
});

const respondToJoinRequest = db.transaction((leaderUserId, clanId, requestId, action) => {
  const clan = db.prepare('SELECT * FROM clans WHERE id = ? AND leader_user_id = ?').get(clanId, leaderUserId);
  if (!clan) return { error: 'Only the clan leader can manage requests', status: 403 };
  const request = db.prepare(`SELECT * FROM clan_join_requests WHERE id = ? AND clan_id = ? AND status = 'pending'`).get(requestId, clanId);
  if (!request) return { error: 'Join request not found', status: 404 };
  if (action === 'reject') {
    db.prepare(`UPDATE clan_join_requests SET status = 'rejected', responded_at = datetime('now') WHERE id = ?`).run(requestId);
    return { status: 'rejected' };
  }
  const count = db.prepare('SELECT COUNT(*) AS count FROM clan_memberships WHERE clan_id = ?').get(clanId).count;
  if (count >= clan.max_members) return { error: 'This clan is full', status: 409 };
  if (getMembership(request.user_id)) return { error: 'That fighter has already joined a clan', status: 409 };
  db.prepare('INSERT INTO clan_memberships (clan_id, user_id) VALUES (?, ?)').run(clanId, request.user_id);
  db.prepare(`
    UPDATE clan_join_requests
    SET status = CASE WHEN id = ? THEN 'accepted' ELSE 'rejected' END,
      responded_at = datetime('now')
    WHERE user_id = ? AND status = 'pending'
  `).run(requestId, request.user_id);
  addSystemMessage(clanId, request.user_id, `${getCharacterName(request.user_id)} joined the clan`);
  return { status: 'accepted' };
});

router.post('/:clanId/requests/:requestId/respond', authMiddleware, (req, res) => {
  const action = req.body.action;
  if (!['accept', 'reject'].includes(action)) return res.status(400).json({ error: 'Choose accept or reject' });
  const result = respondToJoinRequest(req.userId, req.params.clanId, req.params.requestId, action);
  if (result.error) return res.status(result.status).json({ error: result.error });
  return res.json(result);
});

const leaveClan = db.transaction((userId) => {
  const membership = getMembership(userId);
  if (!membership) return { error: 'You do not belong to a clan', status: 404 };
  if (membership.role !== 'leader') {
    db.prepare('DELETE FROM clan_memberships WHERE clan_id = ? AND user_id = ?').run(membership.clan_id, userId);
    addSystemMessage(membership.clan_id, userId, `${getCharacterName(userId)} left the clan`);
    return { left: true, clanDeleted: false };
  }
  const successor = db.prepare(`
    SELECT user_id FROM clan_memberships
    WHERE clan_id = ? AND user_id <> ? ORDER BY joined_at, user_id LIMIT 1
  `).get(membership.clan_id, userId);
  if (!successor) {
    db.prepare('DELETE FROM clans WHERE id = ?').run(membership.clan_id);
    return { left: true, clanDeleted: true };
  }
  db.prepare(`UPDATE clan_memberships SET role = 'leader' WHERE clan_id = ? AND user_id = ?`).run(membership.clan_id, successor.user_id);
  db.prepare('UPDATE clans SET leader_user_id = ? WHERE id = ?').run(successor.user_id, membership.clan_id);
  db.prepare('DELETE FROM clan_memberships WHERE clan_id = ? AND user_id = ?').run(membership.clan_id, userId);
  addSystemMessage(membership.clan_id, userId, `${getCharacterName(userId)} left the clan`);
  return { left: true, clanDeleted: false, newLeaderUserId: successor.user_id };
});

router.post('/:clanId/leave', authMiddleware, (req, res) => {
  const membership = getMembership(req.userId);
  if (!membership || membership.clan_id !== req.params.clanId) return res.status(404).json({ error: 'Clan not found' });
  const result = leaveClan(req.userId);
  if (result.error) return res.status(result.status).json({ error: result.error });
  return res.json(result);
});

router.delete('/:clanId/members/:memberUserId', authMiddleware, (req, res) => {
  const clan = db.prepare('SELECT * FROM clans WHERE id = ? AND leader_user_id = ?').get(req.params.clanId, req.userId);
  if (!clan) return res.status(403).json({ error: 'Only the clan leader can remove members' });
  if (req.params.memberUserId === req.userId) return res.status(400).json({ error: 'Use Leave clan to leave your own clan' });
  const memberName = getCharacterName(req.params.memberUserId);
  const removed = db.prepare(`DELETE FROM clan_memberships WHERE clan_id = ? AND user_id = ?`).run(req.params.clanId, req.params.memberUserId);
  if (!removed.changes) return res.status(404).json({ error: 'Clan member not found' });
  addSystemMessage(req.params.clanId, req.params.memberUserId, `${memberName} was removed from the clan`);
  return res.json({ removed: true });
});

function getMessageMembership(userId, clanId) {
  return db.prepare('SELECT 1 FROM clan_memberships WHERE user_id = ? AND clan_id = ?').get(userId, clanId);
}

router.get('/:clanId/messages', authMiddleware, (req, res) => {
  if (!getMessageMembership(req.userId, req.params.clanId)) return res.status(403).json({ error: 'Join this clan to view its chat' });
  const messages = db.prepare(`
    SELECT * FROM (
      SELECT clan_messages.id, clan_messages.sender_user_id, clan_messages.message_type, clan_messages.body,
        clan_messages.created_at, characters.name AS sender_name
      FROM clan_messages
      JOIN characters ON characters.user_id = clan_messages.sender_user_id
      WHERE clan_messages.clan_id = ?
      ORDER BY clan_messages.created_at DESC, clan_messages.rowid DESC LIMIT 100
    ) ORDER BY created_at, id
  `).all(req.params.clanId);
  return res.json({ messages, currentUserId: req.userId });
});

router.post('/:clanId/messages', authMiddleware, (req, res) => {
  if (!getMessageMembership(req.userId, req.params.clanId)) return res.status(403).json({ error: 'Join this clan to send messages' });
  const body = String(req.body.body || '').trim();
  if (!body || body.length > 1000) return res.status(400).json({ error: 'Messages must be between 1 and 1000 characters' });
  const id = uuidv4();
  db.prepare('INSERT INTO clan_messages (id, clan_id, sender_user_id, body) VALUES (?, ?, ?, ?)').run(id, req.params.clanId, req.userId, body);
  const message = db.prepare(`
    SELECT clan_messages.id, clan_messages.sender_user_id, clan_messages.message_type, clan_messages.body,
      clan_messages.created_at, characters.name AS sender_name
    FROM clan_messages JOIN characters ON characters.user_id = clan_messages.sender_user_id
    WHERE clan_messages.id = ?
  `).get(id);
  return res.status(201).json({ message });
});

export default router;
