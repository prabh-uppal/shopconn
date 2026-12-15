export const frontendEnv = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1',
  appName: import.meta.env.VITE_APP_NAME || 'ShopConn',
  isDev: import.meta.env.DEV,
  isProd: import.meta.env.PROD,
} as const;
