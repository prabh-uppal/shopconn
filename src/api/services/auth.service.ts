import { apiRequest } from '../config';
import { AUTH_ENDPOINTS } from '../endpoints';
import type {
  ApiResponse,
  AuthMeResponse,
  AuthResponse,
  DeviceSessionInfo,
  LinkedAccountInfo,
  LoginPayload,
  RefreshResponse,
  RegisterPayload,
  ResendVerificationResponse,
  VerifyEmailPayload,
  VerifyEmailResponse,
} from '../types';
import { getDeviceInfo } from '../utils/device';
import { clearAuthTokens, setAuthTokens } from '../utils/tokenStorage';

export const authService = {
  async login(payload: LoginPayload): Promise<AuthResponse> {
    const res = await apiRequest<ApiResponse<AuthResponse>>(AUTH_ENDPOINTS.login, {
      data: { ...payload, ...getDeviceInfo() },
    });
    setAuthTokens(res.data.accessToken);
    return res.data;
  },

  async register(payload: RegisterPayload): Promise<AuthResponse> {
    const res = await apiRequest<ApiResponse<AuthResponse>>(AUTH_ENDPOINTS.register, {
      data: { ...payload, ...getDeviceInfo() },
    });
    setAuthTokens(res.data.accessToken);
    return res.data;
  },

  async getMe(): Promise<AuthMeResponse> {
    const res = await apiRequest<ApiResponse<AuthMeResponse>>(AUTH_ENDPOINTS.me);
    return res.data;
  },

  async listLinkedAccounts(): Promise<LinkedAccountInfo[]> {
    const res = await apiRequest<ApiResponse<LinkedAccountInfo[]>>(AUTH_ENDPOINTS.linkedAccounts);
    return res.data;
  },

  async switchAccount(targetUserId: string): Promise<AuthResponse> {
    const res = await apiRequest<ApiResponse<AuthResponse>>(AUTH_ENDPOINTS.switchAccount, {
      data: { targetUserId, ...getDeviceInfo() },
    });
    setAuthTokens(res.data.accessToken);
    return res.data;
  },

  async listSessions(): Promise<DeviceSessionInfo[]> {
    const res = await apiRequest<ApiResponse<DeviceSessionInfo[]>>(AUTH_ENDPOINTS.sessions);
    return res.data;
  },

  async revokeSession(sessionId: string): Promise<void> {
    await apiRequest<ApiResponse<null>>(AUTH_ENDPOINTS.revokeSession(sessionId));
  },

  async refresh(): Promise<RefreshResponse> {
    const res = await apiRequest<ApiResponse<RefreshResponse>>(AUTH_ENDPOINTS.refresh, {
      data: { ...getDeviceInfo() },
    });
    setAuthTokens(res.data.accessToken);
    return res.data;
  },

  async verifyEmail(payload: VerifyEmailPayload): Promise<VerifyEmailResponse> {
    const res = await apiRequest<ApiResponse<VerifyEmailResponse>, VerifyEmailPayload>(
      AUTH_ENDPOINTS.verifyEmail,
      { data: payload },
    );
    return res.data;
  },

  async resendVerification(): Promise<ResendVerificationResponse> {
    const res = await apiRequest<ApiResponse<ResendVerificationResponse>>(
      AUTH_ENDPOINTS.resendVerification,
    );
    return res.data;
  },

  async logout(): Promise<void> {
    try {
      await apiRequest<ApiResponse<null>>(AUTH_ENDPOINTS.logout, { data: {} });
    } finally {
      clearAuthTokens();
    }
  },

  async logoutAll(keepCurrent = false): Promise<void> {
    try {
      await apiRequest<ApiResponse<null>, never, { keepCurrent?: boolean }>(
        AUTH_ENDPOINTS.logoutAll,
        { params: keepCurrent ? { keepCurrent: true } : undefined },
      );
    } finally {
      if (!keepCurrent) {
        clearAuthTokens();
      }
    }
  },
};
