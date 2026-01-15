# @dripedge-io/auth-sdk

Authentication SDK for DripEdge applications. Provides shared authentication utilities including API client, Zustand store, React Query hooks, and storage utilities.

## Installation

```bash
npm install @dripedge-io/auth-sdk
```

## Features

- **AuthServiceClient** - Axios-based client for auth API calls
- **Zustand Store** - Pre-configured auth state management with persistence
- **React Query Hooks** - Data fetching hooks for auth operations
- **Storage Utilities** - Configurable localStorage management
- **Cross-tab Sync** - Automatic auth state synchronization across browser tabs

## Quick Start

```typescript
import {
  AuthServiceClient,
  createAuthStore,
  createAuthSelectors
} from '@dripedge-io/auth-sdk';

// Configure the client
const authClient = new AuthServiceClient({
  baseUrl: '/api/auth',  // Your auth API endpoint
  timeout: 30000,
});

// Create a store for your app
const useAuthStore = createAuthStore({
  storageKey: 'my-app-auth',
  enableCrossTabSync: true,
});

// Create selector hooks
const selectors = createAuthSelectors(useAuthStore);
export const { useAuthUser, useAuthToken, useIsAuthenticated } = selectors;
```

## API Client Usage

```typescript
// Login
const result = await authClient.login({
  email: 'user@example.com',
  password: 'password'
});

// Verify session
const session = await authClient.verifySession();

// Forgot password
await authClient.forgotPassword({ email: 'user@example.com' });

// Reset password
await authClient.resetPassword({ token: 'reset-token', password: 'new-password' });
```

## Store Usage

```typescript
import { useAuthStore } from './auth-config';

function LoginButton() {
  const { login, logout, isAuthenticated, user } = useAuthStore();

  if (isAuthenticated) {
    return (
      <div>
        Welcome, {user?.email}
        <button onClick={logout}>Logout</button>
      </div>
    );
  }

  return <button onClick={() => login(userData, token)}>Login</button>;
}
```

## Configuration

### Storage Keys

```typescript
import { configureStorage } from '@dripedge-io/auth-sdk';

configureStorage({
  tokenKey: 'auth_token',
  userKey: 'auth_user',
  storeKey: 'app-auth-storage',
});
```

### Next.js Proxy Support

For Next.js apps using API proxy routes:

```typescript
const authClient = new AuthServiceClient({
  baseUrl: '/api/context/api/auth',  // Proxied through Next.js
});
```

## Security

### Token Storage

This SDK stores JWT tokens in `localStorage` by default. While this enables features like cross-tab synchronization and persistence, it has security implications:

**XSS Vulnerability:** If your application is vulnerable to Cross-Site Scripting (XSS) attacks, an attacker could potentially access tokens stored in localStorage.

**Mitigations implemented:**
- All user data is validated and sanitized before storage
- Token format is validated before acceptance
- Cross-tab sync validates incoming data to prevent injection
- Expired tokens are automatically rejected

**Recommended practices:**
1. Implement strong Content Security Policy (CSP) headers
2. Use HTTPOnly cookies for token storage in high-security applications (requires backend changes)
3. Keep token lifetimes short and implement refresh tokens
4. Sanitize all user inputs to prevent XSS

### JWT Utilities

The SDK provides utilities for working with JWT tokens:

```typescript
import {
  isTokenExpired,
  getTokenExpiration,
  getTokenTimeRemaining,
  decodeJwt,
} from '@dripedge-io/auth-sdk';

// Check if token is expired (with 30s buffer)
if (isTokenExpired(token)) {
  // Redirect to login
}

// Get expiration date
const expiresAt = getTokenExpiration(token);

// Get seconds until expiration
const remaining = getTokenTimeRemaining(token);

// Decode token payload (does NOT verify signature)
const payload = decodeJwt(token);
```

**Important:** `decodeJwt` only decodes the token payload - it does NOT verify the signature. Always verify tokens server-side.

### Validation Utilities

```typescript
import {
  validateUser,
  isValidEmail,
  sanitizeString,
  isValidTokenFormat,
} from '@dripedge-io/auth-sdk';

// Validate and sanitize user object
const safeUser = validateUser(untrustedData);

// Validate email format
if (!isValidEmail(email)) {
  // Handle invalid email
}

// Sanitize user input
const safeName = sanitizeString(userInput, 100); // max 100 chars
```

### Security Best Practices

1. **Never trust client-side data** - Always validate on the server
2. **Use HTTPS** - The SDK defaults to HTTPS URLs in production
3. **Implement CORS** - Configure your API to only accept requests from trusted origins
4. **Short token lifetimes** - Use short-lived access tokens with refresh tokens
5. **Audit logging** - Log authentication events server-side

## License

MIT
