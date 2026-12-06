// Local data store — persisted to localStorage, shared across the app via events
import { Product } from '../types';

export interface Order {
  id: string;
  buyerId: string;
  sellerId: string;
  sellerName?: string;
  items: {
    productId: string;
    title: string;
    price: number;
    imageUrl: string;
    quantity: number;
    size?: string | null;
    color?: string | null;
    weight?: string | null;
    customization?: string | null;
  }[];
  subtotal: number;
  taxCost: number;
  shippingCost: number;
  discountCost: number;
  totalAmount: number;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  deliveryAddress: {
    fullName: string;
    street: string;
    city: string;
    zipCode: string;
    phone: string;
  };
  statusTimestamps: Record<string, string>;
  deliveryPartner?: string;
  trackingId?: string;
  couponCode?: string | null;
  sellerNotes?: string;
  disputeNotes?: string;
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  type: string;
  message: string;
  productId?: string;
  productTitle?: string;
  senderName?: string;
  senderPhoto?: string;
  read: boolean;
  createdAt: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  role: 'buyer' | 'seller';
  bio?: string;
  username?: string;
  bannerURL?: string;
  shopName?: string;
  shopCategory?: string;
  payoutBank?: string;
  vacationMode?: boolean;
  phone?: string;
}

export interface Follow {
  id: string;
  followerId: string;
  followingId: string;
  createdAt: string;
}

export interface Review {
  id: string;
  sellerId: string;
  userId: string;
  userName: string;
  userPhoto: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface WishlistData {
  userId: string;
  productIds: string[];
}

// ---- Generic helpers ----
function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
}
function save(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
}
function uid() {
  return Math.random().toString(36).slice(2, 11) + Date.now().toString(36);
}

// ---- Products ----
export const getProducts = (): Product[] => load('shopconn_products', []);
export const saveProducts = (p: Product[]) => save('shopconn_products', p);
export const addProduct = (p: Omit<Product, 'id'> & { createdAt?: string }): Product => {
  const products = getProducts();
  const newP = { ...p, id: uid(), createdAt: p.createdAt || new Date().toISOString() } as Product;
  saveProducts([newP, ...products]);
  return newP;
};
export const deleteProduct = (id: string) => saveProducts(getProducts().filter(p => p.id !== id));

// ---- User Profiles ----
export const getProfiles = (): UserProfile[] => load('shopconn_profiles', []);
export const saveProfiles = (p: UserProfile[]) => save('shopconn_profiles', p);
export const getProfile = (uid: string): UserProfile | null =>
  getProfiles().find(p => p.uid === uid) || null;
export const upsertProfile = (profile: UserProfile) => {
  const profiles = getProfiles().filter(p => p.uid !== profile.uid);
  saveProfiles([...profiles, profile]);
};

// ---- Orders ----
export const getOrders = (): Order[] => load('shopconn_orders', []);
export const saveOrders = (o: Order[]) => save('shopconn_orders', o);
export const addOrder = (o: Omit<Order, 'id'>): Order => {
  const orders = getOrders();
  const newO = { ...o, id: 'order_' + uid() };
  saveOrders([newO, ...orders]);
  return newO;
};
export const updateOrder = (id: string, patch: Partial<Order>) => {
  saveOrders(getOrders().map(o => o.id === id ? { ...o, ...patch } : o));
};

// ---- Notifications ----
export const getNotifications = (): Notification[] => load('shopconn_notifications', []);
export const saveNotifications = (n: Notification[]) => save('shopconn_notifications', n);
export const addNotification = (n: Omit<Notification, 'id' | 'createdAt'>): Notification => {
  const notifications = getNotifications();
  const newN: Notification = { ...n, id: uid(), createdAt: new Date().toISOString() };
  saveNotifications([newN, ...notifications]);
  return newN;
};
export const markNotificationRead = (id: string) => {
  saveNotifications(getNotifications().map(n => n.id === id ? { ...n, read: true } : n));
};
export const markAllNotificationsRead = (userId: string) => {
  saveNotifications(getNotifications().map(n => n.userId === userId ? { ...n, read: true } : n));
};
export const deleteNotification = (id: string) => {
  saveNotifications(getNotifications().filter(n => n.id !== id));
};

// ---- Follows ----
export const getFollows = (): Follow[] => load('shopconn_follows', []);
export const saveFollows = (f: Follow[]) => save('shopconn_follows', f);
export const addFollow = (followerId: string, followingId: string) => {
  const id = `${followerId}_${followingId}`;
  const follows = getFollows().filter(f => f.id !== id);
  saveFollows([...follows, { id, followerId, followingId, createdAt: new Date().toISOString() }]);
};
export const removeFollow = (followerId: string, followingId: string) => {
  saveFollows(getFollows().filter(f => f.id !== `${followerId}_${followingId}`));
};

// ---- Reviews ----
export const getReviews = (): Review[] => load('shopconn_reviews', []);
export const saveReviews = (r: Review[]) => save('shopconn_reviews', r);
export const addReview = (r: Omit<Review, 'id'>): Review => {
  const reviews = getReviews();
  const newR = { ...r, id: uid() };
  saveReviews([newR, ...reviews]);
  return newR;
};

// ---- Wishlists ----
export const getWishlist = (userId: string): string[] => {
  const all: Record<string, string[]> = load('shopconn_wishlists', {});
  return all[userId] || [];
};
export const setWishlist = (userId: string, productIds: string[]) => {
  const all: Record<string, string[]> = load('shopconn_wishlists', {});
  all[userId] = productIds;
  save('shopconn_wishlists', all);
};
export const toggleWishlist = (userId: string, productId: string): boolean => {
  const ids = getWishlist(userId);
  const isSaved = ids.includes(productId);
  setWishlist(userId, isSaved ? ids.filter(id => id !== productId) : [...ids, productId]);
  return !isSaved;
};
