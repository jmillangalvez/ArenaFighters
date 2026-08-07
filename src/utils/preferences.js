import 'expo-sqlite/localStorage/install';

export const preferences = {
  get(key, fallback = null) {
    try {
      return globalThis.localStorage.getItem(key) ?? fallback;
    } catch {
      return fallback;
    }
  },

  set(key, value) {
    try {
      globalThis.localStorage.setItem(key, value);
    } catch {
      // A preference should never prevent the app from remaining usable.
    }
  },
};
