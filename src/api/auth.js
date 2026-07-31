import * as SecureStore from 'expo-secure-store';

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
    throw new ApiError('Set EXPO_PUBLIC_API_URL to your backend URL before continuing.');
  }

  try {
    const apiPath = path.startsWith('/api/') ? path : `/api/auth${path}`;
    const response = await fetch(`${API_URL}${apiPath}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...options.headers },
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new ApiError(data.error || 'Request failed. Please try again.', response.status);
    return data;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError('Network error. Check your connection and try again.');
  }
}

function post(path, body, headers) {
  return request(path, { method: 'POST', headers, body: JSON.stringify(body) });
}

async function persistSession(session) {
  await SecureStore.setItemAsync(TOKEN_KEY, session.token);
  return session;
}

export const authApi = {
  signupWithEmail: (email, password) => post('/signup', { email, password }).then(persistSession),
  signupWithGoogle: (identityToken) => post('/signup/google', { identityToken }).then(persistSession),
  signupWithApple: (identityToken, email) => post('/signup/apple', { identityToken, email }).then(persistSession),
  loginWithEmail: (email, password) => post('/login', { email, password }).then(persistSession),
  loginWithGoogle: (identityToken) => post('/login/google', { identityToken }).then(persistSession),
  loginWithApple: (identityToken, email) => post('/login/apple', { identityToken, email }).then(persistSession),
  getToken: () => SecureStore.getItemAsync(TOKEN_KEY),
  clearSession: () => SecureStore.deleteItemAsync(TOKEN_KEY),
  createCharacter: async (name, appearance) => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) throw new ApiError('Your session has expired. Please sign in again.', 401);
    return post('/api/characters', { name, appearance }, { Authorization: `Bearer ${token}` });
  },
  completeTutorial: async () => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) throw new ApiError('Your session has expired. Please sign in again.', 401);
    return post('/api/characters/tutorial/complete', {}, { Authorization: `Bearer ${token}` });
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
