/**
 * Centralized Storage Service for Kaevrix
 * Handles safe localStorage / sessionStorage access with typed keys, JSON serialization, and error recovery.
 */

export const STORAGE_KEYS = {
  TOKEN: "kaevrix_token",
  USERNAME: "kaevrix_username",
  AVATAR: "kaevrix_avatar",
  CLASS: "kaevrix_class",
  THEME: "kaevrix_theme",
  HELL_MODE: "hellMode",
  MUSIC_MUTED: "kaevrix_music_muted",
  MUSIC_PROFILE: "kaevrix_music_profile",
  MUSIC_IN_GAME: "kaevrix_music_in_game",
  PORTAL_STYLE: "kaevrix_portal_style",
  SEARCH_HISTORY: "kaevrix_search_history",
  BLOBATAR_GLOBAL_SEED: "kaevrix_blobatar_seed",
  roadmapProgress: (username) => `kaevrix_roadmap_progress_${username}`,
  roadmapAnswers: (username) => `kaevrix_roadmap_answers_${username}`,
  roadmapData: (username) => `kaevrix_roadmap_${username}`,
  blobatarSeed: (username) => `kaevrix_blobatar_seed_${username}`,
  todayProgress: (username) => `kaevrix_today_progress_${username}`,
  weeklyProgress: (username) => `kaevrix_weekly_progress_${username}`,
  dailyProgressHistory: (username) => `kaevrix_daily_progress_history_${username}`,
};

const isClient = typeof window !== "undefined";

export const storageService = {
  getItem: (key, defaultValue = null) => {
    if (!isClient) return defaultValue;
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === null || raw === undefined) return defaultValue;
      try {
        return JSON.parse(raw);
      } catch {
        return raw; // Return raw string if not JSON
      }
    } catch (e) {
      console.warn(`[storageService] Failed to read key "${key}":`, e);
      return defaultValue;
    }
  },

  setItem: (key, value) => {
    if (!isClient) return;
    try {
      const serialized = typeof value === "object" ? JSON.stringify(value) : String(value);
      window.localStorage.setItem(key, serialized);
    } catch (e) {
      console.warn(`[storageService] Failed to set key "${key}":`, e);
    }
  },

  removeItem: (key) => {
    if (!isClient) return;
    try {
      window.localStorage.removeItem(key);
    } catch (e) {
      console.warn(`[storageService] Failed to remove key "${key}":`, e);
    }
  },

  // Auth Helpers
  getToken: () => storageService.getItem(STORAGE_KEYS.TOKEN, null),
  setToken: (token) => storageService.setItem(STORAGE_KEYS.TOKEN, token),
  clearToken: () => storageService.removeItem(STORAGE_KEYS.TOKEN),

  getUsername: () => storageService.getItem(STORAGE_KEYS.USERNAME, null),
  setUsername: (user) => storageService.setItem(STORAGE_KEYS.USERNAME, user),

  // Avatar & Seed Helpers
  getBlobatarSeed: (username) => {
    if (!username) return storageService.getItem(STORAGE_KEYS.BLOBATAR_GLOBAL_SEED, "Cypher");
    return (
      storageService.getItem(STORAGE_KEYS.blobatarSeed(username)) ||
      storageService.getItem(STORAGE_KEYS.BLOBATAR_GLOBAL_SEED) ||
      username ||
      "Cypher"
    );
  },
  setBlobatarSeed: (username, seed) => {
    if (username) {
      storageService.setItem(STORAGE_KEYS.blobatarSeed(username), seed);
    }
    storageService.setItem(STORAGE_KEYS.BLOBATAR_GLOBAL_SEED, seed);
  },

  // Roadmap Helpers
  getRoadmapProgress: (username) => {
    if (!username) return null;
    return storageService.getItem(STORAGE_KEYS.roadmapProgress(username), null);
  },
  setRoadmapProgress: (username, data) => {
    if (!username) return;
    storageService.setItem(STORAGE_KEYS.roadmapProgress(username), data);
  },

  // Search History
  getSearchHistory: () => storageService.getItem(STORAGE_KEYS.SEARCH_HISTORY, []),
  saveSearchHistory: (query) => {
    if (!query || !query.trim()) return;
    const current = storageService.getSearchHistory();
    const updated = [query.trim(), ...current.filter((q) => q !== query.trim())].slice(0, 8);
    storageService.setItem(STORAGE_KEYS.SEARCH_HISTORY, updated);
  },

  // Hell Mode
  getHellMode: () => storageService.getItem(STORAGE_KEYS.HELL_MODE) === "true",
  setHellMode: (enabled) => storageService.setItem(STORAGE_KEYS.HELL_MODE, String(enabled)),
};

export default storageService;
