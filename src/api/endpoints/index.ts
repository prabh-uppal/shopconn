import type { EndpointConfig } from '../types/api';
import { AUTH_ENDPOINTS } from './auth.endpoints';
import { ORDER_ENDPOINTS } from './orders.endpoints';
import { POST_ENDPOINTS } from './posts.endpoints';
import { PRODUCT_ENDPOINTS } from './products.endpoints';
import { SHOP_ENDPOINTS } from './shops.endpoints';
import { USER_ENDPOINTS } from './users.endpoints';

export {
  AUTH_ENDPOINTS,
  USER_ENDPOINTS,
  SHOP_ENDPOINTS,
  POST_ENDPOINTS,
  PRODUCT_ENDPOINTS,
  ORDER_ENDPOINTS,
};

export const API_ENDPOINTS = {
  health: { method: 'GET', url: '/health' } satisfies EndpointConfig,
  auth: AUTH_ENDPOINTS,
  users: USER_ENDPOINTS,
  shops: SHOP_ENDPOINTS,
  posts: POST_ENDPOINTS,
  products: PRODUCT_ENDPOINTS,
  orders: ORDER_ENDPOINTS,
} as const;
