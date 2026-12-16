import type { EndpointConfig } from '../types/api';

export const AUTH_ENDPOINTS = {
  login: { method: 'POST', url: '/auth/login' },
  register: { method: 'POST', url: '/auth/register' },
  me: { method: 'GET', url: '/auth/me' },
  linkedAccounts: { method: 'GET', url: '/auth/linked-accounts' },
  switchAccount: { method: 'POST', url: '/auth/switch-account' },
  sessions: { method: 'GET', url: '/auth/sessions' },
  revokeSession: (sessionId: string): EndpointConfig => ({
    method: 'DELETE',
    url: `/auth/sessions/${sessionId}`,
  }),
  logout: { method: 'POST', url: '/auth/logout' },
  logoutAll: { method: 'POST', url: '/auth/logout-all' },
  refresh: { method: 'POST', url: '/auth/refresh' },
  verifyEmail: { method: 'POST', url: '/auth/verify-email' },
  resendVerification: { method: 'POST', url: '/auth/resend-verification' },
} as const;
