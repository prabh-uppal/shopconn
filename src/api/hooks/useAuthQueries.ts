import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../config';
import { authService } from '../services';
import type { LoginPayload, RegisterPayload } from '../types';
import { getAccessToken } from '../utils';

export function useCurrentUser() {
  return useQuery({
    queryKey: queryKeys.auth.me,
    queryFn: authService.getMe,
    enabled: Boolean(getAccessToken()),
  });
}

export function useLoginMutation() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (payload: LoginPayload) => authService.login(payload),
    onSuccess: (data) => {
      qc.setQueryData(queryKeys.auth.me, data.user);
    },
  });
}

export function useRegisterMutation() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (payload: RegisterPayload) => authService.register(payload),
    onSuccess: (data) => {
      qc.setQueryData(queryKeys.auth.me, data.user);
    },
  });
}

export function useLogoutMutation() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: authService.logout,
    onSuccess: () => {
      qc.removeQueries({ queryKey: queryKeys.auth.me });
      qc.clear();
    },
  });
}
