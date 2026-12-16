import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAtom, useSetAtom } from 'jotai';
import { queryClient, queryKeys } from '../api/config';
import { authService, userService } from '../api/services';
import type {
  AuthUser,
  OnboardingPayload,
  Shop,
  UserProfileRecord,
} from '../api/types';
import {
  clearAuthTokens,
  getAccessToken,
  getApiErrorMessage,
  hasSessionHint,
} from '../api/utils';
import {
  accessTokenAtom,
  authModalModeAtom,
  authModalOpenAtom,
  authProfileAtom,
  authPromptReasonAtom,
  authShopsAtom,
  authUserAtom,
} from '../store';
import { upsertProfile } from './store';

export interface AppUser {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  username?: string | null;
  role?: 'buyer' | 'seller' | 'admin';
  onboardingCompleted?: boolean;
  isLocalGuest?: boolean;
}

interface AuthContextType {
  user: AppUser | null;
  authUser: AuthUser | null;
  profile: UserProfileRecord | null;
  shops: Shop[];
  isAuthenticated: boolean;
  isGuest: boolean;
  needsEmailVerification: boolean;
  needsOnboarding: boolean;
  loading: boolean;
  signIn: () => Promise<void>;
  signInAnonymouslyUser: () => Promise<void>;
  logout: () => Promise<void>;
  authError: string | null;
  setAuthError: (error: string | null) => void;
  signInWithEmail: (identifier: string, password: string) => Promise<void>;
  signUpWithEmail: (
    email: string,
    password: string,
    displayName: string,
    role?: 'buyer' | 'seller',
  ) => Promise<void>;
  switchAccount: (targetUserId: string) => Promise<void>;
  verifyEmailCode: (code: string) => Promise<void>;
  resendVerificationCode: () => Promise<{ sent: boolean; expiresInMinutes: number }>;
  completeOnboarding: (payload: OnboardingPayload) => Promise<void>;
  refreshSessionUser: () => Promise<void>;
  openAuthModal: (reason?: string, mode?: 'signin' | 'signup') => void;
  closeAuthModal: () => void;
  requireAuthAction: (reason: string, action: () => void) => boolean;
}

const GUEST_STORAGE_KEY = 'shopconn_guest_user';

function loadGuestUser(): AppUser | null {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveGuestUser(guest: AppUser | null) {
  if (guest) {
    localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(guest));
  } else {
    localStorage.removeItem(GUEST_STORAGE_KEY);
  }
}

