import type { EndpointConfig } from '../types/api';

export const SHOP_ENDPOINTS = {
  list: { method: 'GET', url: '/shops' } satisfies EndpointConfig,
  mine: { method: 'GET', url: '/shops/mine' } satisfies EndpointConfig,
  getById: (id: string): EndpointConfig => ({ method: 'GET', url: `/shops/${id}` }),
  create: { method: 'POST', url: '/shops' } satisfies EndpointConfig,
  update: (id: string): EndpointConfig => ({ method: 'PATCH', url: `/shops/${id}` }),
  delete: (id: string): EndpointConfig => ({ method: 'DELETE', url: `/shops/${id}` }),
  follow: (id: string): EndpointConfig => ({ method: 'POST', url: `/shops/${id}/follow` }),
  reviews: (id: string): EndpointConfig => ({ method: 'GET', url: `/shops/${id}/reviews` }),
} as const;
