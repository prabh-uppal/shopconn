import React, { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';

export interface CartItem {
  productId: string;
  title: string;
  price: number;
  imageUrl: string;
  quantity: number;
  size?: string;
  color?: string;
  weight?: string;
  customization?: string;
  shopId?: string;
  sellerId: string;
  sellerName?: string;
}

interface CartContextType {
  cartItems: CartItem[];
  addToCart: (item: Omit<CartItem, 'quantity'>, qty?: number) => void;
  removeFromCart: (
    productId: string,
    size?: string,
    color?: string,
    weight?: string,
    customization?: string,
  ) => void;
  updateQuantity: (
    productId: string,
    qty: number,
    size?: string,
    color?: string,
    weight?: string,
    customization?: string,
  ) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotal: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
}

const GUEST_CART_KEY = 'shopconn_cart_guest';

function loadStoredCart(key: string): CartItem[] {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as CartItem[]) : [];
  } catch {
    return [];
  }
}

function isSameVariant(a: CartItem, b: Omit<CartItem, 'quantity'>): boolean {
  return (
    a.productId === b.productId &&
    a.size === b.size &&
    a.color === b.color &&
    a.weight === b.weight &&
    a.customization === b.customization
  );
}

function mergeCartLists(base: CartItem[], incoming: CartItem[]): CartItem[] {
  const merged = [...base];
  for (const item of incoming) {
    const idx = merged.findIndex((existing) => isSameVariant(existing, item));
    if (idx > -1) {
      merged[idx] = { ...merged[idx], quantity: merged[idx].quantity + item.quantity };
    } else {
      merged.push(item);
    }
  }
  return merged;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const [cartItems, setCartItems] = useState<CartItem[]>(() => loadStoredCart(GUEST_CART_KEY));
  const [isCartOpen, setIsCartOpen] = useState(false);

  const activeStorageKey =
    isAuthenticated && user ? `shopconn_cart_${user.uid}` : GUEST_CART_KEY;

  useEffect(() => {
    if (isAuthenticated && user) {
      const userCart = loadStoredCart(`shopconn_cart_${user.uid}`);
      const guestCart = loadStoredCart(GUEST_CART_KEY);

      if (guestCart.length > 0) {
        const merged = mergeCartLists(userCart, guestCart);
        localStorage.setItem(`shopconn_cart_${user.uid}`, JSON.stringify(merged));
        localStorage.removeItem(GUEST_CART_KEY);
        setCartItems(merged);
      } else {
        setCartItems(userCart);
      }
      return;
    }

    setCartItems(loadStoredCart(GUEST_CART_KEY));
  }, [isAuthenticated, user]);

  const saveCart = (items: CartItem[]) => {
    setCartItems(items);
    try {
      localStorage.setItem(activeStorageKey, JSON.stringify(items));
    } catch {
      // Ignore storage errors
    }
  };

  const addToCart = (newItem: Omit<CartItem, 'quantity'>, qty = 1) => {
    const idx = cartItems.findIndex((i) => isSameVariant(i, newItem));
    if (idx > -1) {
      const updated = [...cartItems];
      updated[idx] = { ...updated[idx], quantity: updated[idx].quantity + qty };
      saveCart(updated);
    } else {
      saveCart([...cartItems, { ...newItem, quantity: qty }]);
    }
    setIsCartOpen(true);
  };

  const removeFromCart = (
    productId: string,
    size?: string,
    color?: string,
    weight?: string,
    customization?: string,
  ) => {
    saveCart(
      cartItems.filter(
        (i) =>
          !(
            i.productId === productId &&
            i.size === size &&
            i.color === color &&
            i.weight === weight &&
            i.customization === customization
          ),
      ),
    );
  };

  const updateQuantity = (
    productId: string,
    qty: number,
    size?: string,
    color?: string,
    weight?: string,
    customization?: string,
  ) => {
    if (qty <= 0) {
      removeFromCart(productId, size, color, weight, customization);
      return;
    }
    saveCart(
      cartItems.map((i) =>
        i.productId === productId &&
        i.size === size &&
        i.color === color &&
        i.weight === weight &&
        i.customization === customization
          ? { ...i, quantity: qty }
          : i,
      ),
    );
  };

  const clearCart = () => saveCart([]);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        cartCount: cartItems.reduce((a, i) => a + i.quantity, 0),
        cartSubtotal: cartItems.reduce((a, i) => a + i.price * i.quantity, 0),
        isCartOpen,
        setIsCartOpen,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
};
