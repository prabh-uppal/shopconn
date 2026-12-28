import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Plus,
  CreditCard,
  ShoppingBag,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Shield,
} from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import { useCart, type CartItem } from '../lib/CartContext';
import { addOrder, addNotification, getProfile } from '../lib/store';
import { orderService } from '../api/services';
import { getApiErrorMessage } from '../api/utils';
import {
  canUseBackendCheckout,
  groupCheckoutItemsByShop,
  validateDeliveryAddress,
  validateUpiId,
} from '../lib/checkout';
import { formatCurrency, cn } from '../lib/utils';

interface Address {
  id: string;
  fullName: string;
  street: string;
  city: string;
  zipCode: string;
  phone: string;
  isDefault?: boolean;
}

const SHIPPING_COST = 40;

export const CheckoutPage: React.FC = () => {
  const { user, signIn } = useAuth();
  const { cartItems, clearCart } = useCart();
  const navigate = useNavigate();

  const [checkoutItems, setCheckoutItems] = useState<CartItem[]>([]);
  const [isDirectCheckout, setIsDirectCheckout] = useState(false);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [showAddAddressForm, setShowAddAddressForm] = useState(false);
  const [newFullName, setNewFullName] = useState('');
  const [newStreet, setNewStreet] = useState('');
  const [newCity, setNewCity] = useState('');
  const [newZipCode, setNewZipCode] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'upi'>('cod');
  const [upiId, setUpiId] = useState('');
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [addressError, setAddressError] = useState<string | null>(null);

  useEffect(() => {
    if (!user || user.isLocalGuest) return;
    const directItemStr = localStorage.getItem(`direct_checkout_${user.uid}`);
    if (directItemStr) {
      try {
        setCheckoutItems([JSON.parse(directItemStr) as CartItem]);
        setIsDirectCheckout(true);
      } catch {
        setCheckoutItems(cartItems);
        setIsDirectCheckout(false);
      }
    } else {
      setCheckoutItems(cartItems);
      setIsDirectCheckout(false);
    }

    const cachedAddr = localStorage.getItem(`shopconn_addr_${user.uid}`);
    if (cachedAddr) {
      try {
        const parsed = JSON.parse(cachedAddr) as Address[];
        setAddresses(parsed);
        const def = parsed.find((a) => a.isDefault) || parsed[0];
        if (def) setSelectedAddressId(def.id);
        return;
      } catch {
        // Fall through to default address
      }
    }

    const defaultAddr: Address = {
      id: 'addr_1',
      fullName: user.displayName || 'Aarav Mehta',
      street: '123 Main Street',
      city: 'Mumbai',
      zipCode: '400001',
      phone: '+91 9999999999',
      isDefault: true,
    };
    setAddresses([defaultAddr]);
    setSelectedAddressId(defaultAddr.id);
    localStorage.setItem(`shopconn_addr_${user.uid}`, JSON.stringify([defaultAddr]));
  }, [user, cartItems]);

  const handleAddNewAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const draft = {
      fullName: newFullName.trim(),
      street: newStreet.trim(),
      city: newCity.trim(),
      zipCode: newZipCode.trim(),
      phone: newPhone.trim(),
    };
    const validationError = validateDeliveryAddress(draft);
    if (validationError) {
      setAddressError(validationError);
      return;
    }

    setAddressError(null);
    const newAddr: Address = {
      id: `addr_${Date.now()}`,
      ...draft,
      isDefault: addresses.length === 0,
    };
    const updated = [...addresses, newAddr];
    setAddresses(updated);
    setSelectedAddressId(newAddr.id);
    localStorage.setItem(`shopconn_addr_${user.uid}`, JSON.stringify(updated));
    setNewFullName('');
    setNewStreet('');
    setNewCity('');
    setNewZipCode('');
    setNewPhone('');
    setShowAddAddressForm(false);
  };

  const subtotal = checkoutItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const shippingCost = checkoutItems.length > 0 ? SHIPPING_COST : 0;
  const grandTotal = Math.max(0, subtotal + shippingCost);
  const selectedAddress = addresses.find((a) => a.id === selectedAddressId);
  const usesBackendApi = canUseBackendCheckout(checkoutItems);

  const handlePlaceOrder = async () => {
    setFormError(null);

    if (!user || user.isLocalGuest) {
      signIn();
      return;
    }
    if (checkoutItems.length === 0) {
      setFormError('Your checkout bag is empty.');
      return;
    }
    if (!selectedAddress) {
      setFormError('Please select or add a delivery address.');
      return;
    }
    if (paymentMethod === 'upi') {
      const upiError = validateUpiId(upiId);
      if (upiError) {
        setFormError(upiError);
        return;
      }
    }

    const deliveryAddress = {
      fullName: selectedAddress.fullName,
      street: selectedAddress.street,
      city: selectedAddress.city,
      zipCode: selectedAddress.zipCode,
      phone: selectedAddress.phone,
    };

    setIsPlacingOrder(true);
    try {
      const grouped = groupCheckoutItemsByShop(checkoutItems);
      const orderIdsCreated: string[] = [];

      if (usesBackendApi) {
        for (const [shopId, itemsForShop] of grouped) {
          const created = await orderService.create({
            shopId,
            paymentMethod: paymentMethod.toUpperCase(),
            ...(paymentMethod === 'upi' ? { upiId: upiId.trim() } : {}),
            deliveryAddress,
            items: itemsForShop.map((it) => ({
              productId: it.productId,
              quantity: it.quantity,
              ...(it.size ? { size: it.size } : {}),
              ...(it.color ? { color: it.color } : {}),
              ...(it.weight ? { weight: it.weight } : {}),
              ...(it.customization ? { customization: it.customization } : {}),
            })),
          });
          orderIdsCreated.push(created.id);
        }
      } else {
        const totalGroups = grouped.length;
        for (const [, itemsForSeller] of grouped) {
          const sellerId = itemsForSeller[0].sellerId;
          const sellerSubtotal = itemsForSeller.reduce((acc, it) => acc + it.price * it.quantity, 0);
          const splitShipping = Math.round(SHIPPING_COST / totalGroups);
          const splitTotal = Math.max(0, sellerSubtotal + splitShipping);
          const sellerProfile = getProfile(sellerId);
          const sellerName =
            sellerProfile?.displayName || itemsForSeller[0]?.sellerName || 'Local Maker';

          const newOrder = addOrder({
            buyerId: user.uid,
            sellerId,
            sellerName,
            items: itemsForSeller.map((it) => ({
              productId: it.productId,
              title: it.title,
              price: it.price,
              imageUrl: it.imageUrl || '',
              quantity: it.quantity,
              size: it.size || null,
              color: it.color || null,
              weight: it.weight || null,
              customization: it.customization || null,
            })),
            subtotal: sellerSubtotal,
            taxCost: 0,
            discountCost: 0,
            shippingCost: splitShipping,
            totalAmount: splitTotal,
            status: 'pending',
            paymentMethod: paymentMethod.toUpperCase(),
            // Never mark UPI paid on the client before payment-gateway verification
            paymentStatus: 'pending',
            deliveryAddress,
            statusTimestamps: { placedAt: new Date().toISOString() },
            deliveryPartner: 'Default Logistics',
            trackingId: `TRK${Math.floor(100000 + Math.random() * 900000)}`,
            couponCode: null,
            createdAt: new Date().toISOString(),
          });

          addNotification({
            userId: sellerId,
            type: 'order',
            message: `New order from ${user.displayName || 'a buyer'} for ${itemsForSeller.length} item(s).`,
            senderName: user.displayName || 'Buyer',
            senderPhoto: user.photoURL || '',
            read: false,
          });
          orderIdsCreated.push(newOrder.id);
        }
      }

      if (isDirectCheckout) localStorage.removeItem(`direct_checkout_${user.uid}`);
      else clearCart();

      navigate(`/order-confirmation/${orderIdsCreated[0]}`);
    } catch (err) {
      setFormError(getApiErrorMessage(err, 'Could not place your order. Please try again.'));
    } finally {
      setIsPlacingOrder(false);
    }
  };

  if (!user || user.isLocalGuest) {
    return (
      <div className="max-w-2xl mx-auto p-6 pt-24 text-center min-h-dvh bg-canvas flex flex-col justify-center items-center">
        <div className="w-14 h-14 rounded-full bg-subtle flex items-center justify-center mb-4">
          <AlertCircle className="w-7 h-7 text-ink-muted" />
        </div>
        <h1 className="text-lg font-bold text-ink mb-1.5">Sign in required</h1>
        <p className="text-ink-muted text-sm max-w-sm mb-6 leading-relaxed">
          Please sign in to complete checkout securely.
        </p>
        <button
          type="button"
          onClick={signIn}
          className="px-6 py-2.5 bg-cta hover:bg-cta-hover text-cta-fg font-semibold text-sm rounded-full transition-colors cursor-pointer"
        >
          Sign in
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto pb-28 bg-canvas min-h-dvh">
      <header className="sticky top-0 z-40 bg-surface/95 backdrop-blur-md border-b border-line-subtle px-4 pt-safe min-h-14 flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Go back"
          className="p-2 -ml-2 text-ink-secondary hover:text-ink hover:bg-subtle rounded-full transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1">
          <h1 className="text-sm font-bold text-ink leading-tight">Checkout</h1>
          <p className="text-[11px] text-ink-muted font-medium">
            {usesBackendApi ? 'Secure SHOPCONN checkout' : 'Demo catalog checkout'}
          </p>
        </div>
      </header>

      {checkoutItems.length === 0 ? (
        <div className="p-8 pt-20 text-center flex flex-col items-center">
          <div className="w-14 h-14 rounded-full bg-subtle border border-line-subtle flex items-center justify-center mb-4">
            <ShoppingBag className="w-6 h-6 text-ink-muted" />
          </div>
          <h2 className="text-lg font-bold text-ink mb-1.5">Your checkout bag is empty</h2>
          <p className="text-sm text-ink-muted max-w-xs mb-6">
            Add items to your bag before checking out.
          </p>
          <Link
            to="/"
            className="px-6 py-2.5 bg-cta hover:bg-cta-hover text-cta-fg rounded-full text-sm font-semibold transition-colors"
          >
            Browse marketplace
          </Link>
        </div>
      ) : (
        <div className="p-4 space-y-4">
          {formError && (
            <div
              role="alert"
              className="rounded-2xl border border-danger-border bg-danger-soft px-4 py-3 text-sm text-danger-text flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Order Items */}
          <section className="bg-surface border border-line-subtle rounded-3xl p-5 shadow-card space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-ink-muted flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-accent-text" />
              <span>Order items ({checkoutItems.reduce((sum, i) => sum + i.quantity, 0)})</span>
            </h2>
            <div className="divide-y divide-line-subtle pr-1 max-h-64 overflow-y-auto overscroll-contain">
              {checkoutItems.map((item, index) => (
                <div
                  key={`${item.productId}-${index}`}
                  className="flex gap-3.5 py-3.5 first:pt-0 last:pb-0 items-center"
                >
                  <div className="w-14 h-14 bg-subtle rounded-xl overflow-hidden border border-line-subtle flex-shrink-0">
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
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-semibold text-ink truncate">{item.title}</h3>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      <span className="text-[11px] text-ink-muted font-medium tabular-nums">
                        Qty {item.quantity}
                      </span>
                      {item.size && !item.customization && (
                        <span className="text-[10px] text-ink-secondary font-semibold bg-subtle px-2 py-0.5 rounded-md">
                          {item.size}
                        </span>
                      )}
                      {item.color && !item.customization && (
                        <span className="text-[10px] text-ink-secondary font-semibold bg-subtle px-2 py-0.5 rounded-md">
                          {item.color}
                        </span>
                      )}
                    </div>
                    {item.customization && (
                      <div className="text-[11px] text-ink-secondary bg-canvas px-2.5 py-1.5 border border-line-subtle rounded-lg mt-1.5 break-words">
                        <span className="text-[10px] font-semibold text-accent-text block">
                          Note
                        </span>
                        {item.customization}
                      </div>
                    )}
                  </div>
                  <span className="text-sm font-bold text-ink tabular-nums">
                    {formatCurrency(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Shipping Address */}
          <section className="bg-surface border border-line-subtle rounded-3xl p-5 shadow-card space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-ink-muted flex items-center gap-2">
                <MapPin className="w-4 h-4 text-accent-text" />
                <span>Shipping address</span>
              </h2>
              <button
                type="button"
                onClick={() => {
                  setAddressError(null);
                  setShowAddAddressForm((prev) => !prev);
                }}
                className="text-xs font-semibold text-accent-text flex items-center gap-1 hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{showAddAddressForm ? 'Cancel' : 'Add new'}</span>
              </button>
            </div>

            {showAddAddressForm ? (
              <form
                onSubmit={handleAddNewAddress}
                noValidate
                className="space-y-3 bg-canvas p-4 border border-line-subtle rounded-2xl"
              >
                <h3 className="text-xs font-bold text-ink mb-1">New delivery address</h3>
                {addressError && (
                  <p role="alert" className="text-xs text-danger-text font-medium">
                    {addressError}
                  </p>
                )}
                {(
                  [
                    ['addr-name', 'Full name', newFullName, setNewFullName, 'text', 'name'],
                    [
                      'addr-street',
                      'Street address',
                      newStreet,
                      setNewStreet,
                      'text',
                      'street-address',
                    ],
                    ['addr-city', 'City, State', newCity, setNewCity, 'text', 'address-level2'],
                    ['addr-zip', 'PIN / Zip code', newZipCode, setNewZipCode, 'text', 'postal-code'],
                    ['addr-phone', 'Phone number', newPhone, setNewPhone, 'tel', 'tel'],
                  ] as const
                ).map(([id, label, value, setter, type, autoComplete]) => (
                  <div key={id}>
                    <label htmlFor={id} className="sr-only">
                      {label}
                    </label>
                    <input
                      id={id}
                      type={type}
                      autoComplete={autoComplete}
                      placeholder={label}
                      value={value}
                      onChange={(e) => setter(e.target.value)}
                      className="w-full bg-surface text-xs px-3.5 py-2.5 rounded-xl border border-line focus:outline-none focus:border-line-strong focus:ring-2 focus:ring-accent/15 text-ink placeholder:text-ink-muted"
                    />
                  </div>
                ))}
                <button
                  type="submit"
                  className="w-full py-2.5 bg-cta hover:bg-cta-hover text-cta-fg rounded-full text-xs font-semibold transition-colors cursor-pointer"
                >
                  Save &amp; use address
                </button>
              </form>
            ) : (
              <fieldset className="space-y-2.5">
                <legend className="sr-only">Select shipping address</legend>
                {addresses.map((addr) => {
                  const active = addr.id === selectedAddressId;
                  return (
                    <label
                      key={addr.id}
                      className={cn(
                        'flex gap-3 p-3.5 rounded-2xl border text-left cursor-pointer transition-[transform,background-color,border-color,color,opacity,box-shadow]',
                        active
                          ? 'bg-accent-soft/60 border-accent text-ink'
                          : 'bg-canvas border-line-subtle text-ink-secondary hover:border-line',
                      )}
                    >
                      <input
                        type="radio"
                        name="shipping-address"
                        value={addr.id}
                        checked={active}
                        onChange={() => setSelectedAddressId(addr.id)}
                        className="sr-only"
                      />
                      <div
                        className={cn(
                          'w-4 h-4 rounded-full border-2 mt-0.5 flex items-center justify-center flex-shrink-0',
                          active ? 'border-accent' : 'border-line-strong',
                        )}
                      >
                        {active && <div className="w-2 h-2 bg-accent rounded-full" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-ink">{addr.fullName}</span>
                          {addr.isDefault && (
                            <span className="text-[10px] font-semibold text-accent-text bg-accent-soft border border-accent-border px-2 py-0.5 rounded-full">
                              Default
                            </span>
                          )}
                        </div>
                        <p className="text-xs mt-0.5 text-ink-secondary truncate">{addr.street}</p>
                        <p className="text-[11px] text-ink-muted mt-0.5">
                          {addr.city} · {addr.zipCode}
                        </p>
                        <p className="text-[11px] text-ink-muted tabular-nums mt-0.5">{addr.phone}</p>
                      </div>
                    </label>
                  );
                })}
              </fieldset>
            )}
          </section>

          {/* Payment Method */}
          <section className="bg-surface border border-line-subtle rounded-3xl p-5 shadow-card space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-ink-muted flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-accent-text" />
              <span>Payment method</span>
            </h2>
            <fieldset className="space-y-2.5">
              <legend className="sr-only">Choose payment method</legend>
              {[
                {
                  id: 'cod' as const,
                  title: 'Cash on Delivery (COD)',
                  desc: 'Pay with cash when your order arrives',
                },
                {
                  id: 'upi' as const,
                  title: 'UPI',
                  desc: 'Pay using GPay, PhonePe, Paytm, or any UPI app',
                },
              ].map((pm) => {
                const active = paymentMethod === pm.id;
                return (
                  <div key={pm.id} className="space-y-2.5">
                    <label
                      className={cn(
                        'flex gap-3 p-3.5 rounded-2xl border text-left cursor-pointer transition-[transform,background-color,border-color,color,opacity,box-shadow]',
                        active
                          ? 'bg-accent-soft/60 border-accent'
                          : 'bg-canvas border-line-subtle hover:border-line',
                      )}
                    >
                      <input
                        type="radio"
                        name="payment-method"
                        value={pm.id}
                        checked={active}
                        onChange={() => {
                          setPaymentMethod(pm.id);
                          setFormError(null);
                        }}
                        className="sr-only"
                      />
                      <div
                        className={cn(
                          'w-4 h-4 rounded-full border-2 mt-0.5 flex items-center justify-center flex-shrink-0',
                          active ? 'border-accent' : 'border-line-strong',
                        )}
                      >
                        {active && <div className="w-2 h-2 bg-accent rounded-full" />}
                      </div>
                      <div>
                        <span className="text-sm font-semibold text-ink block">{pm.title}</span>
                        <span className="text-xs text-ink-muted mt-0.5 block">{pm.desc}</span>
                      </div>
                    </label>
                    {active && pm.id === 'upi' && (
                      <div className="p-4 bg-canvas border border-line-subtle rounded-2xl space-y-2">
                        <label
                          htmlFor="upi-id-input"
                          className="text-xs font-semibold text-ink-secondary block"
                        >
                          Your UPI ID
                        </label>
                        <input
                          id="upi-id-input"
                          type="text"
                          placeholder="e.g. name@okaxis"
                          spellCheck={false}
                          autoCapitalize="none"
                          autoComplete="off"
                          value={upiId}
                          onChange={(e) => {
                            setUpiId(e.target.value);
                            if (formError) setFormError(null);
                          }}
                          className="w-full bg-surface text-xs px-3.5 py-2.5 rounded-xl border border-line focus:outline-none focus:border-line-strong focus:ring-2 focus:ring-accent/15 text-ink placeholder:text-ink-muted font-mono"
                        />
                        <p className="text-[11px] text-ink-muted">
                          Payment remains pending until confirmed by the payment gateway.
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </fieldset>
          </section>

          {/* Summary */}
          <section className="bg-surface border border-line-subtle rounded-3xl p-5 shadow-card space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-ink-muted pb-2 border-b border-line-subtle">
              Order summary
            </h2>
            <div className="space-y-2 text-sm tabular-nums">
              <div className="flex justify-between items-center">
                <span className="text-ink-secondary">Subtotal</span>
                <span className="text-ink font-semibold">{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-ink-secondary">Delivery</span>
                <span className="text-ink font-semibold">{formatCurrency(shippingCost)}</span>
              </div>
              <div className="border-t border-line-subtle pt-3 mt-1 flex justify-between items-center">
                <span className="text-base font-bold text-ink">Total</span>
                <span className="text-2xl font-extrabold text-ink">
                  {formatCurrency(grandTotal)}
                </span>
              </div>
            </div>
          </section>

          <div className="p-4 bg-success-soft border border-success-border rounded-2xl flex gap-3 text-left">
            <Shield className="w-5 h-5 text-success-text mt-0.5 flex-shrink-0" />
            <p className="text-xs text-success-text leading-relaxed font-medium">
              Your payment is held in escrow until delivery is confirmed.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handlePlaceOrder()}
            disabled={isPlacingOrder}
            className="w-full py-4 bg-accent hover:bg-accent-hover text-accent-fg rounded-full text-sm font-bold shadow-accent active:scale-[0.98] transition-[transform,background-color,border-color,color,opacity,box-shadow] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {isPlacingOrder ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Placing order…
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                Place order ({formatCurrency(grandTotal)})
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
};
