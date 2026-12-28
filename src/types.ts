export interface Product {
  id: string;
  title: string;
  description: string;
  price: number;
  imageUrls: string[];
  shopId?: string;
  sellerId: string;
  category: string;
  inventoryCount: number;
  sellerName?: string;
  sellerPhoto?: string;
  aspectRatio?: 'square' | 'portrait';
  type?: 'post' | 'reel';
  videoUrl?: string;
  createdAt?: string;
}
