/**
 * Auth SDK Configuration
 *
 * Environment-based configuration for authentication service.
 */

import type { AuthServiceConfig, AuthServiceEnvironment, StorageConfig } from './types.js';

const DEFAULT_URLS: Record<AuthServiceEnvironment, string> = {
  development: 'http://localhost:5100',
  staging: 'https://context-preview.dripedge.io',
  production: 'https://context.dripedge.io',
};

/**
 * Default storage keys
 */
export const DEFAULT_STORAGE_KEYS: Required<StorageConfig> = {
  tokenKey: 'dripedge_auth_token',
  userKey: 'dripedge_user',
  brandAccessKey: 'dripedge_brand_access',
  storeKey: 'dripedge-auth-storage',
};

/**
 * Get the auth API base URL based on configuration
 *
 * Priority:
 * 1. Explicit baseUrl in config (for Next.js proxy routes like '/api/context/api/auth')
 * 2. contextServiceUrl + '/api/auth'
 * 3. Environment variable + '/api/auth'
 * 4. Default URL based on environment + '/api/auth'
 */
export function getAuthApiBaseUrl(config?: AuthServiceConfig): string {
  // Priority 1: Explicit baseUrl (for Next.js proxy routes)
  if (config?.baseUrl) {
    return config.baseUrl;
  }

  // Otherwise, build from context service URL
  const contextUrl = getContextServiceUrl(config);
  return `${contextUrl}/api/auth`;
}

/**
 * Get the Context Service URL based on configuration or environment
 *
 * Priority:
 * 1. Explicit contextServiceUrl in config
 * 2. Environment variable (VITE_CONTEXT_SERVICE_URL or NEXT_PUBLIC_CONTEXT_SERVICE_URL)
 * 3. Default URL based on environment
 */
export function getContextServiceUrl(config?: AuthServiceConfig): string {
  // Priority 1: Explicit URL in config
  if (config?.contextServiceUrl) {
    return config.contextServiceUrl;
  }

  // Priority 2: Environment variables
  if (typeof window !== 'undefined') {
    // Browser environment (Vite)
    const viteUrl = (window as any).VITE_CONTEXT_SERVICE_URL;
    if (viteUrl) return viteUrl;
  }

  if (typeof process !== 'undefined' && process.env) {
    // Node.js environment or Next.js
    const nextUrl = process.env.NEXT_PUBLIC_CONTEXT_SERVICE_URL;
    const viteUrl = process.env.VITE_CONTEXT_SERVICE_URL;
    if (nextUrl) return nextUrl;
    if (viteUrl) return viteUrl;
  }

  // Priority 3: Default URL based on environment
  const environment = config?.environment || 'production';
  return DEFAULT_URLS[environment];
}

/**
 * Detect current environment
 */
export function detectEnvironment(): AuthServiceEnvironment {
  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname;
    if (hostname.includes('localhost') || hostname.includes('127.0.0.1')) {
      return 'development';
    }
    if (hostname.includes('-preview.') || hostname.includes('vercel.app')) {
      return 'staging';
    }
  }

  if (typeof process !== 'undefined' && process.env) {
    const nodeEnv = process.env.NODE_ENV;
    if (nodeEnv === 'development') return 'development';
    if (nodeEnv === 'production') return 'production';
  }

  return 'production';
}

/**
 * Create default configuration
 */
export function createDefaultConfig(): AuthServiceConfig {
  return {
    environment: detectEnvironment(),
    timeout: 30000, // 30 seconds
  };
}
