/**
 * Auth SDK Zustand Store
 *
 * Provides a pre-configured Zustand store for authentication state
 * with persistence and cross-tab synchronization.
 *
 * @example
 * // Import the store
 * import { useAuthStore, createAuthStore } from '@dripedge-io/auth-sdk/store';
 *
 * // Use in component
 * const { user, isAuthenticated, login, logout } = useAuthStore();
 *
 * // Or create a custom store with different config
 * const useCustomAuthStore = createAuthStore({
 *   storageKey: 'my-app-auth',
 *   enableCrossTabSync: true,
 * });
 */

import { create, StateCreator, StoreApi, UseBoundStore } from 'zustand';
import { persist, PersistOptions } from 'zustand/middleware';
import type { AuthUser } from './types.js';
import { DEFAULT_STORAGE_KEYS } from './config.js';
import { isTokenExpired } from './jwt.js';
import { validateCrossTabState, validateUser, isValidTokenFormat } from './validation.js';

// Type for the bound store
type AuthBoundStore = UseBoundStore<StoreApi<AuthStore>>;

// ============================================
// Store Types
// ============================================

export interface AuthStoreState {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

export interface AuthStoreActions {
  setUser: (user: AuthUser | null) => void;
  setToken: (token: string | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  login: (user: AuthUser, token: string) => void;
  logout: () => void;
  clearError: () => void;
  /**
   * Update user data partially (e.g., after profile update)
   */
  updateUser: (updates: Partial<AuthUser>) => void;
}

export type AuthStore = AuthStoreState & AuthStoreActions;

export interface CreateAuthStoreOptions {
  /**
   * Storage key for persistence (default: from DEFAULT_STORAGE_KEYS.storeKey)
   */
  storageKey?: string;

  /**
   * Legacy storage keys to also clear on logout (for backwards compatibility)
   */
  legacyStorageKeys?: {
    tokenKey?: string;
    userKey?: string;
  };

  /**
   * Enable cross-tab synchronization (default: true)
   */
  enableCrossTabSync?: boolean;

  /**
   * Custom onLogin callback
   */
  onLogin?: (user: AuthUser, token: string) => void;

  /**
   * Custom onLogout callback
   */
  onLogout?: () => void;
}

// ============================================
// Store Factory
// ============================================

/**
 * Create a new auth store with custom configuration
 *
 * @example
 * // For admin app
 * const useAdminAuthStore = createAuthStore({
 *   storageKey: 'admin-auth-storage',
 *   legacyStorageKeys: { tokenKey: 'auth_token', userKey: 'auth_user' },
 * });
 *
 * // For scheduling app
 * const useSchedulingAuthStore = createAuthStore({
 *   storageKey: 'scheduling-auth-storage',
 * });
 */
export function createAuthStore(options: CreateAuthStoreOptions = {}) {
  const {
    storageKey = DEFAULT_STORAGE_KEYS.storeKey,
    legacyStorageKeys,
    enableCrossTabSync = true,
    onLogin,
    onLogout,
  } = options;

  const storeCreator: StateCreator<AuthStore> = (set, get) => ({
    // Initial state
    user: null,
    token: null,
    isAuthenticated: false,
    isLoading: true, // Start with loading to check persisted state
    error: null,

    // Actions
    setUser: (user) => set({ user, isAuthenticated: !!user }),

    setToken: (token) => set({ token }),

    setLoading: (isLoading) => set({ isLoading }),

    setError: (error) => set({ error }),

    login: (user, token) => {
      // Validate token format
      if (!isValidTokenFormat(token)) {
        set({ error: 'Invalid token format', isLoading: false });
        return;
      }

      // Check if token is already expired
      if (isTokenExpired(token)) {
        set({ error: 'Token is expired', isLoading: false });
        return;
      }

      // Validate and sanitize user data
      const validatedUser = validateUser(user);
      if (!validatedUser) {
        set({ error: 'Invalid user data', isLoading: false });
        return;
      }

      set({
        user: validatedUser,
        token,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      });
      onLogin?.(validatedUser, token);
    },

    logout: () => {
      // Clear legacy storage keys if provided
      if (typeof window !== 'undefined' && legacyStorageKeys) {
        if (legacyStorageKeys.tokenKey) {
          localStorage.removeItem(legacyStorageKeys.tokenKey);
        }
        if (legacyStorageKeys.userKey) {
          localStorage.removeItem(legacyStorageKeys.userKey);
        }
      }

      set({
        user: null,
        token: null,
        isAuthenticated: false,
        isLoading: false,
        error: null,
      });

      onLogout?.();
    },

    clearError: () => set({ error: null }),

    updateUser: (updates) => {
      const currentUser = get().user;
      if (currentUser) {
        set({ user: { ...currentUser, ...updates } });
      }
    },
  });

  // Create the store with persistence
  const useStore = create<AuthStore>()(
    persist(storeCreator, {
      name: storageKey,
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.setLoading(false);
        }
      },
    } as PersistOptions<AuthStore, Pick<AuthStore, 'user' | 'token' | 'isAuthenticated'>>)
  ) as AuthBoundStore;

