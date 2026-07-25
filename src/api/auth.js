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

async function post(path, body) {
  if (!API_URL) {
    throw new ApiError('Set EXPO_PUBLIC_API_URL to your backend URL before creating an account.');
  }

  try {
    const response = await fetch(`${API_URL}/api/auth${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new ApiError(data.error || 'Request failed. Please try again.', response.status);
    return data;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError('Network error. Check your connection and try again.');
  }
}

async function persistSession(session) {
  await SecureStore.setItemAsync(TOKEN_KEY, session.token);
  return session;
}

export const authApi = {
  signupWithEmail: (email, password) => post('/signup', { email, password }).then(persistSession),
  signupWithGoogle: (identityToken) => post('/signup/google', { identityToken }).then(persistSession),
  signupWithApple: (identityToken, email) => post('/signup/apple', { identityToken, email }).then(persistSession),
  getToken: () => SecureStore.getItemAsync(TOKEN_KEY),
};
