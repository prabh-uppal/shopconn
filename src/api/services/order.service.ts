import { apiRequest } from '../config';
import { ORDER_ENDPOINTS } from '../endpoints';
import type { ApiResponse, CreateOrderPayload, OrderRecord } from '../types';

export const orderService = {
  async listMine(): Promise<OrderRecord[]> {
    const res = await apiRequest<ApiResponse<OrderRecord[]>>(ORDER_ENDPOINTS.mine);
    return res.data;
  },

  async getById(id: string): Promise<OrderRecord> {
    const res = await apiRequest<ApiResponse<OrderRecord>>(ORDER_ENDPOINTS.getById(id));
    return res.data;
  },

  async create(payload: CreateOrderPayload): Promise<OrderRecord> {
    const res = await apiRequest<ApiResponse<OrderRecord>, CreateOrderPayload>(
      ORDER_ENDPOINTS.create,
      { data: payload },
    );
    return res.data;
  },
};