  // Set up cross-tab sync if enabled
  if (enableCrossTabSync && typeof window !== 'undefined') {
    setupCrossTabSync(useStore, storageKey);
  }

  return useStore;
}

// ============================================
// Cross-Tab Synchronization
// ============================================

function setupCrossTabSync(
  useStore: AuthBoundStore,
  storageKey: string
): void {
  window.addEventListener('storage', (event) => {
    // Only react to our auth storage key changes
    if (event.key === storageKey) {
      if (event.newValue === null) {
        // Storage was cleared (logout in another tab)
        useStore.getState().logout();
      } else if (event.newValue && event.oldValue !== event.newValue) {
        // Storage was updated (login in another tab)
        try {
          const parsed = JSON.parse(event.newValue);
          if (parsed.state) {
            // Validate the cross-tab state before accepting
            const validatedState = validateCrossTabState(parsed.state);

            if (!validatedState) {
              // Invalid data from cross-tab - ignore it
              console.warn('[auth-sdk] Invalid cross-tab auth state received, ignoring');
              return;
            }

            if (validatedState.isAuthenticated && validatedState.user && validatedState.token) {
              // Additional check: verify token isn't expired
              if (isTokenExpired(validatedState.token)) {
                console.warn('[auth-sdk] Expired token received from cross-tab, logging out');
                useStore.getState().logout();
                return;
              }

              useStore.setState({
                user: validatedState.user,
                token: validatedState.token,
                isAuthenticated: true,
                isLoading: false,
              });
            } else if (!validatedState.isAuthenticated) {
              useStore.getState().logout();
            }
          }
        } catch {
          // Ignore JSON parse errors - don't trust malformed data
        }
      }
    }
  });
}

// ============================================
// Default Store Instance
// ============================================

/**
 * Default auth store instance
 *
 * Use this for quick setup or create a custom store with createAuthStore()
 */
export const useAuthStore = createAuthStore();

// ============================================
// Selector Hooks
// ============================================

/**
 * Actions interface for type-safe action access
 */
export interface AuthActions {
  setUser: (user: AuthUser | null) => void;
  setToken: (token: string | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  login: (user: AuthUser, token: string) => void;
  logout: () => void;
  clearError: () => void;
  updateUser: (updates: Partial<AuthUser>) => void;
}

/**
 * Create selector hooks for a given store
 */
export function createAuthSelectors(store: AuthBoundStore) {
  // Cache actions object - actions are stable references from Zustand
  // This prevents creating new objects on every hook call
  let cachedActions: AuthActions | null = null;

  const getActions = (): AuthActions => {
    if (!cachedActions) {
      const state = store.getState();
      cachedActions = {
        setUser: state.setUser,
        setToken: state.setToken,
        setLoading: state.setLoading,
        setError: state.setError,
        login: state.login,
        logout: state.logout,
        clearError: state.clearError,
        updateUser: state.updateUser,
      };
    }
    return cachedActions;
  };

  return {
    useAuthUser: () => store((state) => state.user),
    useAuthToken: () => store((state) => state.token),
    useIsAuthenticated: () => store((state) => state.isAuthenticated),
    useAuthLoading: () => store((state) => state.isLoading),
    useAuthError: () => store((state) => state.error),
    /**
     * Returns stable action references (cached, not recreated on each call)
     */
    useAuthActions: () => getActions(),
  };
}

// Default selectors for the default store
const defaultSelectors = createAuthSelectors(useAuthStore);

export const useAuthUser = defaultSelectors.useAuthUser;
export const useAuthToken = defaultSelectors.useAuthToken;
export const useIsAuthenticated = defaultSelectors.useIsAuthenticated;
export const useAuthLoading = defaultSelectors.useAuthLoading;
export const useAuthError = defaultSelectors.useAuthError;
export const useAuthActions = defaultSelectors.useAuthActions;
