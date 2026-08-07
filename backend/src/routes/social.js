import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../database.js';
import { authMiddleware } from '../middleware/auth.js';
import { getEffectiveStats, getEquipment } from '../models/user.js';

const router = Router();

function relationshipPair(userId, otherUserId) {
  return userId < otherUserId ? [userId, otherUserId] : [otherUserId, userId];
}

function relationshipKey(userId, otherUserId) {
  return relationshipPair(userId, otherUserId).join(':');
}

function areFriends(userId, otherUserId) {
  const [userOneId, userTwoId] = relationshipPair(userId, otherUserId);
  return Boolean(db.prepare(`
    SELECT 1 FROM friendships WHERE user_one_id = ? AND user_two_id = ?
  `).get(userOneId, userTwoId));
}

function getFriend(userId, friendUserId) {
  if (!areFriends(userId, friendUserId)) return null;
  return db.prepare(`
    SELECT users.id AS user_id, characters.id AS character_id, characters.name,
      characters.fighter_class, characters.level, characters.appearance
    FROM users
    JOIN characters ON characters.user_id = users.id
    WHERE users.id = ?
  `).get(friendUserId);
}

router.get('/summary', authMiddleware, (req, res) => {
  const friends = db.prepare(`
    WITH friend_ids AS (
      SELECT CASE WHEN user_one_id = @userId THEN user_two_id ELSE user_one_id END AS friend_user_id
      FROM friendships
      WHERE user_one_id = @userId OR user_two_id = @userId
    )
    SELECT users.id AS user_id, characters.id AS character_id, characters.name,
      characters.fighter_class, characters.level, characters.appearance,
      (
        SELECT body FROM direct_messages
        WHERE (sender_user_id = @userId AND recipient_user_id = users.id)
           OR (sender_user_id = users.id AND recipient_user_id = @userId)
        ORDER BY created_at DESC, rowid DESC LIMIT 1
      ) AS last_message,
      (
        SELECT sender_user_id FROM direct_messages
        WHERE (sender_user_id = @userId AND recipient_user_id = users.id)
           OR (sender_user_id = users.id AND recipient_user_id = @userId)
        ORDER BY created_at DESC, rowid DESC LIMIT 1
      ) AS last_message_sender_id,
      (
        SELECT created_at FROM direct_messages
        WHERE (sender_user_id = @userId AND recipient_user_id = users.id)
           OR (sender_user_id = users.id AND recipient_user_id = @userId)
        ORDER BY created_at DESC, rowid DESC LIMIT 1
      ) AS last_message_at,
      (
        SELECT COUNT(*) FROM direct_messages
        WHERE sender_user_id = users.id AND recipient_user_id = @userId AND read_at IS NULL
      ) AS unread_count
    FROM friend_ids
    JOIN users ON users.id = friend_ids.friend_user_id
    JOIN characters ON characters.user_id = users.id
    ORDER BY last_message_at IS NULL, last_message_at DESC, characters.name COLLATE NOCASE
  `).all({ userId: req.userId });

  const incomingRequestCount = db.prepare(`
    SELECT COUNT(*) AS count FROM friend_requests
    WHERE recipient_user_id = ? AND status = 'pending'
  `).get(req.userId).count;

  return res.json({ friends, incomingRequestCount, currentUserId: req.userId });
});

router.get('/leaderboard', authMiddleware, (req, res) => {
  const entries = db.prepare(`
    SELECT users.id AS user_id, characters.id AS character_id, characters.name,
      characters.fighter_class, characters.level, characters.appearance
    FROM users
    JOIN characters ON characters.user_id = users.id
    ORDER BY characters.level DESC,
      users.created_at IS NULL,
      users.created_at ASC,
      users.rowid ASC
    LIMIT 100
  `).all().map((entry, index) => ({ ...entry, rank: index + 1 }));

  return res.json({ entries, currentUserId: req.userId });
});

router.get('/users/search', authMiddleware, (req, res) => {
  const query = String(req.query.q || '').trim();
  if (!query) return res.json({ users: [] });
  if (query.length > 40) return res.status(400).json({ error: 'Search text is too long' });

  const users = db.prepare(`
    SELECT users.id AS user_id, characters.id AS character_id, characters.name,
      characters.fighter_class, characters.level, characters.appearance,
      CASE
        WHEN EXISTS (
          SELECT 1 FROM friendships
          WHERE (user_one_id = @userId AND user_two_id = users.id)
             OR (user_one_id = users.id AND user_two_id = @userId)
        ) THEN 'friends'
        WHEN EXISTS (
          SELECT 1 FROM friend_requests
          WHERE sender_user_id = @userId AND recipient_user_id = users.id AND status = 'pending'
        ) THEN 'outgoing'
        WHEN EXISTS (
          SELECT 1 FROM friend_requests
          WHERE sender_user_id = users.id AND recipient_user_id = @userId AND status = 'pending'
        ) THEN 'incoming'
        ELSE 'none'
      END AS relationship
    FROM users
    JOIN characters ON characters.user_id = users.id
    WHERE users.id <> @userId AND characters.name LIKE @search ESCAPE '!'
    ORDER BY CASE WHEN lower(characters.name) = lower(@query) THEN 0 ELSE 1 END,
      characters.name COLLATE NOCASE
    LIMIT 30
  `).all({
    userId: req.userId,
    query,
    search: `%${query.replace(/[!%_]/g, '!$&')}%`,
  });

  return res.json({ users });
});

router.get('/users/:userId/profile', authMiddleware, (req, res) => {
  const targetUserId = req.params.userId;
  const character = db.prepare('SELECT * FROM characters WHERE user_id = ?').get(targetUserId);
  if (!character) return res.status(404).json({ error: 'Fighter not found' });
  return res.json({
    character,
    stats: getEffectiveStats(character),
    equipment: getEquipment(character.id),
    userId: targetUserId,
  });
});

