import { atom } from 'jotai';
import { atomWithStorage } from 'jotai/utils';
import type { CartItem } from '../../lib/CartContext';

export const cartItemsAtom = atomWithStorage<CartItem[]>('shopconn_cart_items', []);

export const isCartOpenAtom = atom<boolean>(false);

export const cartCountAtom = atom((get) =>
  get(cartItemsAtom).reduce((total, item) => total + item.quantity, 0),
);

export const cartSubtotalAtom = atom((get) =>
  get(cartItemsAtom).reduce((total, item) => total + item.price * item.quantity, 0),
);
