import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../config';
import { productService, type ProductQueryParams } from '../services';
import type { CreateProductPayload } from '../types';

export function useProducts(params: ProductQueryParams = {}) {
  return useQuery({
    queryKey: queryKeys.products.list(params as Record<string, unknown>),
    queryFn: () => productService.list(params),
  });
}

export function useProduct(id: string) {
  return useQuery({
    queryKey: queryKeys.products.detail(id),
    queryFn: () => productService.getById(id),
    enabled: Boolean(id),
  });
}

export function useCreateProductMutation() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateProductPayload) => productService.create(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.products.all });
    },
  });
}
