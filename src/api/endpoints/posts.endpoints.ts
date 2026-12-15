import type { EndpointConfig } from '../types/api';

export const POST_ENDPOINTS = {
  list: { method: 'GET', url: '/posts' } satisfies EndpointConfig,
  feed: { method: 'GET', url: '/posts/feed' } satisfies EndpointConfig,
  getById: (id: string): EndpointConfig => ({ method: 'GET', url: `/posts/${id}` }),
  create: { method: 'POST', url: '/posts' } satisfies EndpointConfig,
  update: (id: string): EndpointConfig => ({ method: 'PATCH', url: `/posts/${id}` }),
  delete: (id: string): EndpointConfig => ({ method: 'DELETE', url: `/posts/${id}` }),
  like: (id: string): EndpointConfig => ({ method: 'POST', url: `/posts/${id}/like` }),
  comments: (id: string): EndpointConfig => ({ method: 'GET', url: `/posts/${id}/comments` }),
} as const;
