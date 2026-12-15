import { apiRequest } from '../config';
import { SHOP_ENDPOINTS } from '../endpoints';
import type { ApiResponse, CreateShopPayload, Shop, UpdateShopPayload } from '../types';

export const shopService = {
  async list(): Promise<Shop[]> {
    const res = await apiRequest<ApiResponse<Shop[]>>(SHOP_ENDPOINTS.list);
    return res.data;
  },

  async listMine(): Promise<Shop[]> {
    const res = await apiRequest<ApiResponse<Shop[]>>(SHOP_ENDPOINTS.mine);
    return res.data;
  },

  async getById(id: string): Promise<Shop> {
    const res = await apiRequest<ApiResponse<Shop>>(SHOP_ENDPOINTS.getById(id));
    return res.data;
  },

  async create(payload: CreateShopPayload): Promise<Shop> {
    const res = await apiRequest<ApiResponse<Shop>, CreateShopPayload>(SHOP_ENDPOINTS.create, {
      data: payload,
    });
    return res.data;
  },

  async update(id: string, payload: UpdateShopPayload): Promise<Shop> {
    const res = await apiRequest<ApiResponse<Shop>, UpdateShopPayload>(SHOP_ENDPOINTS.update(id), {
      data: payload,
    });
    return res.data;
  },

  async remove(id: string): Promise<void> {
    await apiRequest<ApiResponse<null>>(SHOP_ENDPOINTS.delete(id));
  },
};
