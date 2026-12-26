import axios, { type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios';
import { frontendEnv } from '../../config/env';
import type { ApiErrorPayload, ApiResponse, EndpointConfig } from '../types/api';
import type { RefreshResponse } from '../types/auth';
import { ApiClientError } from '../utils/apiError';
import { getDeviceInfo } from '../utils/device';
import {
  clearAuthTokens,
  getAccessToken,
  hasSessionHint,
  setAuthTokens,
} from '../utils/tokenStorage';

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

export const apiClient = axios.create({
  baseURL: frontendEnv.apiBaseUrl,
  timeout: 15_000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessTokenSilently(): Promise<string | null> {
  if (!hasSessionHint()) return null;

  if (!refreshPromise) {
    refreshPromise = axios
      .post<ApiResponse<RefreshResponse>>(
        `${frontendEnv.apiBaseUrl}/auth/refresh`,
        { ...getDeviceInfo() },
        {
          withCredentials: true,
          headers: { 'Content-Type': 'application/json' },
          timeout: 10_000,
        },
      )
      .then(({ data }) => {
        setAuthTokens(data.data.accessToken);
        return data.data.accessToken;
      })
      .catch(() => {
        clearAuthTokens();
        return null;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

apiClient.interceptors.request.use(
  (config) => {
    const token = getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (axios.isAxiosError<ApiErrorPayload>(error)) {
      const originalRequest = error.config as RetryableRequestConfig | undefined;
      const status = error.response?.status ?? 0;
      const requestUrl = originalRequest?.url ?? '';
      const isAuthEndpoint =
        requestUrl.includes('/auth/login') ||
        requestUrl.includes('/auth/register') ||
        requestUrl.includes('/auth/refresh');

      if (status === 401 && originalRequest && !originalRequest._retry && !isAuthEndpoint) {
        originalRequest._retry = true;
        const newAccessToken = await refreshAccessTokenSilently();
        if (newAccessToken) {
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          return apiClient.request(originalRequest);
        }
      }

      const payload = error.response?.data;
      return Promise.reject(
        new ApiClientError(
          payload?.message || error.message || 'Network request failed',
          status,
          payload?.errors,
          payload?.code,
        ),
      );
    }

    return Promise.reject(error);
  },
);

export interface ApiRequestOptions<TBody = unknown, TParams = object> {
  data?: TBody;
  params?: TParams;
  config?: Omit<AxiosRequestConfig, 'method' | 'url' | 'data' | 'params'>;
}

/**
 * Executes an HTTP request using the method and URL defined on the endpoint.
 */
export async function apiRequest<TResponse, TBody = unknown, TParams = object>(
  endpoint: EndpointConfig,
  options?: ApiRequestOptions<TBody, TParams>,
): Promise<TResponse> {
  const response = await apiClient.request<TResponse>({
    method: endpoint.method,
    url: endpoint.url,
    data: options?.data,
    params: options?.params,
    ...options?.config,
  });
  return response.data;
}
