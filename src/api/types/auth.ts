export type UserRole = 'buyer' | 'seller' | 'admin';

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  username?: string | null;
  photoUrl?: string | null;
  bio?: string | null;
  phone?: string | null;
  role: UserRole;
  createdAt: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  displayName: string;
  username?: string;
  role?: 'buyer' | 'seller';
}

export interface AuthResponse {
  user: AuthUser;
  accessToken: string;
}
