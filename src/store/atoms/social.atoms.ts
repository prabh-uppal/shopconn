import { atomWithStorage } from 'jotai/utils';

export interface PostCommentItem {
  id: string;
  postId: string;
  userId: string;
  authorName: string;
  authorUsername?: string;
  authorAvatar?: string;
  content: string;
  createdAt: string;
}

// Tracks liked post IDs per userId: { [userId]: string[] }
export const postLikesMapAtom = atomWithStorage<Record<string, string[]>>('shopconn_post_likes', {});

// Tracks comments per postId: { [postId]: PostCommentItem[] }
export const postCommentsMapAtom = atomWithStorage<Record<string, PostCommentItem[]>>(
  'shopconn_post_comments',
  {},
);
