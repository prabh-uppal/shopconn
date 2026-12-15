export const queryKeys = {
  auth: {
    me: ['auth', 'me'] as const,
  },
  shops: {
    all: ['shops'] as const,
    mine: ['shops', 'mine'] as const,
    detail: (id: string) => ['shops', 'detail', id] as const,
  },
  posts: {
    all: ['posts'] as const,
    feed: (params?: Record<string, unknown>) => ['posts', 'feed', params ?? {}] as const,
    detail: (id: string) => ['posts', 'detail', id] as const,
    comments: (id: string) => ['posts', 'comments', id] as const,
  },
  products: {
    all: ['products'] as const,
    list: (params?: Record<string, unknown>) => ['products', 'list', params ?? {}] as const,
    detail: (id: string) => ['products', 'detail', id] as const,
    byShop: (shopId: string) => ['products', 'shop', shopId] as const,
  },
  orders: {
    all: ['orders'] as const,
    mine: ['orders', 'mine'] as const,
    detail: (id: string) => ['orders', 'detail', id] as const,
  },
} as const;
