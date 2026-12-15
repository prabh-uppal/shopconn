import type { EndpointConfig } from '../types/api';

export const ORDER_ENDPOINTS = {
  list: { method: 'GET', url: '/orders' } satisfies EndpointConfig,
  mine: { method: 'GET', url: '/orders/mine' } satisfies EndpointConfig,
  getById: (id: string): EndpointConfig => ({ method: 'GET', url: `/orders/${id}` }),
  create: { method: 'POST', url: '/orders' } satisfies EndpointConfig,
  updateStatus: (id: string): EndpointConfig => ({ method: 'PATCH', url: `/orders/${id}/status` }),
  cancel: (id: string): EndpointConfig => ({ method: 'POST', url: `/orders/${id}/cancel` }),
} as const;
