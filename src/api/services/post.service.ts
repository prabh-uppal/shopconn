import { apiRequest } from '../config';
import { POST_ENDPOINTS } from '../endpoints';
import type { ApiResponse, CreatePostPayload, PaginatedResponse, Post } from '../types';

export interface FeedParams {
  page?: number;
  limit?: number;
  type?: 'post' | 'reel';
}

export const postService = {
  async getFeed(params: FeedParams = {}): Promise<PaginatedResponse<Post>> {
    const res = await apiRequest<ApiResponse<PaginatedResponse<Post>>, never, FeedParams>(
      POST_ENDPOINTS.feed,
      { params },
    );
    return res.data;
  },

  async getById(id: string): Promise<Post> {
    const res = await apiRequest<ApiResponse<Post>>(POST_ENDPOINTS.getById(id));
    return res.data;
  },

  async create(payload: CreatePostPayload): Promise<Post> {
    const res = await apiRequest<ApiResponse<Post>, CreatePostPayload>(POST_ENDPOINTS.create, {
      data: payload,
    });
    return res.data;
  },

  async remove(id: string): Promise<void> {
    await apiRequest<ApiResponse<null>>(POST_ENDPOINTS.delete(id));
  },

  async toggleLike(id: string): Promise<{ liked: boolean; likesCount: number }> {
    const res = await apiRequest<ApiResponse<{ liked: boolean; likesCount: number }>>(
      POST_ENDPOINTS.like(id),
    );
    return res.data;
  },
};
