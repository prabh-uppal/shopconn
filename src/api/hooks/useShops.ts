import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../config';
import { shopService } from '../services';
import type { CreateShopPayload, UpdateShopPayload } from '../types';

export function useShops() {
  return useQuery({
    queryKey: queryKeys.shops.all,
    queryFn: shopService.list,
  });
}

export function useMyShops() {
  return useQuery({
    queryKey: queryKeys.shops.mine,
    queryFn: shopService.listMine,
  });
}

export function useShop(id: string) {
  return useQuery({
    queryKey: queryKeys.shops.detail(id),
    queryFn: () => shopService.getById(id),
    enabled: Boolean(id),
  });
}

export function useCreateShopMutation() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateShopPayload) => shopService.create(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.shops.all });
      void qc.invalidateQueries({ queryKey: queryKeys.shops.mine });
    },
  });
}

export function useUpdateShopMutation(id: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateShopPayload) => shopService.update(id, payload),
    onSuccess: (updated) => {
      qc.setQueryData(queryKeys.shops.detail(id), updated);
      void qc.invalidateQueries({ queryKey: queryKeys.shops.mine });
    },
  });
}