router.get('/friends/requests', authMiddleware, (req, res) => {
  const requests = db.prepare(`
    SELECT friend_requests.id, friend_requests.created_at,
      users.id AS user_id, characters.id AS character_id, characters.name,
      characters.fighter_class, characters.level, characters.appearance
    FROM friend_requests
    JOIN users ON users.id = friend_requests.sender_user_id
    JOIN characters ON characters.user_id = users.id
    WHERE friend_requests.recipient_user_id = ? AND friend_requests.status = 'pending'
    ORDER BY friend_requests.created_at DESC
  `).all(req.userId);
  return res.json({ requests });
});

router.post('/friends/requests', authMiddleware, (req, res) => {
  const characterId = String(req.body.characterId || '');
  const target = db.prepare('SELECT user_id, name FROM characters WHERE id = ?').get(characterId);
  if (!target) return res.status(404).json({ error: 'Fighter not found' });
  if (target.user_id === req.userId) return res.status(400).json({ error: 'You cannot add yourself' });
  if (areFriends(req.userId, target.user_id)) return res.status(409).json({ error: 'You are already friends' });

  const key = relationshipKey(req.userId, target.user_id);
  const pending = db.prepare(`
    SELECT sender_user_id FROM friend_requests WHERE relationship_key = ? AND status = 'pending'
  `).get(key);
  if (pending) {
    const message = pending.sender_user_id === req.userId
      ? 'Friend request already sent'
      : 'This fighter has already sent you a friend request';
    return res.status(409).json({ error: message });
  }

  const request = {
    id: uuidv4(),
    senderUserId: req.userId,
    recipientUserId: target.user_id,
    relationshipKey: key,
  };
  db.prepare(`
    INSERT INTO friend_requests (id, sender_user_id, recipient_user_id, relationship_key)
    VALUES (@id, @senderUserId, @recipientUserId, @relationshipKey)
  `).run(request);
  return res.status(201).json({ requestId: request.id, status: 'outgoing' });
});

const respondToRequest = db.transaction((requestId, recipientUserId, accepted) => {
  const request = db.prepare(`
    SELECT * FROM friend_requests
    WHERE id = ? AND recipient_user_id = ? AND status = 'pending'
  `).get(requestId, recipientUserId);
  if (!request) return null;

  const status = accepted ? 'accepted' : 'rejected';
  db.prepare(`
    UPDATE friend_requests SET status = ?, responded_at = datetime('now') WHERE id = ?
  `).run(status, requestId);
  if (accepted) {
    const [userOneId, userTwoId] = relationshipPair(request.sender_user_id, request.recipient_user_id);
    db.prepare(`
      INSERT OR IGNORE INTO friendships (user_one_id, user_two_id) VALUES (?, ?)
    `).run(userOneId, userTwoId);
  }
  return status;
});

router.post('/friends/requests/:requestId/respond', authMiddleware, (req, res) => {
  const action = req.body.action;
  if (!['accept', 'reject'].includes(action)) return res.status(400).json({ error: 'Choose accept or reject' });
  const status = respondToRequest(req.params.requestId, req.userId, action === 'accept');
  if (!status) return res.status(404).json({ error: 'Friend request not found' });
  return res.json({ status });
});

router.delete('/friends/:friendUserId', authMiddleware, (req, res) => {
  if (!areFriends(req.userId, req.params.friendUserId)) {
    return res.status(404).json({ error: 'Friend not found' });
  }
  const [userOneId, userTwoId] = relationshipPair(req.userId, req.params.friendUserId);
  db.prepare(`
    DELETE FROM friendships WHERE user_one_id = ? AND user_two_id = ?
  `).run(userOneId, userTwoId);
  return res.json({ removed: true });
});

router.get('/friends/:friendUserId/messages', authMiddleware, (req, res) => {
  const friend = getFriend(req.userId, req.params.friendUserId);
  if (!friend) return res.status(404).json({ error: 'Friend not found' });

  db.prepare(`
    UPDATE direct_messages SET read_at = datetime('now')
    WHERE sender_user_id = ? AND recipient_user_id = ? AND read_at IS NULL
  `).run(friend.user_id, req.userId);

  const messages = db.prepare(`
    SELECT * FROM (
      SELECT id, sender_user_id, recipient_user_id, body, created_at, read_at
      FROM direct_messages
      WHERE (sender_user_id = @userId AND recipient_user_id = @friendUserId)
         OR (sender_user_id = @friendUserId AND recipient_user_id = @userId)
      ORDER BY created_at DESC, rowid DESC
      LIMIT 100
    ) ORDER BY created_at, id
  `).all({ userId: req.userId, friendUserId: friend.user_id });

  return res.json({ friend, messages, currentUserId: req.userId });
});

router.post('/friends/:friendUserId/messages', authMiddleware, (req, res) => {
  const friend = getFriend(req.userId, req.params.friendUserId);
  if (!friend) return res.status(404).json({ error: 'Friend not found' });
  const body = String(req.body.body || '').trim();
  if (!body || body.length > 1000) return res.status(400).json({ error: 'Messages must be between 1 and 1000 characters' });

  const message = {
    id: uuidv4(),
    senderUserId: req.userId,
    recipientUserId: friend.user_id,
    body,
  };
  db.prepare(`
    INSERT INTO direct_messages (id, sender_user_id, recipient_user_id, body)
    VALUES (@id, @senderUserId, @recipientUserId, @body)
  `).run(message);
  const created = db.prepare(`
    SELECT id, sender_user_id, recipient_user_id, body, created_at, read_at
    FROM direct_messages WHERE id = ?
  `).get(message.id);
  return res.status(201).json({ message: created });
});

export default router;
