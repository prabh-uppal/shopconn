import { apiRequest } from '../config';
import { PRODUCT_ENDPOINTS } from '../endpoints';
import type {
  ApiResponse,
  CreateProductPayload,
  ProductRecord,
  UpdateProductPayload,
} from '../types';

export interface ProductQueryParams {
  category?: string;
  search?: string;
  shopId?: string;
}

export const productService = {
  async list(params: ProductQueryParams = {}): Promise<ProductRecord[]> {
    const res = await apiRequest<ApiResponse<ProductRecord[]>, never, ProductQueryParams>(
      PRODUCT_ENDPOINTS.list,
      { params },
    );
    return res.data;
  },

  async getById(id: string): Promise<ProductRecord> {
    const res = await apiRequest<ApiResponse<ProductRecord>>(PRODUCT_ENDPOINTS.getById(id));
    return res.data;
  },

  async create(payload: CreateProductPayload): Promise<ProductRecord> {
    const res = await apiRequest<ApiResponse<ProductRecord>, CreateProductPayload>(
      PRODUCT_ENDPOINTS.create,
      { data: payload },
    );
    return res.data;
  },

  async update(id: string, payload: UpdateProductPayload): Promise<ProductRecord> {
    const res = await apiRequest<ApiResponse<ProductRecord>, UpdateProductPayload>(
      PRODUCT_ENDPOINTS.update(id),
      { data: payload },
    );
    return res.data;
  },

  async remove(id: string): Promise<void> {
    await apiRequest<ApiResponse<null>>(PRODUCT_ENDPOINTS.delete(id));
  },
};
