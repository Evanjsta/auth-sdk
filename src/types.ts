/**
 * Auth SDK Types
 *
 * Type definitions for authentication, users, and sessions.
 */

// ============================================
// User and Role Types
// ============================================

export type UserRole = string;
export type UserStatus = 'active' | 'inactive' | 'pending' | 'suspended';

/**
 * User's client association
 */
export interface UserClient {
  id: string;
  client_id: string;
  role: 'owner' | 'admin' | 'member';
  status: 'active' | 'invited' | 'inactive';
  is_primary: boolean;
  client?: {
    id: string;
    name: string;
    slug: string;
  };
}

/**
 * User's brand association
 */
export interface UserBrand {
  id: string;
  brand_id: string;
  access_level: 'full' | 'read_only' | 'limited';
  is_primary?: boolean;
  brand?: {
    id: string;
    name: string;
    slug: string;
  };
}

/**
 * User's app role assignment
 */
export interface UserAppRole {
  id: string;
  client_id: string;
  brand_id?: string;
  is_primary?: boolean;
  role?: {
    id: string;
    app_name: string;
    role_name: string;
    display_name?: string;
    permissions?: string[];
  };
}

/**
 * Full user object returned from API
 */
export interface AuthUser {
  id: string;
  email: string;
  first_name?: string;
  last_name?: string;
  display_name?: string;
  avatar_url?: string;
  status: UserStatus;
  clients?: UserClient[];
  brands?: UserBrand[];
  app_roles?: UserAppRole[];
  // Legacy fields for backwards compatibility
  name?: string;
  role?: UserRole;
  isActive?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

// ============================================
// Brand Access Types
// ============================================

export interface BrandAccess {
  brandId: string;
  brandSlug: string;
  brandName: string;
  clientId: string;
  role: string;
  marketServiceBrandId: number;
  isPrimary: boolean;
}

// ============================================
// Auth State
// ============================================

export interface AuthState {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  brandAccess?: BrandAccess[];
}

// ============================================
// Login & Authentication
// ============================================

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface LoginResponse {
  user: AuthUser;
  token: string;
  brandAccess?: BrandAccess[];
}

// ============================================
// Password Management
// ============================================

export interface ForgotPasswordRequest {
  email: string;
}

export interface ForgotPasswordResponse {
  success: boolean;
  message?: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}

export interface ResetPasswordResponse {
  success: boolean;
  message?: string;
}

export interface CheckResetTokenResponse {
  valid: boolean;
  email?: string;
}

// ============================================
// Session Management
// ============================================

export interface VerifySessionResponse {
  valid: boolean;
  user?: AuthUser;
  error?: string;
}

// ============================================
// Context Service Response Types
// ============================================

export interface ContextUserWithAccess {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  display_name?: string;
  phone?: string;
  status: string;
  app_roles?: Array<{
    id: string;
    is_primary: boolean;
    role: {
      id: string;
      app_name: string;
      role_name: string;
    };
  }>;
  clients?: Array<{
    client_id: string;
    is_primary: boolean;
    client: {
      id: string;
      name: string;
      slug: string;
    };
  }>;
  brands?: Array<{
    brand_id: string;
    is_primary: boolean;
    brand: {
      id: string;
      name: string;
      slug: string;
    };
  }>;
}

export interface AuthApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// ============================================
// User Profile & Preferences
// ============================================

export interface UserProfile {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  display_name?: string;
  phone?: string;
  avatar_url?: string;
  status: string;
  created_at: Date;
  updated_at: Date;
  preferences?: UserPreferences;
}

export interface UserPreferences {
  theme?: 'light' | 'dark' | 'auto';
  notifications?: {
    email?: boolean;
    sms?: boolean;
    push?: boolean;
  };
  locale?: string;
  timezone?: string;
  [key: string]: any; // Allow custom preferences
}

export interface UpdateProfileRequest {
  first_name?: string;
  last_name?: string;
  display_name?: string;
  phone?: string;
  avatar_url?: string;
  preferences?: Partial<UserPreferences>;
}

export interface ProfileResponse {
  success: boolean;
  data?: UserProfile;
  error?: string;
}

// ============================================
// SDK Configuration
// ============================================

export type AuthServiceEnvironment = 'development' | 'staging' | 'production';

export interface AuthServiceConfig {
  /**
   * Full base URL for auth API calls.
   * Use this for Next.js proxy routes like '/api/context/api/auth'
   * Takes priority over contextServiceUrl.
   */
  baseUrl?: string;

  /**
   * Context service URL (e.g., 'https://context.dripedge.io')
   * SDK will append '/api/auth' to this.
   * Ignored if baseUrl is provided.
   */
  contextServiceUrl?: string;

  /**
   * Environment for default URL selection
   */
  environment?: AuthServiceEnvironment;

  /**
   * Request timeout in milliseconds (default: 30000)
   */
  timeout?: number;
}

// ============================================
// Storage Configuration
// ============================================

export interface StorageConfig {
  /**
   * Key for storing auth token (default: 'dripedge_auth_token')
   */
  tokenKey?: string;

  /**
   * Key for storing user data (default: 'dripedge_user')
   */
  userKey?: string;

  /**
   * Key for storing brand access (default: 'dripedge_brand_access')
   */
  brandAccessKey?: string;

  /**
   * Key prefix for Zustand store (default: 'dripedge-auth-storage')
   */
  storeKey?: string;
}
