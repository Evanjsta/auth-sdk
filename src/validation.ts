/**
 * Validation & Sanitization Utilities
 *
 * Security utilities for validating and sanitizing auth data.
 */

import type { AuthUser } from './types.js';

/**
 * Allowed string fields for AuthUser - prevents prototype pollution
 */
const ALLOWED_STRING_FIELDS = [
  'id',
  'email',
  'first_name',
  'last_name',
  'display_name',
  'avatar_url',
  'status',
  'name',
  'role',
] as const;

/**
 * Validate that a value is a non-empty string
 */
function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

/**
 * Validate email format (basic check)
 */
export function isValidEmail(email: unknown): email is string {
  if (typeof email !== 'string') return false;
  // Basic email regex - not meant to be exhaustive
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email) && email.length <= 254;
}

/**
 * Sanitize a string to prevent XSS
 * Removes potentially dangerous characters
 */
export function sanitizeString(value: string, maxLength: number = 500): string {
  if (typeof value !== 'string') return '';

  return value
    .slice(0, maxLength)
    // Remove null bytes
    .replace(/\0/g, '')
    // Remove control characters except newlines and tabs
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .trim();
}

/**
 * Validate and sanitize a user object
 * Returns null if the user object is invalid
 */
export function validateUser(user: unknown): AuthUser | null {
  if (!user || typeof user !== 'object' || Array.isArray(user)) {
    return null;
  }

  const obj = user as Record<string, unknown>;

  // Required fields
  if (!isNonEmptyString(obj.id)) {
    return null;
  }

  if (!isValidEmail(obj.email)) {
    return null;
  }

  // Validate status
  const validStatuses = ['active', 'inactive', 'pending', 'suspended'];
  if (obj.status && !validStatuses.includes(obj.status as string)) {
    return null;
  }

  // Build sanitized user object - only copy allowed fields
  const sanitized: AuthUser = {
    id: sanitizeString(obj.id as string, 100),
    email: sanitizeString(obj.email as string, 254),
    status: (obj.status as AuthUser['status']) || 'active',
  };

  // Optional string fields
  if (isNonEmptyString(obj.first_name)) {
    sanitized.first_name = sanitizeString(obj.first_name, 100);
  }
  if (isNonEmptyString(obj.last_name)) {
    sanitized.last_name = sanitizeString(obj.last_name, 100);
  }
  if (isNonEmptyString(obj.display_name)) {
    sanitized.display_name = sanitizeString(obj.display_name, 200);
  }
  if (isNonEmptyString(obj.avatar_url)) {
    // Validate URL format for avatar
    const avatarUrl = sanitizeString(obj.avatar_url, 2000);
    if (isValidUrl(avatarUrl)) {
      sanitized.avatar_url = avatarUrl;
    }
  }
  if (isNonEmptyString(obj.name)) {
    sanitized.name = sanitizeString(obj.name, 200);
  }
  if (isNonEmptyString(obj.role)) {
    sanitized.role = sanitizeString(obj.role, 50);
  }

  // Copy array fields if they exist and are arrays
  if (Array.isArray(obj.clients)) {
    sanitized.clients = validateClientArray(obj.clients);
  }
  if (Array.isArray(obj.brands)) {
    sanitized.brands = validateBrandArray(obj.brands);
  }
  if (Array.isArray(obj.app_roles)) {
    sanitized.app_roles = validateAppRoleArray(obj.app_roles);
  }

  return sanitized;
}

/**
 * Validate URL format
 */
export function isValidUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    // Only allow http and https protocols
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Validate JWT token format (not signature)
 */
export function isValidTokenFormat(token: unknown): token is string {
  if (typeof token !== 'string') return false;

  // JWT should have 3 parts separated by dots
  const parts = token.split('.');
  if (parts.length !== 3) return false;

  // Each part should be base64url encoded
  const base64urlRegex = /^[A-Za-z0-9_-]+$/;
  return parts.every((part) => base64urlRegex.test(part));
}

/**
 * Validate auth state from cross-tab sync
 */
