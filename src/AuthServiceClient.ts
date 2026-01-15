/**
 * Auth Service Client
 *
 * Main client class for interacting with the DripEdge Context Service authentication APIs.
 */

import axios, { AxiosInstance, AxiosError } from 'axios';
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
  AuthApiResponse,
  UserProfile,
  UpdateProfileRequest,
  ProfileResponse,
} from './types.js';
import { AuthServiceError } from './errors.js';
import { getAuthApiBaseUrl, getContextServiceUrl } from './config.js';

export class AuthServiceClient {
  private axios: AxiosInstance;
  private baseUrl: string;
  private contextServiceUrl: string;

  constructor(config: AuthServiceConfig = {}) {
    this.baseUrl = getAuthApiBaseUrl(config);
    this.contextServiceUrl = getContextServiceUrl(config);

    this.axios = axios.create({
      baseURL: this.baseUrl,
      timeout: config.timeout || 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.setupInterceptors();
  }

  private setupInterceptors(): void {
    // Response interceptor for error handling
    this.axios.interceptors.response.use(
      (response) => response,
      (error: AxiosError<AuthApiResponse>) => {
        const message = error.response?.data?.error || error.response?.data?.message || error.message;
        const statusCode = error.response?.status;
        const errorCode = error.response?.data?.error;

        throw new AuthServiceError(message, statusCode, errorCode);
      }
    );
  }

  /**
   * Login with email and password
   */
  async login(credentials: LoginCredentials): Promise<LoginResponse> {
    const response = await this.axios.post<AuthApiResponse<LoginResponse>>(
      '/login',
      credentials
    );

    if (!response.data.success || !response.data.data) {
      throw new AuthServiceError(
        response.data.error || 'Login failed',
        response.status
      );
    }

    return response.data.data;
  }

  /**
   * Verify session with JWT token
   */
  async verifySession(token: string): Promise<VerifySessionResponse> {
    const response = await this.axios.post<VerifySessionResponse>(
      '/verify',
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    return response.data;
  }

  /**
   * Request password reset email
   */
  async forgotPassword(request: ForgotPasswordRequest): Promise<ForgotPasswordResponse> {
    const response = await this.axios.post<AuthApiResponse<ForgotPasswordResponse>>(
      '/forgot-password',
      request
    );

    if (!response.data.success) {
      throw new AuthServiceError(
        response.data.error || 'Failed to send reset email',
        response.status
      );
    }

    return {
      success: true,
      message: response.data.message || 'Password reset email sent',
    };
  }

  /**
   * Reset password using token from email
   */
  async resetPassword(request: ResetPasswordRequest): Promise<ResetPasswordResponse> {
    const response = await this.axios.post<AuthApiResponse<ResetPasswordResponse>>(
      '/reset-password',
      request
    );

    if (!response.data.success) {
      throw new AuthServiceError(
        response.data.error || 'Failed to reset password',
        response.status
      );
    }

    return {
      success: true,
      message: response.data.message || 'Password reset successfully',
    };
  }

  /**
   * Check if password reset token is valid
   */
  async checkResetToken(token: string): Promise<CheckResetTokenResponse> {
    const response = await this.axios.get<AuthApiResponse<CheckResetTokenResponse>>(
      `/reset-password/${token}`
    );

    if (!response.data.success || !response.data.data) {
      return { valid: false };
    }

    return response.data.data;
  }

  /**
   * Get user profile by ID
   */
  async getProfile(userId: string, token?: string): Promise<UserProfile> {
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await this.axios.get<UserProfile>(
      `/users/${userId}`,
      { headers }
    );

    return response.data;
  }

  /**
   * Update user profile
   */
  async updateProfile(
    userId: string,
    data: UpdateProfileRequest,
    token?: string
  ): Promise<UserProfile> {
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await this.axios.patch<ProfileResponse>(
      `/users/${userId}`,
      data,
      { headers }
    );

    if (!response.data.success || !response.data.data) {
      throw new AuthServiceError(
        response.data.error || 'Failed to update profile',
        response.status
      );
    }

    return response.data.data;
  }

  /**
   * Get the context service base URL
   */
  getContextServiceUrl(): string {
    return this.contextServiceUrl;
  }

  /**
   * Get the auth API base URL
   */
  getBaseUrl(): string {
    return this.baseUrl;
  }
}

/**
 * Create a new AuthServiceClient instance
 */
export function createAuthServiceClient(config?: AuthServiceConfig): AuthServiceClient {
  return new AuthServiceClient(config);
}

export default AuthServiceClient;
