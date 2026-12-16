import type { Shop } from './shop';

export type UserRole = 'buyer' | 'seller' | 'admin';
export type OnboardingStep = 'role' | 'profile' | 'interests' | 'shop' | 'completed';

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
  emailVerified: boolean;
  emailVerifiedAt?: string | null;
  onboardingCompleted: boolean;
  onboardingStep: OnboardingStep;
  createdAt: string;
}

export interface UserProfileRecord {
  id: string;
  userId: string;
  displayName: string;
  username: string | null;
  avatarUrl: string;
  coverUrl: string;
  bio: string;
  phone: string | null;
  location: string | null;
  interests: string[];
}

export interface LoginPayload {
  identifier: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  displayName: string;
  role?: 'buyer' | 'seller';
}

export interface AuthResponse {
  user: AuthUser;
  profile: UserProfileRecord;
  shops?: Shop[];
  sessionId?: string;
  accessToken: string;
  refreshToken?: string;
  verificationSent?: boolean;
}

export interface VerifyEmailPayload {
  code: string;
}

export interface VerifyEmailResponse {
  user: AuthUser;
  alreadyVerified: boolean;
}

export interface ResendVerificationResponse {
  sent: boolean;
  expiresInMinutes: number;
}

export interface AuthMeResponse {
  user: AuthUser;
  profile: UserProfileRecord;
  shops: Shop[];
}

export interface RefreshResponse extends AuthResponse {}

export interface DeviceSessionInfo {
  id: string;
  deviceId: string;
  deviceName: string;
  platform: string;
  ipAddress: string | null;
  lastUsedAt: string;
  createdAt: string;
  expiresAt: string;
  isCurrent: boolean;
}

export interface LinkedAccountInfo {
  sessionId: string;
  userId: string;
  email: string;
  role: UserRole;
  displayName: string;
  username: string | null;
  avatarUrl: string;
  isCurrent: boolean;
}

export interface OnboardingPayload {
  role: 'buyer' | 'seller';
  displayName: string;
  username: string;
  bio?: string;
  avatarUrl?: string;
  location?: string;
  interests: string[];
  shop?: {
    name: string;
    category: string;
    description?: string;
  };
}

export interface OnboardingResponse {
  user: AuthUser;
  profile: UserProfileRecord;
  createdShop: Shop | null;
  shops: Shop[];
  accessToken: string;
}

export interface UpdateProfilePayload {
  displayName?: string;
  username?: string;
  bio?: string;
  avatarUrl?: string;
  coverUrl?: string;
  phone?: string | null;
  location?: string | null;
  interests?: string[];
}
