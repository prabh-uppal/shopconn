import React, { createContext, useContext, useState, useEffect } from 'react';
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
  sellerId: string;
  sellerName?: string;
}

interface CartContextType {
  cartItems: CartItem[];
  addToCart: (item: Omit<CartItem, 'quantity'>, qty?: number) => void;
  removeFromCart: (productId: string, size?: string, color?: string, weight?: string, customization?: string) => void;
  updateQuantity: (productId: string, qty: number, size?: string, color?: string, weight?: string, customization?: string) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotal: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);

  useEffect(() => {
    if (!user || user.isLocalGuest) { setCartItems([]); return; }
    try {
      const stored = localStorage.getItem(`shopconn_cart_${user.uid}`);
      setCartItems(stored ? JSON.parse(stored) : []);
    } catch { setCartItems([]); }
  }, [user]);

  const saveCart = (items: CartItem[]) => {
    setCartItems(items);
    if (user && !user.isLocalGuest) {
      localStorage.setItem(`shopconn_cart_${user.uid}`, JSON.stringify(items));
    }
  };

  const addToCart = (newItem: Omit<CartItem, 'quantity'>, qty = 1) => {
    const idx = cartItems.findIndex(i =>
      i.productId === newItem.productId &&
      i.size === newItem.size &&
      i.color === newItem.color &&
      i.weight === newItem.weight &&
      i.customization === newItem.customization
    );
    if (idx > -1) {
      const updated = [...cartItems];
      updated[idx].quantity += qty;
      saveCart(updated);
    } else {
      saveCart([...cartItems, { ...newItem, quantity: qty }]);
    }
    setIsCartOpen(true);
  };

  const removeFromCart = (productId: string, size?: string, color?: string, weight?: string, customization?: string) => {
    saveCart(cartItems.filter(i => !(i.productId === productId && i.size === size && i.color === color && i.weight === weight && i.customization === customization)));
  };

  const updateQuantity = (productId: string, qty: number, size?: string, color?: string, weight?: string, customization?: string) => {
    if (qty <= 0) { removeFromCart(productId, size, color, weight, customization); return; }
    saveCart(cartItems.map(i =>
      i.productId === productId && i.size === size && i.color === color && i.weight === weight && i.customization === customization
        ? { ...i, quantity: qty } : i
    ));
  };

  const clearCart = () => saveCart([]);

  return (
    <CartContext.Provider value={{
      cartItems,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      cartCount: cartItems.reduce((a, i) => a + i.quantity, 0),
      cartSubtotal: cartItems.reduce((a, i) => a + i.price * i.quantity, 0),
      isCartOpen,
      setIsCartOpen,
    }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
};
