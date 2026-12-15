import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../config';
import { postService, type FeedParams } from '../services';
import type { CreatePostPayload } from '../types';

export function useFeedPosts(params: FeedParams = {}) {
  return useQuery({
    queryKey: queryKeys.posts.feed(params as Record<string, unknown>),
    queryFn: () => postService.getFeed(params),
  });
}

export function usePost(id: string) {
  return useQuery({
    queryKey: queryKeys.posts.detail(id),
    queryFn: () => postService.getById(id),
    enabled: Boolean(id),
  });
}

export function useCreatePostMutation() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreatePostPayload) => postService.create(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.posts.all });
    },
  });
}

export function useTogglePostLikeMutation() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (postId: string) => postService.toggleLike(postId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.posts.all });
    },
  });
}
