import axios, { type AxiosRequestConfig } from 'axios';
import { frontendEnv } from '../../config/env';
import type { ApiErrorPayload, EndpointConfig } from '../types/api';
import { ApiClientError } from '../utils/apiError';
import { clearAccessToken, getAccessToken } from '../utils/tokenStorage';

export const apiClient = axios.create({
  baseURL: frontendEnv.apiBaseUrl,
  timeout: 15_000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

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
  (error) => {
    if (axios.isAxiosError<ApiErrorPayload>(error)) {
      const status = error.response?.status ?? 500;
      const payload = error.response?.data;

      if (status === 401) {
        clearAccessToken();
      }

      return Promise.reject(
        new ApiClientError(
          payload?.message || error.message || 'Network request failed',
          status,
          payload?.errors,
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
