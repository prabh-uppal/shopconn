export interface Shop {
  id: string;
  ownerId: string;
  name: string;
  slug: string;
  description?: string | null;
  category: string;
  logoUrl?: string | null;
  bannerUrl?: string | null;
  vacationMode: boolean;
  isActive: boolean;
  createdAt: string;
}

export interface CreateShopPayload {
  name: string;
  slug?: string;
  description?: string;
  category: string;
  logoUrl?: string;
  bannerUrl?: string;
}

export type UpdateShopPayload = Partial<CreateShopPayload> & {
  vacationMode?: boolean;
};
