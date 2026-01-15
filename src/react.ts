/**
 * Auth SDK React Hooks
 *
 * React Query hooks for authentication operations.
 * Optional export - requires @tanstack/react-query as peer dependency.
 */

import {
  useMutation,
  useQuery,
  useQueryClient,
  UseMutationOptions,
  UseQueryOptions,
  QueryClient,
} from '@tanstack/react-query';
import { useMemo, useRef, useCallback } from 'react';
import type {
  AuthServiceConfig,
  LoginCredentials,
  LoginResponse,
  VerifySessionResponse,
  ForgotPasswordRequest,
  ForgotPasswordResponse,
  ResetPasswordRequest,
  ResetPasswordResponse,
  CheckResetTokenResponse,
  UserProfile,
  UpdateProfileRequest,
} from './types.js';
import { AuthServiceClient } from './AuthServiceClient.js';
import { AuthServiceError } from './errors.js';

// ============================================
// Client Hook
// ============================================

/**
 * Create or get memoized AuthServiceClient instance
 *
 * @example
 * // Basic usage
 * const client = useAuthServiceClient();
 *
 * // With Next.js proxy
 * const client = useAuthServiceClient({ baseUrl: '/api/context/api/auth' });
 *
 * // Direct to context service
 * const client = useAuthServiceClient({ contextServiceUrl: 'https://context.dripedge.io' });
 */
export function useAuthServiceClient(config?: AuthServiceConfig): AuthServiceClient {
  // Use ref to maintain stable config reference
  const configRef = useRef(config);

  // Only update ref if config actually changed (deep comparison would be better but this is simpler)
  if (
    config?.baseUrl !== configRef.current?.baseUrl ||
    config?.contextServiceUrl !== configRef.current?.contextServiceUrl ||
    config?.environment !== configRef.current?.environment ||
    config?.timeout !== configRef.current?.timeout
  ) {
    configRef.current = config;
  }

  return useMemo(
    () => new AuthServiceClient(configRef.current),
    [configRef.current?.baseUrl, configRef.current?.contextServiceUrl, configRef.current?.environment, configRef.current?.timeout]
  );
}

// ============================================
// Mutation Hooks
// ============================================

/**
 * Login mutation hook
 *
 * @example
 * const client = useAuthServiceClient({ baseUrl: '/api/context/api/auth' });
 * const { mutate: login, isPending } = useLogin(client, {
 *   onSuccess: (data) => {
 *     // Store token and user
 *     authStore.login(data.user, data.token);
 *   },
 * });
 *
 * // Then call
 * login({ email: 'user@example.com', password: 'password' });
 */
export function useLogin(
  client: AuthServiceClient,
  options?: Omit<UseMutationOptions<LoginResponse, AuthServiceError, LoginCredentials>, 'mutationFn'>
) {
  const queryClient = useQueryClient();

  return useMutation<LoginResponse, AuthServiceError, LoginCredentials>({
    mutationFn: (credentials) => client.login(credentials),
    ...options,
    onSuccess: (data, variables, context) => {
      // Invalidate session query on successful login
      queryClient.invalidateQueries({ queryKey: ['auth', 'session'] });
      // Call user's onSuccess if provided
      if (options?.onSuccess) {
        (options.onSuccess as (data: LoginResponse, variables: LoginCredentials, context: unknown) => void)(data, variables, context);
      }
    },
  });
}

/**
 * Forgot password mutation hook
 */
export function useForgotPassword(
  client: AuthServiceClient,
  options?: Omit<UseMutationOptions<ForgotPasswordResponse, AuthServiceError, ForgotPasswordRequest>, 'mutationFn'>
) {
  return useMutation<ForgotPasswordResponse, AuthServiceError, ForgotPasswordRequest>({
    mutationFn: (request) => client.forgotPassword(request),
    ...options,
  });
}

/**
 * Reset password mutation hook
 */
export function useResetPassword(
  client: AuthServiceClient,
  options?: Omit<UseMutationOptions<ResetPasswordResponse, AuthServiceError, ResetPasswordRequest>, 'mutationFn'>
) {
  return useMutation<ResetPasswordResponse, AuthServiceError, ResetPasswordRequest>({
    mutationFn: (request) => client.resetPassword(request),
    ...options,
  });
}

// ============================================
// Query Hooks
// ============================================

