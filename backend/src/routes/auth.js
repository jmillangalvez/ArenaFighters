import { Router } from 'express';
import { OAuth2Client } from 'google-auth-library';
import appleSignin from 'apple-signin-auth';
import {
  createOAuthUser,
  createUser,
  findUserByEmail,
  findUserById,
  findUserByProvider,
  findCharacterByUserId,
  verifyPassword,
} from '../models/user.js';
import { authMiddleware, generateToken } from '../middleware/auth.js';

const router = Router();
const googleClient = new OAuth2Client();
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function publicUser(user) {
  return { id: user.id, email: user.email };
}

function sessionPayload(user) {
  const character = findCharacterByUserId(user.id);
  return {
    user: publicUser(user),
    token: generateToken(user.id),
    character,
    needsCharacterCreation: !character,
    needsTutorial: Boolean(character && !character.tutorial_completed_at),
  };
}

function completeAuthentication(res, user, status = 200) {
  return res.status(status).json(sessionPayload(user));
}

router.post('/email-status', (req, res) => {
  const email = req.body.email?.trim().toLowerCase();
  if (!email || !emailRegex.test(email)) {
    return res.status(400).json({ error: 'Enter a valid email address' });
  }
  return res.json({ exists: Boolean(findUserByEmail(email)) });
});

router.post('/signup', (req, res) => {
  const { password } = req.body;
  const email = req.body.email?.trim().toLowerCase();

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }

  if (!emailRegex.test(email)) {
    return res.status(400).json({ error: 'Invalid email format' });
  }

  const existing = findUserByEmail(email);
  if (existing) {
    return res.status(409).json({ error: 'Email already registered' });
  }

  try {
    const user = createUser(email, password);
    completeAuthentication(res, user, 201);
  } catch (err) {
    console.error('Signup error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

async function verifyGoogleIdentityToken(identityToken) {
  const audiences = process.env.GOOGLE_CLIENT_IDS?.split(',').map((id) => id.trim()).filter(Boolean);
  if (!audiences?.length) {
    throw new Error('Google sign-in is not configured on the server');
  }

  const ticket = await googleClient.verifyIdToken({ idToken: identityToken, audience: audiences });
  const payload = ticket.getPayload();
  if (!payload?.sub || !payload.email || !payload.email_verified) {
    throw new Error('Google did not provide a verified email address');
  }
  return { subject: payload.sub, email: payload.email.toLowerCase() };
}

async function verifyAppleIdentityToken(identityToken) {
  const audience = process.env.APPLE_CLIENT_ID;
  if (!audience) {
    throw new Error('Apple sign-in is not configured on the server');
  }
  const claims = await appleSignin.verifyIdToken(identityToken, { audience, ignoreExpiration: false });
  if (!claims?.sub) {
    throw new Error('Apple did not provide a valid account identifier');
  }
  return { subject: claims.sub, email: claims.email?.toLowerCase() };
}

function upsertOAuthUser({ provider, subject, email }) {
  const linkedUser = findUserByProvider(provider, subject);
  if (linkedUser) return linkedUser;

  if (!email || !emailRegex.test(email)) {
    throw new Error('Your provider did not return an email address. Please use the same account again.');
  }

  // A verified provider email may safely access its existing email account.
  return findUserByEmail(email) ?? createOAuthUser({ email, provider, providerSubject: subject });
}

router.post('/signup/google', async (req, res) => {
  if (!req.body.identityToken) {
    return res.status(400).json({ error: 'Google identity token is required' });
  }
  try {
    const identity = await verifyGoogleIdentityToken(req.body.identityToken);
    return completeAuthentication(res, upsertOAuthUser({ provider: 'google', ...identity }), 201);
  } catch (error) {
    console.error('Google signup error:', error.message);
    return res.status(401).json({ error: 'Unable to verify your Google account' });
  }
});

router.post('/signup/apple', async (req, res) => {
  if (!req.body.identityToken) {
    return res.status(400).json({ error: 'Apple identity token is required' });
  }
  try {
    const identity = await verifyAppleIdentityToken(req.body.identityToken);
    const email = identity.email || req.body.email?.trim().toLowerCase();
    return completeAuthentication(res, upsertOAuthUser({ provider: 'apple', subject: identity.subject, email }), 201);
  } catch (error) {
    console.error('Apple signup error:', error.message);
    return res.status(401).json({ error: 'Unable to verify your Apple account' });
  }
});

router.post('/login', (req, res) => {
  const { password } = req.body;
  const email = req.body.email?.trim().toLowerCase();

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const user = findUserByEmail(email);
  if (!user) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  if (!verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  res.json(sessionPayload(user));
});

function findOAuthLoginUser(provider, identity) {
  return findUserByProvider(provider, identity.subject)
    || (identity.email ? findUserByEmail(identity.email) : null);
}

router.post('/login/google', async (req, res) => {
  if (!req.body.identityToken) {
    return res.status(401).json({ error: 'Unable to sign in with Google' });
  }
  try {
    const identity = await verifyGoogleIdentityToken(req.body.identityToken);
    const user = findOAuthLoginUser('google', identity);
    if (!user) return res.status(401).json({ error: 'Unable to sign in with Google' });
    return completeAuthentication(res, user);
  } catch (error) {
    console.error('Google login error:', error.message);
    return res.status(401).json({ error: 'Unable to sign in with Google' });
  }
});

router.post('/login/apple', async (req, res) => {
  if (!req.body.identityToken) {
    return res.status(401).json({ error: 'Unable to sign in with Apple' });
  }
  try {
    const identity = await verifyAppleIdentityToken(req.body.identityToken);
    const user = findOAuthLoginUser('apple', identity);
    if (!user) return res.status(401).json({ error: 'Unable to sign in with Apple' });
    return completeAuthentication(res, user);
  } catch (error) {
    console.error('Apple login error:', error.message);
    return res.status(401).json({ error: 'Unable to sign in with Apple' });
  }
});

router.get('/me', authMiddleware, (req, res) => {
  const user = findUserById(req.userId);
  if (!user) return res.status(401).json({ error: 'Invalid or expired token' });
  const character = findCharacterByUserId(user.id);
  return res.json({
    user: publicUser(user),
    character,
    needsCharacterCreation: !character,
    needsTutorial: Boolean(character && !character.tutorial_completed_at),
  });
});

export default router;
