import type { EndpointConfig } from '../types/api';

export const USER_ENDPOINTS = {
  list: { method: 'GET', url: '/users' } satisfies EndpointConfig,
  getById: (id: string): EndpointConfig => ({ method: 'GET', url: `/users/${id}` }),
  profile: { method: 'GET', url: '/users/profile' } satisfies EndpointConfig,
  updateProfile: { method: 'PATCH', url: '/users/profile' } satisfies EndpointConfig,
  onboarding: { method: 'POST', url: '/users/onboarding' } satisfies EndpointConfig,
  usernameAvailable: { method: 'GET', url: '/users/username-available' } satisfies EndpointConfig,
  deleteAccount: { method: 'DELETE', url: '/users/profile' } satisfies EndpointConfig,
  notifications: { method: 'GET', url: '/users/notifications' } satisfies EndpointConfig,
} as const;
