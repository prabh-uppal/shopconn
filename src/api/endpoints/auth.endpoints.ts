import type { EndpointConfig } from '../types/api';

export const AUTH_ENDPOINTS = {
  login: { method: 'POST', url: '/auth/login' },
  register: { method: 'POST', url: '/auth/register' },
  me: { method: 'GET', url: '/auth/me' },
  logout: { method: 'POST', url: '/auth/logout' },
  refresh: { method: 'POST', url: '/auth/refresh' },
} satisfies Record<string, EndpointConfig>;
