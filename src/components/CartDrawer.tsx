import React from 'react';
import { useCart } from '../lib/CartContext';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { formatCurrency } from '../lib/utils';

export const CartDrawer: React.FC = () => {
  const { 
    cartItems, 
    isCartOpen, 
    setIsCartOpen, 
    updateQuantity, 
    removeFromCart, 
    cartSubtotal, 
    cartCount 
  } = useCart();
  const navigate = useNavigate();

  const handleCheckout = () => {
    setIsCartOpen(false);
    navigate('/checkout');
  };

  return (
    <AnimatePresence>
      {isCartOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.5 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsCartOpen(false)}
            className="fixed inset-0 bg-black z-50 transition-opacity"
          />

          {/* Drawer Body */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'tween', duration: 0.3 }}
            className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-zinc-950 border-l border-zinc-900 z-50 flex flex-col shadow-2xl h-full"
          >
            {/* Header */}
            <div className="p-5 border-b border-zinc-900 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 ml-0 bg-purple-900/10 text-purple-400 rounded-xl border border-purple-900/20">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white tracking-tight">Shopping Cart</h3>
                  <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold">
                    {cartCount === 1 ? '1 item selected' : `${cartCount} items selected`}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsCartOpen(false)}
                className="p-2 text-zinc-400 hover:text-white hover:bg-zinc-900 rounded-xl transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Cart Items List */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {cartItems.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6">
                  <div className="w-16 h-16 rounded-full bg-zinc-900 flex items-center justify-center mb-4 border border-zinc-800">
                    <ShoppingBag className="w-7 h-7 text-zinc-650" />
                  </div>
                  <h4 className="text-sm font-bold text-white mb-2">Your cart is empty</h4>
                  <p className="text-xs text-zinc-500 max-w-[200px] leading-relaxed mx-auto">
                    Go find beautiful handmade goods and add them to your cart list!
                  </p>
                </div>
              ) : (
                cartItems.map((item, index) => (
                  <div
                    key={`${item.productId}-${item.size}-${item.color}-${item.weight}-${index}`}
                    className="flex gap-4 p-3 bg-zinc-900/20 border border-zinc-900 rounded-2xl hover:border-zinc-800 transition-colors"
                  >
                    {/* Item Image */}
                    <div className="w-16 h-16 bg-zinc-900 rounded-xl overflow-hidden border border-zinc-850 flex-shrink-0">
                      {item.imageUrl ? (
                        <img src={item.imageUrl} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <ShoppingBag className="w-5 h-5 text-zinc-700" />
                        </div>
                      )}
                    </div>

                    {/* Item Text & Incrementors */}
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <h4 className="text-xs font-bold text-white truncate">{item.title}</h4>
                        
                        {/* Customization Info */}
                        {item.customization && (
                          <div className="mt-1 bg-zinc-950 p-2 rounded-xl border border-zinc-900">
                            <span className="block text-[8px] font-black uppercase tracking-wider text-purple-400">Customized:</span>
                            <span className="block text-[10px] text-zinc-300 font-medium break-words max-h-12 overflow-y-auto">
                              {item.customization}
                            </span>
                          </div>
                        )}

                        {/* Back-compat Variations Info */}
                        {(item.size || item.color || item.weight) && !item.customization && (
                          <div className="flex flex-wrap gap-1.5 mt-1.5">
                            {item.size && (
                              <span className="text-[9px] font-bold uppercase tracking-wider text-purple-400 bg-purple-950/20 border border-purple-500/10 px-1.5 py-0.5 rounded-full">
                                Size: {item.size}
                              </span>
                            )}
                            {item.color && (
                              <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-950/20 border border-emerald-500/10 px-1.5 py-0.5 rounded-full">
                                Color: {item.color}
                              </span>
                            )}
                            {item.weight && (
                              <span className="text-[9px] font-bold uppercase tracking-wider text-orange-400 bg-orange-950/20 border border-orange-500/10 px-1.5 py-0.5 rounded-full">
                                {item.weight}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Quantity Selector & Price */}
                      <div className="flex items-center justify-between mt-3">
                        <div className="flex items-center gap-2 border border-zinc-900 bg-zinc-950 p-1 rounded-xl">
                          <button
                            onClick={() => updateQuantity(item.productId, item.quantity - 1, item.size, item.color, item.weight, item.customization)}
                            className="p-1 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-900 transition-all"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-xs font-black text-white px-2.5">{item.quantity}</span>
                          <button
                            onClick={() => updateQuantity(item.productId, item.quantity + 1, item.size, item.color, item.weight, item.customization)}
                            className="p-1 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-900 transition-all"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="text-sm font-black text-purple-400">{formatCurrency(item.price * item.quantity)}</span>
                          <button
                            onClick={() => removeFromCart(item.productId, item.size, item.color, item.weight, item.customization)}
                            className="p-1.5 text-zinc-600 hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-all"
                            title="Remove item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer Calculation & Checkout Button */}
            {cartItems.length > 0 && (
              <div className="p-5 border-t border-zinc-900 bg-zinc-950 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <span className="text-xs text-zinc-500 font-bold uppercase tracking-wider">Subtotal:</span>
                    <p className="text-[10px] text-zinc-600">Calculated sum excluding shipping & coupon discounts</p>
                  </div>
                  <span className="text-xl font-black text-white">{formatCurrency(cartSubtotal)}</span>
                </div>

                <button
                  onClick={handleCheckout}
                  className="w-full py-4 bg-purple-600 hover:bg-purple-700 text-white rounded-2xl flex items-center justify-center gap-2.5 text-xs font-extrabold uppercase tracking-widest shadow-lg shadow-purple-900/40 hover:scale-[1.01] active:scale-95 transition-all cursor-pointer"
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
