import { atom } from 'jotai';
import type { AuthUser, Shop, UserProfileRecord } from '../../api/types';
import { getAccessToken, hasSessionHint } from '../../api/utils';

export const authUserAtom = atom<AuthUser | null>(null as AuthUser | null);

export const authProfileAtom = atom<UserProfileRecord | null>(null as UserProfileRecord | null);

export const authShopsAtom = atom<Shop[]>([]);

export const accessTokenAtom = atom<string | null>(getAccessToken());

export const refreshTokenAtom = atom<string | null>(null);

export const authBootstrappingAtom = atom<boolean>(Boolean(getAccessToken() || hasSessionHint()));

export const isAuthenticatedAtom = atom((get) =>
  Boolean((get(accessTokenAtom) || hasSessionHint()) && get(authUserAtom)),
);

export const needsEmailVerificationAtom = atom((get) => {
  const user = get(authUserAtom);
  return Boolean(user && !user.emailVerified);
});

export const needsOnboardingAtom = atom((get) => {
  const user = get(authUserAtom);
  return Boolean(user && user.emailVerified && !user.onboardingCompleted);
});

export const authModalOpenAtom = atom<boolean>(false);

export const authModalModeAtom = atom<'signin' | 'signup'>('signin');

export const authPromptReasonAtom = atom<string | null>(null as string | null);
