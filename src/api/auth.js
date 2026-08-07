import * as SecureStore from 'expo-secure-store';
import { getCurrentLanguage, translate } from '../i18n/i18n';

const TOKEN_KEY = 'arena-fighters-auth-token';
const API_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request(path, options = {}) {
  if (!API_URL) {
    throw new ApiError(translate('errors.apiUrl'));
  }

  try {
    const apiPath = path.startsWith('/api/') ? path : `/api/auth${path}`;
    const response = await fetch(`${API_URL}${apiPath}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...options.headers },
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      // The backend currently returns English prose rather than stable error
      // codes. English keeps that detail; other languages fall through to each
      // screen's translated, action-specific error until API codes are added.
      const serverMessage = getCurrentLanguage() === 'en' ? data.error : '';
      throw new ApiError(serverMessage || (getCurrentLanguage() === 'en' ? translate('errors.requestFailed') : ''), response.status);
    }
    return data;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(translate('errors.network'));
  }
}

function post(path, body, headers) {
  return request(path, { method: 'POST', headers, body: JSON.stringify(body) });
}

function get(path, headers) {
  return request(path, { headers });
}
function put(path, body, headers) {
  return request(path, { method: 'PUT', headers, body: JSON.stringify(body) });
}
function del(path, headers) {
  return request(path, { method: 'DELETE', headers });
}

async function persistSession(session) {
  await SecureStore.setItemAsync(TOKEN_KEY, session.token);
  return session;
}

export const authApi = {
  checkEmail: (email) => post('/email-status', { email }),
  signupWithEmail: (email, password) => post('/signup', { email, password }).then(persistSession),
  signupWithGoogle: (identityToken) => post('/signup/google', { identityToken }).then(persistSession),
  signupWithApple: (identityToken, email) => post('/signup/apple', { identityToken, email }).then(persistSession),
  loginWithEmail: (email, password) => post('/login', { email, password }).then(persistSession),
  loginWithGoogle: (identityToken) => post('/login/google', { identityToken }).then(persistSession),
  loginWithApple: (identityToken, email) => post('/login/apple', { identityToken, email }).then(persistSession),
  getToken: () => SecureStore.getItemAsync(TOKEN_KEY),
  clearSession: () => SecureStore.deleteItemAsync(TOKEN_KEY),
  getCharacterProfile: async () => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) throw new ApiError(translate('errors.sessionExpired'), 401);
    return get('/api/characters/me', { Authorization: `Bearer ${token}` });
  },
  getCompatibleInventory: async (gear) => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) throw new ApiError(translate('errors.sessionExpired'), 401);
    return get(`/api/characters/me/inventory?gear=${gear}`, { Authorization: `Bearer ${token}` });
  },
  setEquipment: async (gear, itemId = null) => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) throw new ApiError(translate('errors.sessionExpired'), 401);
    return put(`/api/characters/me/equipment/${gear}`, { itemId }, { Authorization: `Bearer ${token}` });
  },
  upgradeStat: async (stat) => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) throw new ApiError(translate('errors.sessionExpired'), 401);
    return post('/api/characters/me/stats/upgrade', { stat }, { Authorization: `Bearer ${token}` });
  },
  getTestOpponent: async () => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) throw new ApiError(translate('errors.sessionExpired'), 401);
    return get('/api/battles/test-opponent', { Authorization: `Bearer ${token}` });
  },
  getBattleAllowance: async (timeZone) => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) throw new ApiError(translate('errors.sessionExpired'), 401);
    return get(`/api/battles/allowance?timeZone=${encodeURIComponent(timeZone)}`, { Authorization: `Bearer ${token}` });
  },
  startMatchmadeBattle: async (timeZone) => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) throw new ApiError(translate('errors.sessionExpired'), 401);
    return post('/api/battles/matchmaking/start', { timeZone }, { Authorization: `Bearer ${token}` });
  },
  resolveTestBattle: async (battleId) => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) throw new ApiError(translate('errors.sessionExpired'), 401);
    return post('/api/battles/test-opponent/resolve', { battleId }, { Authorization: `Bearer ${token}` });
  },
  getPendingBattleSummary: async () => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) throw new ApiError(translate('errors.sessionExpired'), 401);
    return get('/api/battles/pending-summary', { Authorization: `Bearer ${token}` });
  },
  markBattleSummaryViewed: async (battleId) => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) throw new ApiError(translate('errors.sessionExpired'), 401);
    return post(`/api/battles/results/${encodeURIComponent(battleId)}/viewed`, {}, { Authorization: `Bearer ${token}` });
  },
  getBattleHistory: async () => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) throw new ApiError(translate('errors.sessionExpired'), 401);
    return get('/api/battles/history?limit=50', { Authorization: `Bearer ${token}` });
  },
  createCharacter: async (name, fighterClass) => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) throw new ApiError(translate('errors.sessionExpired'), 401);
    return post('/api/characters', { name, fighterClass }, { Authorization: `Bearer ${token}` });
  },
  completeTutorial: async () => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) throw new ApiError(translate('errors.sessionExpired'), 401);
    return post('/api/characters/tutorial/complete', {}, { Authorization: `Bearer ${token}` });
  },
  getRegularShop: async (timeZone) => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) throw new ApiError(translate('errors.sessionExpired'), 401);
    return get(`/api/shop/regular?timeZone=${encodeURIComponent(timeZone)}`, { Authorization: `Bearer ${token}` });
  },
  buyRegularShopItem: async (offerId, timeZone) => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) throw new ApiError(translate('errors.sessionExpired'), 401);
    return post(`/api/shop/regular/${encodeURIComponent(offerId)}/buy`, { timeZone }, { Authorization: `Bearer ${token}` });
  },
  getSellInventory: async () => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) throw new ApiError(translate('errors.sessionExpired'), 401);
    return get('/api/shop/inventory', { Authorization: `Bearer ${token}` });
  },
  sellInventoryItems: async (itemIds) => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) throw new ApiError(translate('errors.sessionExpired'), 401);
    return post('/api/shop/inventory/sell', { itemIds }, { Authorization: `Bearer ${token}` });
  },
  getShopHistory: async (shopType = 'regular') => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) throw new ApiError(translate('errors.sessionExpired'), 401);
    return get(`/api/shop/history?shopType=${encodeURIComponent(shopType)}&limit=50`, { Authorization: `Bearer ${token}` });
  },
  getSocialSummary: async () => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) throw new ApiError(translate('errors.sessionExpired'), 401);
    return get('/api/social/summary', { Authorization: `Bearer ${token}` });
  },
  getLeaderboard: async () => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) throw new ApiError(translate('errors.sessionExpired'), 401);
    return get('/api/social/leaderboard', { Authorization: `Bearer ${token}` });
  },
  searchFighters: async (query) => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) throw new ApiError(translate('errors.sessionExpired'), 401);
    return get(`/api/social/users/search?q=${encodeURIComponent(query)}`, { Authorization: `Bearer ${token}` });
  },
  getFriendRequests: async () => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) throw new ApiError(translate('errors.sessionExpired'), 401);
    return get('/api/social/friends/requests', { Authorization: `Bearer ${token}` });
  },
  sendFriendRequest: async (characterId) => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) throw new ApiError(translate('errors.sessionExpired'), 401);
    return post('/api/social/friends/requests', { characterId }, { Authorization: `Bearer ${token}` });
  },
  respondToFriendRequest: async (requestId, action) => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) throw new ApiError(translate('errors.sessionExpired'), 401);
    return post(`/api/social/friends/requests/${encodeURIComponent(requestId)}/respond`, { action }, { Authorization: `Bearer ${token}` });
  },
  getDirectMessages: async (friendUserId) => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) throw new ApiError(translate('errors.sessionExpired'), 401);
    return get(`/api/social/friends/${encodeURIComponent(friendUserId)}/messages`, { Authorization: `Bearer ${token}` });
  },
  sendDirectMessage: async (friendUserId, body) => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) throw new ApiError(translate('errors.sessionExpired'), 401);
    return post(`/api/social/friends/${encodeURIComponent(friendUserId)}/messages`, { body }, { Authorization: `Bearer ${token}` });
  },
  removeFriend: async (friendUserId) => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) throw new ApiError(translate('errors.sessionExpired'), 401);
    return del(`/api/social/friends/${encodeURIComponent(friendUserId)}`, { Authorization: `Bearer ${token}` });
  },
  getUserSummary: async (userId) => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) throw new ApiError(translate('errors.sessionExpired'), 401);
    return get(`/api/social/users/${encodeURIComponent(userId)}/profile`, { Authorization: `Bearer ${token}` });
  },
  getMyClan: async () => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) throw new ApiError(translate('errors.sessionExpired'), 401);
    return get('/api/clans/me', { Authorization: `Bearer ${token}` });
  },
  searchClans: async (query = '') => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) throw new ApiError(translate('errors.sessionExpired'), 401);
    return get(`/api/clans/search?q=${encodeURIComponent(query)}`, { Authorization: `Bearer ${token}` });
  },
  createClan: async (name, visibility) => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) throw new ApiError(translate('errors.sessionExpired'), 401);
    return post('/api/clans', { name, visibility }, { Authorization: `Bearer ${token}` });
  },
  joinClan: async (clanId) => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) throw new ApiError(translate('errors.sessionExpired'), 401);
    return post(`/api/clans/${encodeURIComponent(clanId)}/join`, {}, { Authorization: `Bearer ${token}` });
  },
  respondToClanRequest: async (clanId, requestId, action) => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) throw new ApiError(translate('errors.sessionExpired'), 401);
    return post(`/api/clans/${encodeURIComponent(clanId)}/requests/${encodeURIComponent(requestId)}/respond`, { action }, { Authorization: `Bearer ${token}` });
  },
  leaveClan: async (clanId) => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) throw new ApiError(translate('errors.sessionExpired'), 401);
    return post(`/api/clans/${encodeURIComponent(clanId)}/leave`, {}, { Authorization: `Bearer ${token}` });
  },
  removeClanMember: async (clanId, memberUserId) => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) throw new ApiError(translate('errors.sessionExpired'), 401);
    return del(`/api/clans/${encodeURIComponent(clanId)}/members/${encodeURIComponent(memberUserId)}`, { Authorization: `Bearer ${token}` });
  },
  getClanMessages: async (clanId) => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) throw new ApiError(translate('errors.sessionExpired'), 401);
    return get(`/api/clans/${encodeURIComponent(clanId)}/messages`, { Authorization: `Bearer ${token}` });
  },
  sendClanMessage: async (clanId, body) => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) throw new ApiError(translate('errors.sessionExpired'), 401);
    return post(`/api/clans/${encodeURIComponent(clanId)}/messages`, { body }, { Authorization: `Bearer ${token}` });
  },
  restoreSession: async () => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) return null;
    try {
      return await request('/me', { headers: { Authorization: `Bearer ${token}` } });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        await SecureStore.deleteItemAsync(TOKEN_KEY);
        return null;
      }
      throw error;
    }
  },
};

