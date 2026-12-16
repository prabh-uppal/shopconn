import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSetAtom } from 'jotai';
import {
  accessTokenAtom,
  authProfileAtom,
  authShopsAtom,
  authUserAtom,
} from '../../store';
import { queryKeys } from '../config';
import { authService } from '../services';
import type { LoginPayload, RegisterPayload } from '../types';
import { getAccessToken, hasSessionHint } from '../utils';

export function useCurrentUser() {
  const setAuthUser = useSetAtom(authUserAtom);
  const setAuthProfile = useSetAtom(authProfileAtom);
  const setAuthShops = useSetAtom(authShopsAtom);

  return useQuery({
    queryKey: queryKeys.auth.me,
    queryFn: async () => {
      const me = await authService.getMe();
      setAuthUser(me.user);
      setAuthProfile(me.profile);
      setAuthShops(me.shops ?? []);
      return me;
    },
    enabled: Boolean(getAccessToken() || hasSessionHint()),
  });
}

export function useLoginMutation() {
  const qc = useQueryClient();
  const setAuthUser = useSetAtom(authUserAtom);
  const setAuthProfile = useSetAtom(authProfileAtom);
  const setAuthShops = useSetAtom(authShopsAtom);
  const setAccessToken = useSetAtom(accessTokenAtom);

  return useMutation({
    mutationFn: (payload: LoginPayload) => authService.login(payload),
    onSuccess: (data) => {
      setAuthUser(data.user);
      setAuthProfile(data.profile);
      setAuthShops(data.shops ?? []);
      setAccessToken(data.accessToken);
      qc.setQueryData(queryKeys.auth.me, {
        user: data.user,
        profile: data.profile,
        shops: data.shops ?? [],
      });
      void qc.invalidateQueries({ queryKey: ['auth', 'linked-accounts'] });
      void qc.invalidateQueries({ queryKey: ['auth', 'sessions'] });
    },
  });
}

export function useRegisterMutation() {
  const qc = useQueryClient();
  const setAuthUser = useSetAtom(authUserAtom);
  const setAuthProfile = useSetAtom(authProfileAtom);
  const setAuthShops = useSetAtom(authShopsAtom);
  const setAccessToken = useSetAtom(accessTokenAtom);

  return useMutation({
    mutationFn: (payload: RegisterPayload) => authService.register(payload),
    onSuccess: (data) => {
      setAuthUser(data.user);
      setAuthProfile(data.profile);
      setAuthShops(data.shops ?? []);
      setAccessToken(data.accessToken);
      qc.setQueryData(queryKeys.auth.me, {
        user: data.user,
        profile: data.profile,
        shops: data.shops ?? [],
      });
      void qc.invalidateQueries({ queryKey: ['auth', 'linked-accounts'] });
    },
  });
}

export function useLinkedAccountsQuery() {
  return useQuery({
    queryKey: ['auth', 'linked-accounts'] as const,
    queryFn: authService.listLinkedAccounts,
    enabled: Boolean(getAccessToken() || hasSessionHint()),
  });
}

export function useSwitchAccountMutation() {
  const qc = useQueryClient();
  const setAuthUser = useSetAtom(authUserAtom);
  const setAuthProfile = useSetAtom(authProfileAtom);
  const setAuthShops = useSetAtom(authShopsAtom);
  const setAccessToken = useSetAtom(accessTokenAtom);

  return useMutation({
    mutationFn: (targetUserId: string) => authService.switchAccount(targetUserId),
    onSuccess: (data) => {
      setAuthUser(data.user);
      setAuthProfile(data.profile);
      setAuthShops(data.shops ?? []);
      setAccessToken(data.accessToken);
      qc.setQueryData(queryKeys.auth.me, {
        user: data.user,
        profile: data.profile,
        shops: data.shops ?? [],
      });
      void qc.invalidateQueries({ queryKey: ['auth', 'linked-accounts'] });
      void qc.invalidateQueries({ queryKey: ['auth', 'sessions'] });
    },
  });
}

export function useLogoutMutation() {
  const qc = useQueryClient();
  const setAuthUser = useSetAtom(authUserAtom);
  const setAuthProfile = useSetAtom(authProfileAtom);
  const setAuthShops = useSetAtom(authShopsAtom);
  const setAccessToken = useSetAtom(accessTokenAtom);

  return useMutation({
    mutationFn: authService.logout,
    onSuccess: () => {
      setAuthUser(null);
      setAuthProfile(null);
      setAuthShops([]);
      setAccessToken(null);
      qc.removeQueries({ queryKey: queryKeys.auth.me });
      qc.clear();
    },
  });
}

export function useSessionsQuery() {
  return useQuery({
    queryKey: ['auth', 'sessions'] as const,
    queryFn: authService.listSessions,
    enabled: Boolean(getAccessToken() || hasSessionHint()),
  });
}

export function useRevokeSessionMutation() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (sessionId: string) => authService.revokeSession(sessionId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['auth', 'sessions'] });
      void qc.invalidateQueries({ queryKey: ['auth', 'linked-accounts'] });
    },
  });
}

export function useLogoutAllMutation() {
  const qc = useQueryClient();
  const setAuthUser = useSetAtom(authUserAtom);
  const setAuthProfile = useSetAtom(authProfileAtom);
  const setAuthShops = useSetAtom(authShopsAtom);
  const setAccessToken = useSetAtom(accessTokenAtom);

  return useMutation<void, Error, boolean | undefined>({
    mutationFn: (keepCurrent = false) => authService.logoutAll(keepCurrent),
    onSuccess: (_data, keepCurrent) => {
      if (keepCurrent) {
        void qc.invalidateQueries({ queryKey: ['auth', 'sessions'] });
        void qc.invalidateQueries({ queryKey: ['auth', 'linked-accounts'] });
      } else {
        setAuthUser(null);
        setAuthProfile(null);
        setAuthShops([]);
        setAccessToken(null);
        qc.removeQueries({ queryKey: queryKeys.auth.me });
        qc.clear();
      }
    },
  });
}
