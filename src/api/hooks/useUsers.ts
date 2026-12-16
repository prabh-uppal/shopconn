import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSetAtom } from 'jotai';
import {
  accessTokenAtom,
  authProfileAtom,
  authShopsAtom,
  authUserAtom,
} from '../../store';
import { queryKeys } from '../config';
import { userService } from '../services';
import type { OnboardingPayload, UpdateProfilePayload } from '../types';

export function useCheckUsernameQuery(username: string, enabled = true) {
  const normalized = username.trim().toLowerCase();
  return useQuery({
    queryKey: ['users', 'username-available', normalized] as const,
    queryFn: () => userService.checkUsernameAvailable(normalized),
    enabled: enabled && normalized.length >= 3,
    staleTime: 10_000,
  });
}

export function useOnboardingMutation() {
  const qc = useQueryClient();
  const setAuthUser = useSetAtom(authUserAtom);
  const setAuthProfile = useSetAtom(authProfileAtom);
  const setAuthShops = useSetAtom(authShopsAtom);
  const setAccessToken = useSetAtom(accessTokenAtom);

  return useMutation({
    mutationFn: (payload: OnboardingPayload) => userService.completeOnboarding(payload),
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
      void qc.invalidateQueries({ queryKey: queryKeys.shops.all });
      void qc.invalidateQueries({ queryKey: queryKeys.shops.mine });
    },
  });
}

export function useUpdateProfileMutation() {
  const qc = useQueryClient();
  const setAuthProfile = useSetAtom(authProfileAtom);

  return useMutation({
    mutationFn: (payload: UpdateProfilePayload) => userService.updateMyProfile(payload),
    onSuccess: (updatedProfile) => {
      setAuthProfile(updatedProfile);
      void qc.invalidateQueries({ queryKey: queryKeys.auth.me });
    },
  });
}
