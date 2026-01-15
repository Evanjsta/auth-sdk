/**
 * JWT Utilities
 *
 * Utilities for decoding and validating JWT tokens.
 * Note: This only decodes tokens - validation should happen server-side.
 */

export interface JwtPayload {
  sub?: string;
  email?: string;
  exp?: number;
  iat?: number;
  iss?: string;
  aud?: string | string[];
  [key: string]: unknown;
}

/**
 * Decode a JWT token without verification
 * WARNING: This does NOT verify the signature - use only for reading claims
 */
export function decodeJwt(token: string): JwtPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) {
      return null;
    }

    // Decode the payload (middle part)
    const payload = parts[1];
    // Handle base64url encoding
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );

    return JSON.parse(jsonPayload) as JwtPayload;
  } catch {
    return null;
  }
}

/**
 * Check if a JWT token is expired
 * @param token - The JWT token string
 * @param bufferSeconds - Optional buffer time in seconds (default: 30)
 * @returns true if expired or invalid, false if valid
 */
export function isTokenExpired(token: string, bufferSeconds: number = 30): boolean {
  const payload = decodeJwt(token);

  if (!payload || typeof payload.exp !== 'number') {
    // If we can't decode or no exp claim, consider it expired for safety
    return true;
  }

  const now = Math.floor(Date.now() / 1000);
  // Add buffer to account for clock skew
  return payload.exp < now + bufferSeconds;
}

/**
 * Get the expiration date of a JWT token
 * @returns Date object or null if invalid/no expiration
 */
export function getTokenExpiration(token: string): Date | null {
  const payload = decodeJwt(token);

  if (!payload || typeof payload.exp !== 'number') {
    return null;
  }

  return new Date(payload.exp * 1000);
}

/**
 * Get time until token expires in seconds
 * @returns Seconds until expiration, or 0 if expired/invalid
 */
export function getTokenTimeRemaining(token: string): number {
  const payload = decodeJwt(token);

  if (!payload || typeof payload.exp !== 'number') {
    return 0;
  }

  const now = Math.floor(Date.now() / 1000);
  const remaining = payload.exp - now;

  return remaining > 0 ? remaining : 0;
}

/**
 * Extract user ID from JWT token
 */
export function getUserIdFromToken(token: string): string | null {
  const payload = decodeJwt(token);
  return payload?.sub ?? null;
}

/**
 * Extract email from JWT token
 */
export function getEmailFromToken(token: string): string | null {
  const payload = decodeJwt(token);
  return typeof payload?.email === 'string' ? payload.email : null;
}
