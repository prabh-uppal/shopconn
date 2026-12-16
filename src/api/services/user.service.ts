import { apiRequest } from '../config';
import { USER_ENDPOINTS } from '../endpoints';
import type {
  ApiResponse,
  AuthMeResponse,
  OnboardingPayload,
  OnboardingResponse,
  UpdateProfilePayload,
  UserProfileRecord,
} from '../types';
import { setAuthTokens } from '../utils/tokenStorage';

export const userService = {
  async getMyProfile(): Promise<AuthMeResponse> {
    const res = await apiRequest<ApiResponse<AuthMeResponse>>(USER_ENDPOINTS.profile);
    return res.data;
  },

  async updateMyProfile(payload: UpdateProfilePayload): Promise<UserProfileRecord> {
    const res = await apiRequest<ApiResponse<UserProfileRecord>, UpdateProfilePayload>(
      USER_ENDPOINTS.updateProfile,
      { data: payload },
    );
    return res.data;
  },

  async checkUsernameAvailable(username: string): Promise<{ username: string; available: boolean }> {
    const res = await apiRequest<
      ApiResponse<{ username: string; available: boolean }>,
      never,
      { username: string }
    >(USER_ENDPOINTS.usernameAvailable, { params: { username } });
    return res.data;
  },

  async completeOnboarding(payload: OnboardingPayload): Promise<OnboardingResponse> {
    const res = await apiRequest<ApiResponse<OnboardingResponse>, OnboardingPayload>(
      USER_ENDPOINTS.onboarding,
      { data: payload },
    );
    setAuthTokens(res.data.accessToken);
    return res.data;
  },
};