/**
 * Default query options to prevent excessive refetching
 */
const DEFAULT_SESSION_OPTIONS = {
  staleTime: 15 * 60 * 1000, // 15 minutes
  gcTime: 30 * 60 * 1000, // 30 minutes (formerly cacheTime)
  retry: false,
  refetchOnWindowFocus: false,
  refetchOnMount: false,
  refetchOnReconnect: false,
};

/**
 * Verify session query hook
 *
 * @example
 * const client = useAuthServiceClient({ baseUrl: '/api/context/api/auth' });
 * const token = useAuthToken(); // from your auth store
 * const { data, isLoading, error } = useVerifySession(client, token);
 */
export function useVerifySession(
  client: AuthServiceClient,
  token: string | null,
  options?: Omit<UseQueryOptions<VerifySessionResponse, AuthServiceError>, 'queryKey' | 'queryFn'>
) {
  return useQuery<VerifySessionResponse, AuthServiceError>({
    queryKey: ['auth', 'session', token],
    queryFn: () => {
      if (!token) {
        return Promise.resolve({ valid: false, error: 'No token provided' });
      }
      return client.verifySession(token);
    },
    enabled: !!token,
    ...DEFAULT_SESSION_OPTIONS,
    ...options,
  });
}

/**
 * Check reset token query hook
 */
export function useCheckResetToken(
  client: AuthServiceClient,
  token: string | null,
  options?: Omit<UseQueryOptions<CheckResetTokenResponse, AuthServiceError>, 'queryKey' | 'queryFn'>
) {
  return useQuery<CheckResetTokenResponse, AuthServiceError>({
    queryKey: ['auth', 'resetToken', token],
    queryFn: () => {
      if (!token) {
        return Promise.resolve({ valid: false });
      }
      return client.checkResetToken(token);
    },
    enabled: !!token,
    retry: false,
    staleTime: 0, // Always check fresh for reset tokens
    ...options,
  });
}

// ============================================
// Profile Hooks
// ============================================

/**
 * Get user profile query hook
 */
export function useUserProfile(
  client: AuthServiceClient,
  userId: string | null,
  token?: string,
  options?: Omit<UseQueryOptions<UserProfile, AuthServiceError>, 'queryKey' | 'queryFn'>
) {
  return useQuery<UserProfile, AuthServiceError>({
    queryKey: ['user', 'profile', userId],
    queryFn: () => {
      if (!userId) {
        throw new AuthServiceError('User ID is required');
      }
      return client.getProfile(userId, token);
    },
    enabled: !!userId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    ...options,
  });
}

/**
 * Update user profile mutation hook
 */
export function useUpdateProfile(
  client: AuthServiceClient,
  token?: string,
  options?: Omit<
    UseMutationOptions<
      UserProfile,
      AuthServiceError,
      { userId: string; data: UpdateProfileRequest }
    >,
    'mutationFn'
  >
) {
  const queryClient = useQueryClient();

  return useMutation<
    UserProfile,
    AuthServiceError,
    { userId: string; data: UpdateProfileRequest }
  >({
    mutationFn: ({ userId, data }) => client.updateProfile(userId, data, token),
    ...options,
    onSuccess: (data, variables, context) => {
      // Update the profile cache
      queryClient.setQueryData(['user', 'profile', variables.userId], data);
      // Call user's onSuccess if provided
      if (options?.onSuccess) {
        (options.onSuccess as (data: UserProfile, variables: { userId: string; data: UpdateProfileRequest }, context: unknown) => void)(data, variables, context);
      }
    },
  });
}

// ============================================
// Utility Hooks
// ============================================

/**
 * Hook to invalidate all auth-related queries
 * Useful after logout to clear cached session data
 */
export function useInvalidateAuthQueries() {
  const queryClient = useQueryClient();

  return useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['auth'] });
    queryClient.invalidateQueries({ queryKey: ['user'] });
  }, [queryClient]);
}

/**
 * Hook to clear all auth-related query cache
 * More aggressive than invalidate - removes data entirely
 */
export function useClearAuthCache() {
  const queryClient = useQueryClient();

  return useCallback(() => {
    queryClient.removeQueries({ queryKey: ['auth'] });
    queryClient.removeQueries({ queryKey: ['user'] });
  }, [queryClient]);
}
