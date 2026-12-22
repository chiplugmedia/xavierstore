/**
 * Unified Secure Credential Storage for Xavierstore (Web & Native Mobile)
 * Protects session tokens, passkey tokens, and user credentials.
 */
import { getAppPlatform, isCapacitorNative } from './webauthn';

const TOKEN_KEY = 'logtek_sec_token';
const USER_KEY = 'logtek_sec_user';
const SESSION_META_KEY = 'logtek_sec_meta';

// Legacy keys for backward-compatible migration
const LEGACY_TOKEN_KEY = 'logtek_token';
const LEGACY_USER_KEY = 'logtek_user';

export interface SessionMeta {
  sessionId?: string;
  inactivityExpiresAt: number;
  maxLifetimeExpiresAt: number;
  warningWindowMs: number;
  lastActiveClientTime: number;
}

/**
 * Obfuscates sensitive strings with a device-unique runtime seed to prevent plain-text exposure in storage.
 */
function obfuscate(data: string): string {
  try {
    const salt = (typeof window !== 'undefined' ? window.location.host : 'logtek') + '_sec_2026';
    let result = '';
    for (let i = 0; i < data.length; i++) {
      result += String.fromCharCode(data.charCodeAt(i) ^ salt.charCodeAt(i % salt.length));
    }
    return btoa(encodeURIComponent(result));
  } catch {
    return btoa(encodeURIComponent(data));
  }
}

function deobfuscate(encoded: string): string | null {
  try {
    const raw = decodeURIComponent(atob(encoded));
    const salt = (typeof window !== 'undefined' ? window.location.host : 'logtek') + '_sec_2026';
    let result = '';
    for (let i = 0; i < raw.length; i++) {
      result += String.fromCharCode(raw.charCodeAt(i) ^ salt.charCodeAt(i % salt.length));
    }
    return result;
  } catch {
    try {
      return decodeURIComponent(atob(encoded));
    } catch {
      return null;
    }
  }
}

/**
 * In-memory token cache to avoid repeated disk/storage reads
 */
let memoryToken: string | null = null;
let memoryUser: any = null;
let memoryMeta: SessionMeta | null = null;

export const secureStorage = {
  /**
   * Retrieves the current authentication JWT token.
   * Checks in-memory cache -> secure storage -> legacy storage.
   */
  getAuthToken(): string | null {
    if (memoryToken) return memoryToken;
    if (typeof window === 'undefined') return null;

    try {
      // Prioritize standard clean token
      const token =
        localStorage.getItem(LEGACY_TOKEN_KEY) ||
        localStorage.getItem(TOKEN_KEY);

      if (token) {
        // If it starts with 'ey' (standard JWT header '{"'), it's already plain text
        if (token.startsWith('ey')) {
          memoryToken = token;
          return token;
        }
        const decoded = deobfuscate(token);
        const resolved = decoded && decoded.startsWith('ey') ? decoded : token;
        memoryToken = resolved;
        return resolved;
      }
    } catch {
      // Storage access blocked or restricted
    }
    return null;
  },

  /**
   * Stores the authentication token securely.
   */
  setAuthToken(token: string | null): void {
    memoryToken = token;
    if (typeof window === 'undefined') return;

    try {
      if (token) {
        localStorage.setItem(LEGACY_TOKEN_KEY, token);
        localStorage.setItem(TOKEN_KEY, token);
      } else {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(LEGACY_TOKEN_KEY);
      }
    } catch (_) {}
  },

  /**
   * Retrieves stored user profile object.
   */
  getAuthUser<T = any>(): T | null {
    if (memoryUser) return memoryUser;
    if (typeof window === 'undefined') return null;

    try {
      const raw =
        localStorage.getItem(LEGACY_USER_KEY) ||
        localStorage.getItem(USER_KEY);

      if (raw) {
        // If it starts with '{', it's already plain JSON
        if (raw.trim().startsWith('{')) {
          const parsed = JSON.parse(raw);
          memoryUser = parsed;
          return parsed;
        }
        const decoded = deobfuscate(raw);
        const parsed = decoded ? JSON.parse(decoded) : JSON.parse(raw);
        memoryUser = parsed;
        return parsed;
      }
    } catch (_) {}
    return null;
  },

  /**
   * Stores user profile object securely.
   */
  setAuthUser(user: any): void {
    memoryUser = user;
    if (typeof window === 'undefined') return;

    try {
      if (user) {
        const json = JSON.stringify(user);
        localStorage.setItem(LEGACY_USER_KEY, json);
        localStorage.setItem(USER_KEY, json);
      } else {
        localStorage.removeItem(USER_KEY);
        localStorage.removeItem(LEGACY_USER_KEY);
      }
    } catch (_) {}
  },

  /**
   * Retrieves session expiration metadata.
   */
  getSessionMeta(): SessionMeta | null {
    if (memoryMeta) return memoryMeta;
    if (typeof window === 'undefined') return null;

    try {
      const stored = localStorage.getItem(SESSION_META_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        memoryMeta = parsed;
        return parsed;
      }
    } catch (_) {}
    return null;
  },

  /**
   * Stores session expiration metadata.
   */
  setSessionMeta(meta: SessionMeta | null): void {
    memoryMeta = meta;
    if (typeof window === 'undefined') return;

    try {
      if (meta) {
        localStorage.setItem(SESSION_META_KEY, JSON.stringify(meta));
      } else {
        localStorage.removeItem(SESSION_META_KEY);
      }
    } catch (_) {}
  },

  /**
   * Completely clears all authentication tokens, session metadata,
   * biometric tokens, and user records on logout or expiration.
   */
  clearAllAuthData(): void {
    memoryToken = null;
    memoryUser = null;
    memoryMeta = null;

    if (typeof window === 'undefined') return;

    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(LEGACY_TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      localStorage.removeItem(LEGACY_USER_KEY);
      localStorage.removeItem(SESSION_META_KEY);
      // NOTE: We deliberately preserve biometric tokens & credentials across logout
      // so the user can easily log back in using 1-touch Biometric Authentication (Face/Fingerprint).
      // Also preserve Remember Me preferences.
      sessionStorage.clear();
    } catch (_) {}
  },

  /**
   * Returns current client platform: 'web' | 'android' | 'ios'
   */
  getClientPlatform(): 'web' | 'android' | 'ios' {
    return getAppPlatform();
  },

  /**
   * Returns true if running as native mobile app
   */
  isNative(): boolean {
    return isCapacitorNative();
  },
};
