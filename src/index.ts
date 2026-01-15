/**
 * @dripedge-io/auth-sdk
 *
 * TypeScript SDK for DripEdge Authentication Service
 */

// ============================================
// Client
// ============================================

export { AuthServiceClient, createAuthServiceClient } from './AuthServiceClient.js';
export { default } from './AuthServiceClient.js';

// ============================================
// Types
// ============================================

export type {
  AuthUser,
  UserRole,
  UserStatus,
  UserClient,
  UserBrand,
  UserAppRole,
  BrandAccess,
  AuthState,
  LoginCredentials,
  LoginResponse,
  ForgotPasswordRequest,
  ForgotPasswordResponse,
  ResetPasswordRequest,
  ResetPasswordResponse,
  CheckResetTokenResponse,
  VerifySessionResponse,
  ContextUserWithAccess,
  AuthApiResponse,
  AuthServiceConfig,
  AuthServiceEnvironment,
  StorageConfig,
  UserProfile,
  UserPreferences,
  UpdateProfileRequest,
  ProfileResponse,
} from './types.js';

// ============================================
// Storage Utilities
// ============================================

export {
  // Configuration
  configureStorage,
  getStorageConfig,
  resetStorageConfig,
  // Token operations
  getAuthToken,
  setAuthToken,
  removeAuthToken,
  // User operations
  getStoredUser,
  setStoredUser,
  removeStoredUser,
  // Brand access operations
  getStoredBrandAccess,
  setStoredBrandAccess,
  removeStoredBrandAccess,
  // Clear all
  clearAuthStorage,
  // Migration helpers
  migrateStorageKeys,
} from './storage.js';

// ============================================
// Configuration
// ============================================

export {
  getContextServiceUrl,
  getAuthApiBaseUrl,
  detectEnvironment,
  createDefaultConfig,
  DEFAULT_STORAGE_KEYS,
} from './config.js';

// ============================================
// Errors
// ============================================

export { AuthServiceError } from './errors.js';

// ============================================
// JWT Utilities
// ============================================

export {
  decodeJwt,
  isTokenExpired,
  getTokenExpiration,
  getTokenTimeRemaining,
  getUserIdFromToken,
  getEmailFromToken,
  type JwtPayload,
} from './jwt.js';

// ============================================
// Validation Utilities
// ============================================

export {
  validateUser,
  validateCrossTabState,
  isValidEmail,
  isValidUrl,
  isValidTokenFormat,
  sanitizeString,
} from './validation.js';

// NOTE: React hooks are exported separately via the './react' subpath
// Import them with: import { useLogin, ... } from '@dripedge-io/auth-sdk/react'

// ============================================
// Store (re-exported for convenience)
// ============================================

export {
  createAuthStore,
  createAuthSelectors,
  useAuthStore,
  useAuthUser,
  useAuthToken,
  useIsAuthenticated,
  useAuthLoading,
  useAuthError,
  useAuthActions,
  type AuthStoreState,
  type AuthStoreActions,
  type AuthStore,
  type CreateAuthStoreOptions,
} from './store.js';