function syncLegacyProfileStore(
  user: AuthUser,
  profile: UserProfileRecord,
  shops: Shop[] = [],
) {
  const primaryShop = shops[0];
  upsertProfile({
    uid: user.id,
    displayName: profile.displayName,
    email: user.email,
    photoURL: profile.avatarUrl || '',
    role: user.role === 'seller' ? 'seller' : 'buyer',
    bio: profile.bio || '',
    username: profile.username || undefined,
    bannerURL: primaryShop?.bannerUrl || profile.coverUrl || undefined,
    shopName: primaryShop?.name,
    shopCategory: primaryShop?.category,
    phone: profile.phone || undefined,
  });
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authUser, setAuthUser] = useAtom(authUserAtom);
  const [authProfile, setAuthProfile] = useAtom(authProfileAtom);
  const [authShops, setAuthShops] = useAtom(authShopsAtom);
  const setAccessToken = useSetAtom(accessTokenAtom);
  const setAuthModalOpen = useSetAtom(authModalOpenAtom);
  const setAuthModalMode = useSetAtom(authModalModeAtom);
  const setAuthPromptReason = useSetAtom(authPromptReasonAtom);

  const [guestUser, setGuestUser] = useState<AppUser | null>(loadGuestUser);
  const [loading, setLoading] = useState<boolean>(() =>
    Boolean(getAccessToken() || hasSessionHint()),
  );
  const [authError, setAuthError] = useState<string | null>(null);

  const applySessionData = useCallback(
    (
      nextUser: AuthUser,
      nextProfile: UserProfileRecord,
      nextShops: Shop[] = [],
      accessToken?: string,
    ) => {
      saveGuestUser(null);
      setGuestUser(null);
      setAuthUser(nextUser);
      setAuthProfile(nextProfile);
      setAuthShops(nextShops);
      if (accessToken) setAccessToken(accessToken);
      syncLegacyProfileStore(nextUser, nextProfile, nextShops);
      queryClient.setQueryData(queryKeys.auth.me, {
        user: nextUser,
        profile: nextProfile,
        shops: nextShops,
      });
      void queryClient.invalidateQueries({ queryKey: ['auth', 'linked-accounts'] });
      void queryClient.invalidateQueries({ queryKey: ['auth', 'sessions'] });
    },
    [setAccessToken, setAuthProfile, setAuthShops, setAuthUser],
  );

  const refreshSessionUser = useCallback(async () => {
    if (!getAccessToken() && !hasSessionHint()) {
      setLoading(false);
      return;
    }

    try {
      // On fresh page load, restore accessToken silently from HttpOnly refresh cookie
      if (!getAccessToken()) {
        const refreshed = await authService.refresh();
        applySessionData(
          refreshed.user,
          refreshed.profile,
          refreshed.shops ?? [],
          refreshed.accessToken,
        );
        return;
      }

      const me = await authService.getMe();
      applySessionData(me.user, me.profile, me.shops ?? []);
    } catch {
      clearAuthTokens();
      setAuthUser(null);
      setAuthProfile(null);
      setAuthShops([]);
      setAccessToken(null);
    } finally {
      setLoading(false);
    }
  }, [applySessionData, setAccessToken, setAuthProfile, setAuthShops, setAuthUser]);

  useEffect(() => {
    void refreshSessionUser();
  }, [refreshSessionUser]);

  const user = useMemo<AppUser | null>(() => {
    if (authUser && authProfile) {
      return {
        uid: authUser.id,
        displayName: authProfile.displayName,
        email: authUser.email,
        photoURL: authProfile.avatarUrl || '',
        username: authProfile.username,
        role: authUser.role,
        onboardingCompleted: authUser.onboardingCompleted,
        isLocalGuest: false,
      };
    }
    return guestUser;
  }, [authUser, authProfile, guestUser]);

  const isAuthenticated = Boolean(authUser && authProfile);
  const isGuest = !isAuthenticated;
  const needsEmailVerification = Boolean(authUser && !authUser.emailVerified);
  const needsOnboarding = Boolean(authUser && authUser.emailVerified && !authUser.onboardingCompleted);

  const openAuthModal = useCallback(
    (reason?: string, mode: 'signin' | 'signup' = 'signin') => {
      setAuthError(null);
      setAuthPromptReason(reason ?? null);
      setAuthModalMode(mode);
      setAuthModalOpen(true);
    },
    [setAuthModalMode, setAuthModalOpen, setAuthPromptReason],
  );

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
    setAuthPromptReason(null);
    setAuthError(null);
  }, [setAuthModalOpen, setAuthPromptReason]);

  const requireAuthAction = useCallback(
    (reason: string, action: () => void): boolean => {
      if (!isAuthenticated) {
        openAuthModal(reason, 'signin');
        return false;
      }
      action();
      return true;
    },
    [isAuthenticated, openAuthModal],
  );

  const signIn = async () => {
    openAuthModal('Sign in to access your profile, likes, comments, and shops.', 'signin');
  };

  const signInAnonymouslyUser = async () => {
    const uid = 'guest_' + Math.random().toString(36).slice(2, 11);
    const guest: AppUser = {
      uid,
      displayName: `Guest_${uid.slice(6)}`,
      email: `guest_${uid.slice(6)}@shopconn.local`,
      photoURL: '',
      isLocalGuest: true,
    };
    saveGuestUser(guest);
    setGuestUser(guest);
    closeAuthModal();
  };

  const signInWithEmail = async (identifier: string, password: string) => {
    setAuthError(null);
    try {
      const data = await authService.login({ identifier, password });
      applySessionData(data.user, data.profile, data.shops ?? [], data.accessToken);
      closeAuthModal();
    } catch (error) {
      const msg = getApiErrorMessage(error, 'Invalid email/username or password.');
      setAuthError(msg);
      throw new Error(msg);
    }
  };

  const signUpWithEmail = async (
    email: string,
    password: string,
    displayName: string,
    role: 'buyer' | 'seller' = 'buyer',
  ) => {
    setAuthError(null);
    try {
      const data = await authService.register({ email, password, displayName, role });
      applySessionData(data.user, data.profile, data.shops ?? [], data.accessToken);
      closeAuthModal();
    } catch (error) {
      const msg = getApiErrorMessage(error, 'Failed to create account.');
      setAuthError(msg);
      throw new Error(msg);
    }
  };

  const switchAccount = async (targetUserId: string) => {
    setAuthError(null);
    try {
      const data = await authService.switchAccount(targetUserId);
      applySessionData(data.user, data.profile, data.shops ?? [], data.accessToken);
    } catch (error) {
      const msg = getApiErrorMessage(error, 'Failed to switch account.');
      setAuthError(msg);
      throw new Error(msg);
    }
  };

  const verifyEmailCode = async (code: string) => {
    setAuthError(null);
    try {
      const data = await authService.verifyEmail({ code });
      if (authProfile) {
        applySessionData(data.user, authProfile, authShops);
      } else {
        setAuthUser(data.user);
      }
    } catch (error) {
      const msg = getApiErrorMessage(error, 'Invalid verification code.');
      setAuthError(msg);
      throw new Error(msg);
    }
  };

  const resendVerificationCode = async () => {
    setAuthError(null);
    try {
      return await authService.resendVerification();
    } catch (error) {
      const msg = getApiErrorMessage(error, 'Unable to resend verification code.');
      setAuthError(msg);
      throw new Error(msg);
    }
  };

  const completeOnboarding = async (payload: OnboardingPayload) => {
    setAuthError(null);
    try {
      const data = await userService.completeOnboarding(payload);
      applySessionData(data.user, data.profile, data.shops ?? [], data.accessToken);
    } catch (error) {
      const msg = getApiErrorMessage(error, 'Failed to save onboarding details.');
      setAuthError(msg);
      throw new Error(msg);
    }
  };

  const logout = async () => {
    try {
      await authService.logout();
    } finally {
      clearAuthTokens();
      saveGuestUser(null);
      setGuestUser(null);
      setAuthUser(null);
      setAuthProfile(null);
      setAuthShops([]);
      setAccessToken(null);
      setAuthError(null);
      queryClient.removeQueries({ queryKey: queryKeys.auth.me });
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authUser,
        profile: authProfile,
        shops: authShops,
        isAuthenticated,
        isGuest,
        needsEmailVerification,
        needsOnboarding,
        loading,
        signIn,
        signInAnonymouslyUser,
        logout,
        authError,
        setAuthError,
        signInWithEmail,
        signUpWithEmail,
        switchAccount,
        verifyEmailCode,
        resendVerificationCode,
        completeOnboarding,
        refreshSessionUser,
        openAuthModal,
        closeAuthModal,
        requireAuthAction,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
