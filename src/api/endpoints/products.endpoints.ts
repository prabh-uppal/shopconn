import type { EndpointConfig } from '../types/api';

export const PRODUCT_ENDPOINTS = {
  list: { method: 'GET', url: '/products' } satisfies EndpointConfig,
  getById: (id: string): EndpointConfig => ({ method: 'GET', url: `/products/${id}` }),
  byShop: (shopId: string): EndpointConfig => ({
    method: 'GET',
    url: `/shops/${shopId}/products`,
  }),
  create: { method: 'POST', url: '/products' } satisfies EndpointConfig,
  update: (id: string): EndpointConfig => ({ method: 'PATCH', url: `/products/${id}` }),
  delete: (id: string): EndpointConfig => ({ method: 'DELETE', url: `/products/${id}` }),
  wishlist: (id: string): EndpointConfig => ({ method: 'POST', url: `/products/${id}/wishlist` }),
} as const;
