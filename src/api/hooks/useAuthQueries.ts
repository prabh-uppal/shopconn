import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSetAtom } from 'jotai';
import { accessTokenAtom, authUserAtom } from '../../store';
import { queryKeys } from '../config';
import { authService } from '../services';
import type { LoginPayload, RegisterPayload } from '../types';
import { getAccessToken } from '../utils';

export function useCurrentUser() {
  const setAuthUser = useSetAtom(authUserAtom);

  return useQuery({
    queryKey: queryKeys.auth.me,
    queryFn: async () => {
      const user = await authService.getMe();
      setAuthUser(user);
      return user;
    },
    enabled: Boolean(getAccessToken()),
  });
}

export function useLoginMutation() {
  const qc = useQueryClient();
  const setAuthUser = useSetAtom(authUserAtom);
  const setAccessToken = useSetAtom(accessTokenAtom);

  return useMutation({
    mutationFn: (payload: LoginPayload) => authService.login(payload),
    onSuccess: (data) => {
      setAuthUser(data.user);
      setAccessToken(data.accessToken);
      qc.setQueryData(queryKeys.auth.me, data.user);
    },
  });
}

export function useRegisterMutation() {
  const qc = useQueryClient();
  const setAuthUser = useSetAtom(authUserAtom);
  const setAccessToken = useSetAtom(accessTokenAtom);

  return useMutation({
    mutationFn: (payload: RegisterPayload) => authService.register(payload),
    onSuccess: (data) => {
      setAuthUser(data.user);
      setAccessToken(data.accessToken);
      qc.setQueryData(queryKeys.auth.me, data.user);
    },
  });
}

export function useLogoutMutation() {
  const qc = useQueryClient();
  const setAuthUser = useSetAtom(authUserAtom);
  const setAccessToken = useSetAtom(accessTokenAtom);

  return useMutation({
    mutationFn: authService.logout,
    onSuccess: () => {
      setAuthUser(null);
      setAccessToken(null);
      qc.removeQueries({ queryKey: queryKeys.auth.me });
      qc.clear();
    },
  });
}
