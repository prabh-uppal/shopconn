import { apiRequest } from '../config';
import { AUTH_ENDPOINTS } from '../endpoints';
import type {
  ApiResponse,
  AuthResponse,
  AuthUser,
  LoginPayload,
  RegisterPayload,
} from '../types';
import { clearAccessToken, setAccessToken } from '../utils/tokenStorage';

export const authService = {
  async login(payload: LoginPayload): Promise<AuthResponse> {
    const res = await apiRequest<ApiResponse<AuthResponse>, LoginPayload>(AUTH_ENDPOINTS.login, {
      data: payload,
    });
    setAccessToken(res.data.accessToken);
    return res.data;
  },

  async register(payload: RegisterPayload): Promise<AuthResponse> {
    const res = await apiRequest<ApiResponse<AuthResponse>, RegisterPayload>(
      AUTH_ENDPOINTS.register,
      { data: payload },
    );
    setAccessToken(res.data.accessToken);
    return res.data;
  },

  async getMe(): Promise<AuthUser> {
    const res = await apiRequest<ApiResponse<AuthUser>>(AUTH_ENDPOINTS.me);
    return res.data;
  },

  async logout(): Promise<void> {
    try {
      await apiRequest(AUTH_ENDPOINTS.logout);
    } finally {
      clearAccessToken();
    }
  },
};
