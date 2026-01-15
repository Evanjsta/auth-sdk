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

## License

MIT
