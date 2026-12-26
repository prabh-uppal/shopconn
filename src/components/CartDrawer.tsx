import React, { useEffect } from 'react';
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
    cartCount,
  } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isCartOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsCartOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isCartOpen, setIsCartOpen]);

  const handleCheckout = () => {
    setIsCartOpen(false);
    navigate('/checkout');
  };

  return (
    <AnimatePresence>
      {isCartOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsCartOpen(false)}
            className="fixed inset-0 bg-backdrop backdrop-blur-[2px] z-50"
          />

          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.32, ease: [0.32, 0.72, 0, 1] }}
            role="dialog"
            aria-modal="true"
            aria-label="Shopping bag"
            className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-surface border-l border-line z-50 flex flex-col shadow-modal h-dvh pt-safe"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-line-subtle flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-accent-soft text-accent-text rounded-xl flex items-center justify-center border border-accent-border/60">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-ink tracking-tight">Shopping Bag</h3>
                  <p className="text-xs text-ink-muted font-medium tabular-nums">
                    {cartCount === 1 ? '1 item' : `${cartCount} items`}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsCartOpen(false)}
                aria-label="Close bag"
                className="p-2 text-ink-secondary hover:text-ink hover:bg-subtle rounded-full transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Cart Items List */}
            <div className="flex-1 overflow-y-auto overscroll-contain p-5 space-y-3.5">
              {cartItems.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6">
                  <div className="w-16 h-16 rounded-full bg-subtle flex items-center justify-center mb-4 border border-line-subtle">
                    <ShoppingBag className="w-7 h-7 text-ink-muted" />
                  </div>
                  <h4 className="text-base font-bold text-ink mb-1.5">Your bag is empty</h4>
                  <p className="text-xs text-ink-muted max-w-[220px] leading-relaxed mx-auto">
                    Discover independent fashion, crafts, and everyday essentials.
                  </p>
                </div>
              ) : (
                cartItems.map((item, index) => (
                  <div
                    key={`${item.productId}-${item.size}-${item.color}-${item.weight}-${index}`}
                    className="flex gap-3.5 p-3 bg-canvas border border-line-subtle rounded-2xl hover:border-line transition-colors"
                  >
                    <div className="w-20 h-20 bg-subtle rounded-xl overflow-hidden border border-line-subtle flex-shrink-0">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <ShoppingBag className="w-5 h-5 text-ink-muted" />
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <h4 className="text-sm font-semibold text-ink truncate">{item.title}</h4>

                        {item.customization && (
                          <div className="mt-1.5 bg-surface px-2.5 py-1.5 rounded-lg border border-line-subtle">
                            <span className="block text-[10px] font-semibold text-accent-text">
                              Custom note
                            </span>
                            <span className="block text-[11px] text-ink-secondary break-words max-h-12 overflow-y-auto">
                              {item.customization}
                            </span>
                          </div>
                        )}

                        {(item.size || item.color || item.weight) && !item.customization && (
                          <div className="flex flex-wrap gap-1.5 mt-1.5">
                            {item.size && (
                              <span className="text-[10px] font-semibold text-ink-secondary bg-subtle border border-line-subtle px-2 py-0.5 rounded-md">
                                Size {item.size}
                              </span>
                            )}
                            {item.color && (
                              <span className="text-[10px] font-semibold text-ink-secondary bg-subtle border border-line-subtle px-2 py-0.5 rounded-md">
                                {item.color}
                              </span>
                            )}
                            {item.weight && (
                              <span className="text-[10px] font-semibold text-ink-secondary bg-subtle border border-line-subtle px-2 py-0.5 rounded-md">
                                {item.weight}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between mt-3">
                        <div className="flex items-center gap-1 border border-line bg-surface p-0.5 rounded-lg">
                          <button
                            onClick={() =>
                              updateQuantity(
                                item.productId,
                                item.quantity - 1,
                                item.size,
                                item.color,
                                item.weight,
                                item.customization,
                              )
                            }
                            aria-label="Decrease quantity"
                            className="p-1 text-ink-secondary hover:text-ink rounded-md hover:bg-subtle transition-colors cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-xs font-bold text-ink px-2 tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() =>
                              updateQuantity(
                                item.productId,
                                item.quantity + 1,
                                item.size,
                                item.color,
                                item.weight,
                                item.customization,
                              )
                            }
                            aria-label="Increase quantity"
                            className="p-1 text-ink-secondary hover:text-ink rounded-md hover:bg-subtle transition-colors cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-ink tabular-nums">
                            {formatCurrency(item.price * item.quantity)}
                          </span>
                          <button
                            onClick={() =>
                              removeFromCart(
                                item.productId,
                                item.size,
                                item.color,
                                item.weight,
                                item.customization,
                              )
                            }
                            className="p-1.5 text-ink-muted hover:text-danger-text hover:bg-danger-soft rounded-lg transition-colors cursor-pointer"
                            title="Remove item"
                            aria-label={`Remove ${item.title}`}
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

            {cartItems.length > 0 && (
              <div className="p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] border-t border-line-subtle bg-surface space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs text-ink-secondary font-semibold">Subtotal</span>
                    <p className="text-[11px] text-ink-muted">Shipping calculated at checkout</p>
                  </div>
                  <span className="text-xl font-extrabold text-ink tabular-nums">
                    {formatCurrency(cartSubtotal)}
                  </span>
                </div>

                <button
                  onClick={handleCheckout}
                  className="w-full py-3.5 bg-cta hover:bg-cta-hover text-cta-fg rounded-full flex items-center justify-center gap-2 text-sm font-semibold shadow-card active:scale-[0.98] transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer"
                >
                  <span>Proceed to checkout</span>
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
