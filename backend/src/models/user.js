import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import db from '../database.js';

const SALT_ROUNDS = 10;

export function createUser(email, password) {
  const id = uuidv4();
  const passwordHash = bcrypt.hashSync(password, SALT_ROUNDS);

  const stmt = db.prepare(
    'INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)'
  );
  stmt.run(id, email, passwordHash);

  return { id, email };
}

export function findUserByEmail(email) {
  return db.prepare('SELECT * FROM users WHERE email = ?').get(email);
}

export function findUserById(id) {
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id);
}

export function userHasCharacter(userId) {
  return Boolean(db.prepare('SELECT 1 FROM characters WHERE user_id = ?').get(userId));
}

export function findCharacterByUserId(userId) {
  return db.prepare(
    'SELECT id, user_id, name, appearance, level, experience, gold, tutorial_completed_at, created_at FROM characters WHERE user_id = ?'
  ).get(userId);
}

export function createCharacter({ userId, name, appearance }) {
  const id = uuidv4();
  db.prepare(
    'INSERT INTO characters (id, user_id, name, appearance) VALUES (?, ?, ?, ?)'
  ).run(id, userId, name, appearance);
  return findCharacterByUserId(userId);
}

export function completeTutorial(userId) {
  db.prepare(
    "UPDATE characters SET tutorial_completed_at = COALESCE(tutorial_completed_at, datetime('now')) WHERE user_id = ?"
  ).run(userId);
  return findCharacterByUserId(userId);
}

export function findUserByProvider(provider, providerSubject) {
  return db
    .prepare('SELECT * FROM users WHERE provider = ? AND provider_subject = ?')
    .get(provider, providerSubject);
}

export function createOAuthUser({ email, provider, providerSubject }) {
  const id = uuidv4();
  // OAuth-only accounts never receive a usable local password. This random value
  // satisfies the legacy non-null column while ensuring no password is stored.
  const passwordHash = bcrypt.hashSync(randomBytes(32).toString('hex'), SALT_ROUNDS);

  db.prepare(
    `INSERT INTO users (id, email, password_hash, provider, provider_subject)
     VALUES (?, ?, ?, ?, ?)`
  ).run(id, email, passwordHash, provider, providerSubject);

  return { id, email };
}

export function verifyPassword(password, hash) {
  return bcrypt.compareSync(password, hash);
}
