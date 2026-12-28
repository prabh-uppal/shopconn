export type OrderStatus =
  'pending' | 'confirmed' | 'packed' | 'shipped' | 'delivered' | 'cancelled' | 'disputed';

export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export interface DeliveryAddress {
  fullName: string;
  street: string;
  city: string;
  zipCode: string;
  phone: string;
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  title: string;
  price: string | number;
  imageUrl: string;
  quantity: number;
  size?: string | null;
  color?: string | null;
  weight?: string | null;
  customization?: string | null;
}

export interface OrderRecord {
  id: string;
  buyerId: string;
  shopId: string;
  sellerId: string;
  subtotal: string | number;
  taxCost: string | number;
  shippingCost: string | number;
  discountCost: string | number;
  totalAmount: string | number;
  status: OrderStatus;
  paymentMethod: string;
  paymentStatus: PaymentStatus;
  deliveryAddress: DeliveryAddress;
  statusTimestamps?: Record<string, string>;
  createdAt: string;
  items?: OrderItem[];
}

export interface CreateOrderPayload {
  shopId: string;
  paymentMethod: string;
  upiId?: string;
  deliveryAddress: DeliveryAddress;
  couponCode?: string;
  items: Array<{
    productId: string;
    quantity: number;
    size?: string;
    color?: string;
    weight?: string;
    customization?: string;
  }>;
}
