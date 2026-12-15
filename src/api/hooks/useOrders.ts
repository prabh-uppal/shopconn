import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../config';
import { orderService } from '../services';
import type { CreateOrderPayload } from '../types';

export function useMyOrders() {
  return useQuery({
    queryKey: queryKeys.orders.mine,
    queryFn: orderService.listMine,
  });
}

export function useOrder(id: string) {
  return useQuery({
    queryKey: queryKeys.orders.detail(id),
    queryFn: () => orderService.getById(id),
    enabled: Boolean(id),
  });
}

export function useCreateOrderMutation() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateOrderPayload) => orderService.create(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.orders.mine });
    },
  });
}
