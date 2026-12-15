export interface ProductRecord {
  id: string;
  shopId: string;
  sellerId: string;
  title: string;
  description: string;
  price: string | number;
  imageUrls: string[];
  category: string;
  inventoryCount: number;
  isActive: boolean;
  createdAt: string;
}

export interface CreateProductPayload {
  shopId: string;
  title: string;
  description: string;
  price: number;
  imageUrls: string[];
  category: string;
  inventoryCount: number;
}

export type UpdateProductPayload = Partial<Omit<CreateProductPayload, 'shopId'>> & {
  isActive?: boolean;
};
