import { atom } from 'jotai';
import type { AuthUser } from '../../api/types';
import { getAccessToken } from '../../api/utils';

export const authUserAtom = atom<AuthUser | null>(null as AuthUser | null);

export const accessTokenAtom = atom<string | null>(getAccessToken());

export const isAuthenticatedAtom = atom((get) => Boolean(get(accessTokenAtom) && get(authUserAtom)));

export const authModalOpenAtom = atom<boolean>(false);