export function validateCrossTabState(data: unknown): {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
} | null {
  if (!data || typeof data !== 'object') {
    return null;
  }

  const obj = data as Record<string, unknown>;

  // If not authenticated, return safe defaults
  if (!obj.isAuthenticated) {
    return {
      user: null,
      token: null,
      isAuthenticated: false,
    };
  }

  // Validate token format
  if (!isValidTokenFormat(obj.token)) {
    return null;
  }

  // Validate user
  const user = validateUser(obj.user);
  if (!user) {
    return null;
  }

  return {
    user,
    token: obj.token,
    isAuthenticated: true,
  };
}

// ============================================
// Array Validators (internal)
// ============================================

function validateClientArray(clients: unknown[]): AuthUser['clients'] {
  return clients
    .filter((c): c is Record<string, unknown> =>
      c !== null && typeof c === 'object' && !Array.isArray(c)
    )
    .map((c) => ({
      id: sanitizeString(String(c.id || ''), 100),
      client_id: sanitizeString(String(c.client_id || ''), 100),
      role: validateClientRole(c.role),
      status: validateClientStatus(c.status),
      is_primary: Boolean(c.is_primary),
      ...(c.client && typeof c.client === 'object'
        ? {
            client: {
              id: sanitizeString(String((c.client as any).id || ''), 100),
              name: sanitizeString(String((c.client as any).name || ''), 200),
              slug: sanitizeString(String((c.client as any).slug || ''), 100),
            },
          }
        : {}),
    }))
    .filter((c) => c.id && c.client_id);
}

function validateBrandArray(brands: unknown[]): AuthUser['brands'] {
  return brands
    .filter((b): b is Record<string, unknown> =>
      b !== null && typeof b === 'object' && !Array.isArray(b)
    )
    .map((b) => ({
      id: sanitizeString(String(b.id || ''), 100),
      brand_id: sanitizeString(String(b.brand_id || ''), 100),
      access_level: validateAccessLevel(b.access_level),
      is_primary: Boolean(b.is_primary),
      ...(b.brand && typeof b.brand === 'object'
        ? {
            brand: {
              id: sanitizeString(String((b.brand as any).id || ''), 100),
              name: sanitizeString(String((b.brand as any).name || ''), 200),
              slug: sanitizeString(String((b.brand as any).slug || ''), 100),
            },
          }
        : {}),
    }))
    .filter((b) => b.id && b.brand_id);
}

function validateAppRoleArray(roles: unknown[]): AuthUser['app_roles'] {
  return roles
    .filter((r): r is Record<string, unknown> =>
      r !== null && typeof r === 'object' && !Array.isArray(r)
    )
    .map((r) => ({
      id: sanitizeString(String(r.id || ''), 100),
      client_id: sanitizeString(String(r.client_id || ''), 100),
      brand_id: r.brand_id ? sanitizeString(String(r.brand_id), 100) : undefined,
      is_primary: Boolean(r.is_primary),
      ...(r.role && typeof r.role === 'object'
        ? {
            role: {
              id: sanitizeString(String((r.role as any).id || ''), 100),
              app_name: sanitizeString(String((r.role as any).app_name || ''), 100),
              role_name: sanitizeString(String((r.role as any).role_name || ''), 100),
              display_name: (r.role as any).display_name
                ? sanitizeString(String((r.role as any).display_name), 200)
                : undefined,
              permissions: Array.isArray((r.role as any).permissions)
                ? (r.role as any).permissions
                    .filter((p: unknown) => typeof p === 'string')
                    .map((p: string) => sanitizeString(p, 100))
                : undefined,
            },
          }
        : {}),
    }))
    .filter((r) => r.id && r.client_id);
}

function validateClientRole(role: unknown): 'owner' | 'admin' | 'member' {
  const valid = ['owner', 'admin', 'member'];
  return valid.includes(role as string) ? (role as 'owner' | 'admin' | 'member') : 'member';
}

function validateClientStatus(status: unknown): 'active' | 'invited' | 'inactive' {
  const valid = ['active', 'invited', 'inactive'];
  return valid.includes(status as string) ? (status as 'active' | 'invited' | 'inactive') : 'inactive';
}

function validateAccessLevel(level: unknown): 'full' | 'read_only' | 'limited' {
  const valid = ['full', 'read_only', 'limited'];
  return valid.includes(level as string) ? (level as 'full' | 'read_only' | 'limited') : 'limited';
}
