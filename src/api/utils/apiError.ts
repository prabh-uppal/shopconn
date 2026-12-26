import axios from 'axios';
import type { ApiErrorPayload } from '../types/api';

export class ApiClientError extends Error {
  public readonly statusCode: number;
  public readonly code?: string;
  public readonly errors?: Record<string, string[]>;

  constructor(
    message: string,
    statusCode = 500,
    errors?: Record<string, string[]>,
    code?: string,
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.statusCode = statusCode;
    this.code = code;
    this.errors = errors;
  }
}

export function getApiErrorStatus(error: unknown): number | undefined {
  if (error instanceof ApiClientError) {
    return error.statusCode;
  }

  if (axios.isAxiosError<ApiErrorPayload>(error)) {
    return error.response?.status;
  }

  return undefined;
}

export function getApiErrorMessage(error: unknown, fallback = 'Something went wrong'): string {
  if (error instanceof ApiClientError) {
    return error.message;
  }

  if (axios.isAxiosError<ApiErrorPayload>(error)) {
    return error.response?.data?.message || error.message || fallback;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return fallback;
}
