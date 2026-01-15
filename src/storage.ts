/**
 * Auth Storage Utilities
 *
 * Handles persistence of auth state to localStorage.
 * Works in browser environments only.
 * Supports configurable storage keys for compatibility with existing apps.
 */

import type { AuthUser, BrandAccess, StorageConfig } from './types.js';
import { DEFAULT_STORAGE_KEYS } from './config.js';
import { validateUser, isValidTokenFormat } from './validation.js';

// ============================================
// Storage Configuration
// ============================================

let storageConfig: Required<StorageConfig> = { ...DEFAULT_STORAGE_KEYS };

/**
 * Configure storage keys
 * Call this once at app initialization to set custom keys
 *
 * @example
 * // For admin app compatibility
 * configureStorage({
 *   tokenKey: 'auth_token',
 *   userKey: 'auth_user',
 *   storeKey: 'admin-auth-storage'
 * });
 */
export function configureStorage(config: StorageConfig): void {
  storageConfig = {
    ...DEFAULT_STORAGE_KEYS,
    ...config,
  };
}

/**
 * Get current storage configuration
 */
export function getStorageConfig(): Required<StorageConfig> {
  return { ...storageConfig };
}

/**
 * Reset storage configuration to defaults
 */
export function resetStorageConfig(): void {
  storageConfig = { ...DEFAULT_STORAGE_KEYS };
}

// ============================================
// Storage Availability Check
// ============================================

function isStorageAvailable(): boolean {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return false;
  }
  try {
    const test = '__storage_test__';
    localStorage.setItem(test, test);
    localStorage.removeItem(test);
    return true;
  } catch {
    return false;
  }
}

// ============================================
// Token Operations
// ============================================

export function getAuthToken(): string | null {
  if (!isStorageAvailable()) return null;
  const token = localStorage.getItem(storageConfig.tokenKey);

  // Validate token format before returning
  if (token && !isValidTokenFormat(token)) {
    console.warn('[auth-sdk] Invalid token format in storage, removing');
    localStorage.removeItem(storageConfig.tokenKey);
    return null;
  }

  return token;
}

export function setAuthToken(token: string): void {
  if (!isStorageAvailable()) {
    console.warn('[auth-sdk] localStorage not available, token not persisted');
    return;
  }

  // Validate token format before storing
  if (!isValidTokenFormat(token)) {
    console.error('[auth-sdk] Attempted to store invalid token format');
    return;
  }

  localStorage.setItem(storageConfig.tokenKey, token);
}

export function removeAuthToken(): void {
  if (!isStorageAvailable()) return;
  localStorage.removeItem(storageConfig.tokenKey);
}

// ============================================
// User Operations
// ============================================

export function getStoredUser<T = AuthUser>(): T | null {
  if (!isStorageAvailable()) return null;
  const stored = localStorage.getItem(storageConfig.userKey);
  if (!stored) return null;

  try {
    const parsed = JSON.parse(stored);

    // Validate user data before returning
    const validated = validateUser(parsed);
    if (!validated) {
      console.warn('[auth-sdk] Invalid user data in storage, removing');
      localStorage.removeItem(storageConfig.userKey);
      return null;
    }

    return validated as T;
  } catch (error) {
    console.error('[auth-sdk] Failed to parse stored user:', error);
    localStorage.removeItem(storageConfig.userKey);
    return null;
  }
}

export function setStoredUser<T = AuthUser>(user: T): void {
  if (!isStorageAvailable()) {
    console.warn('[auth-sdk] localStorage not available, user not persisted');
    return;
  }

  // Validate and sanitize user data before storing
  const validated = validateUser(user);
  if (!validated) {
    console.error('[auth-sdk] Attempted to store invalid user data');
    return;
  }

  try {
    localStorage.setItem(storageConfig.userKey, JSON.stringify(validated));
  } catch (error) {
    console.error('[auth-sdk] Failed to store user:', error);
  }
}

export function removeStoredUser(): void {
  if (!isStorageAvailable()) return;
  localStorage.removeItem(storageConfig.userKey);
}

// ============================================
// Brand Access Operations
// ============================================

export function getStoredBrandAccess(): BrandAccess[] {
  if (!isStorageAvailable()) return [];
  const stored = localStorage.getItem(storageConfig.brandAccessKey);
  if (!stored) return [];

  try {
    return JSON.parse(stored) as BrandAccess[];
  } catch (error) {
    console.error('[auth-sdk] Failed to parse stored brand access:', error);
    return [];
  }
}

export function setStoredBrandAccess(brands: BrandAccess[]): void {
  if (!isStorageAvailable()) {
    console.warn('[auth-sdk] localStorage not available, brand access not persisted');
    return;
  }
  try {
    localStorage.setItem(storageConfig.brandAccessKey, JSON.stringify(brands));
  } catch (error) {
    console.error('[auth-sdk] Failed to store brand access:', error);
  }
}

export function removeStoredBrandAccess(): void {
  if (!isStorageAvailable()) return;
  localStorage.removeItem(storageConfig.brandAccessKey);
}

// ============================================
// Clear All Auth Storage
// ============================================

export function clearAuthStorage(): void {
  removeAuthToken();
  removeStoredUser();
  removeStoredBrandAccess();
}

// ============================================
// Migration Helpers
// ============================================

/**
 * Migrate auth data from old storage keys to new keys
 * Useful when updating an existing app to use the SDK
 *
 * @param oldKeys - The old storage keys to migrate from
 * @param deleteOld - Whether to delete old keys after migration (default: true)
 */
export function migrateStorageKeys(
  oldKeys: Partial<StorageConfig>,
  deleteOld: boolean = true
): { migrated: string[]; skipped: string[] } {
  if (!isStorageAvailable()) {
    return { migrated: [], skipped: [] };
  }

  const migrated: string[] = [];
  const skipped: string[] = [];

  // Migrate token
  if (oldKeys.tokenKey && oldKeys.tokenKey !== storageConfig.tokenKey) {
    const oldToken = localStorage.getItem(oldKeys.tokenKey);
    if (oldToken) {
      localStorage.setItem(storageConfig.tokenKey, oldToken);
      if (deleteOld) localStorage.removeItem(oldKeys.tokenKey);
      migrated.push('token');
    } else {
      skipped.push('token');
    }
  }

  // Migrate user
  if (oldKeys.userKey && oldKeys.userKey !== storageConfig.userKey) {
    const oldUser = localStorage.getItem(oldKeys.userKey);
    if (oldUser) {
      localStorage.setItem(storageConfig.userKey, oldUser);
      if (deleteOld) localStorage.removeItem(oldKeys.userKey);
      migrated.push('user');
    } else {
      skipped.push('user');
    }
  }

  // Migrate brand access
  if (oldKeys.brandAccessKey && oldKeys.brandAccessKey !== storageConfig.brandAccessKey) {
    const oldBrands = localStorage.getItem(oldKeys.brandAccessKey);
    if (oldBrands) {
      localStorage.setItem(storageConfig.brandAccessKey, oldBrands);
      if (deleteOld) localStorage.removeItem(oldKeys.brandAccessKey);
      migrated.push('brandAccess');
    } else {
      skipped.push('brandAccess');
    }
  }

  return { migrated, skipped };
}
