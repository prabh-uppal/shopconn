export type PostType = 'post' | 'reel';
export type PostAspectRatio = 'square' | 'portrait';

export interface Post {
  id: string;
  shopId: string;
  authorId: string;
  productId?: string | null;
  type: PostType;
  aspectRatio: PostAspectRatio;
  caption: string;
  mediaUrls: string[];
  videoUrl?: string | null;
  likesCount: number;
  commentsCount: number;
  createdAt: string;
}

export interface PostComment {
  id: string;
  postId: string;
  userId: string;
  content: string;
  createdAt: string;
}

export interface CreatePostPayload {
  shopId: string;
  productId?: string;
  type?: PostType;
  aspectRatio?: PostAspectRatio;
  caption: string;
  mediaUrls: string[];
  videoUrl?: string;
}
