import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext';
import { useCart } from '../lib/CartContext';
import { addOrder, addNotification, getProfile } from '../lib/store';
import { ArrowLeft, MapPin, Plus, Tag, CreditCard, ShoppingBag, CheckCircle2, AlertCircle, Loader2, Shield } from 'lucide-react';
import { formatCurrency, cn } from '../lib/utils';

interface Address {
  id: string; fullName: string; street: string; city: string; zipCode: string; phone: string; isDefault?: boolean;
}

export const CheckoutPage: React.FC = () => {
  const { user, signIn } = useAuth();
  const { cartItems, cartSubtotal, clearCart } = useCart();
  const navigate = useNavigate();

  const [checkoutItems, setCheckoutItems] = useState<any[]>([]);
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

  useEffect(() => {
    if (!user || user.isLocalGuest) return;
    const directItemStr = localStorage.getItem(`direct_checkout_${user.uid}`);
    if (directItemStr) {
      try { setCheckoutItems([JSON.parse(directItemStr)]); setIsDirectCheckout(true); } catch { setCheckoutItems(cartItems); }
    } else {
      setCheckoutItems(cartItems); setIsDirectCheckout(false);
    }
    const cachedAddr = localStorage.getItem(`shopconn_addr_${user.uid}`);
    if (cachedAddr) {
      const parsed = JSON.parse(cachedAddr) as Address[];
      setAddresses(parsed);
      const def = parsed.find(a => a.isDefault) || parsed[0];
      if (def) setSelectedAddressId(def.id);
    } else {
      const defaultAddr: Address = { id: 'addr_1', fullName: user.displayName || 'John Doe', street: '123 Main Street', city: 'Mumbai', zipCode: '400001', phone: '+91 9999999999', isDefault: true };
      setAddresses([defaultAddr]);
      setSelectedAddressId(defaultAddr.id);
      localStorage.setItem(`shopconn_addr_${user.uid}`, JSON.stringify([defaultAddr]));
    }
  }, [user, cartItems]);

  const handleAddNewAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newFullName || !newStreet || !newCity || !newZipCode || !newPhone) { alert('Please fill out all address details!'); return; }
    const newAddr: Address = { id: `addr_${Date.now()}`, fullName: newFullName, street: newStreet, city: newCity, zipCode: newZipCode, phone: newPhone, isDefault: false };
    const updated = [...addresses, newAddr];
    setAddresses(updated);
    setSelectedAddressId(newAddr.id);
    localStorage.setItem(`shopconn_addr_${user.uid}`, JSON.stringify(updated));
    setNewFullName(''); setNewStreet(''); setNewCity(''); setNewZipCode(''); setNewPhone('');
    setShowAddAddressForm(false);
  };

  const subtotal = checkoutItems.reduce((acc, item) => acc + (item.price * item.quantity), 0);
  const shippingCost = 40;
  const taxCost = 0;
  const discountCost = 0;
  const grandTotal = Math.max(0, subtotal + taxCost + shippingCost - discountCost);
  const selectedAddress = addresses.find(a => a.id === selectedAddressId);

  const handlePlaceOrder = async () => {
    if (!user || user.isLocalGuest) { signIn(); return; }
    if (!selectedAddress) { alert('Please select or add a delivery address!'); return; }
    if (checkoutItems.length === 0) { alert('Your checkout is empty!'); navigate('/'); return; }
    if (paymentMethod === 'upi' && !upiId) { alert('Please enter your UPI ID!'); return; }
    setIsPlacingOrder(true);
    try {
      const sellerGroups: { [sellerId: string]: any[] } = {};
      checkoutItems.forEach(item => {
        if (!sellerGroups[item.sellerId]) sellerGroups[item.sellerId] = [];
        sellerGroups[item.sellerId].push(item);
      });
      const totalSellers = Object.keys(sellerGroups).length;
      const orderIdsCreated: string[] = [];

      for (const sellerId of Object.keys(sellerGroups)) {
        const itemsForSeller = sellerGroups[sellerId];
        const sellerSubtotal = itemsForSeller.reduce((acc, it) => acc + (it.price * it.quantity), 0);
        const propFactor = sellerSubtotal / subtotal;
        const splitShipping = Math.round(shippingCost / totalSellers);
        const splitTotal = Math.max(0, sellerSubtotal + splitShipping);

        const sellerProfile = getProfile(sellerId);
        const sellerName = sellerProfile?.displayName || itemsForSeller[0]?.sellerName || 'Local Maker';

        const newOrder = addOrder({
          buyerId: user.uid,
          sellerId,
          sellerName,
          items: itemsForSeller.map(it => ({ productId: it.productId, title: it.title, price: it.price, imageUrl: it.imageUrl || '', quantity: it.quantity, size: it.size || null, color: it.color || null, weight: it.weight || null, customization: it.customization || null })),
          subtotal: sellerSubtotal,
          taxCost: 0,
          discountCost: 0,
          shippingCost: splitShipping,
          totalAmount: splitTotal,
          status: 'pending',
          paymentMethod: paymentMethod.toUpperCase(),
          paymentStatus: paymentMethod === 'cod' ? 'PENDING_COD' : 'PAID',
          deliveryAddress: { fullName: selectedAddress.fullName, street: selectedAddress.street, city: selectedAddress.city, zipCode: selectedAddress.zipCode, phone: selectedAddress.phone },
          statusTimestamps: { placedAt: new Date().toISOString() },
          deliveryPartner: 'Default Logistics',
          trackingId: `TRK${Math.floor(100000 + Math.random() * 900000)}`,
          couponCode: null,
          createdAt: new Date().toISOString(),
        });

        addNotification({ userId: sellerId, type: 'order', message: `New order from ${user.displayName || 'a buyer'} for ${itemsForSeller.length} item(s)!`, senderName: user.displayName || 'Buyer', senderPhoto: user.photoURL || '', read: false });
        orderIdsCreated.push(newOrder.id);
      }

      if (isDirectCheckout) { localStorage.removeItem(`direct_checkout_${user.uid}`); } else { clearCart(); }
      navigate(`/order-confirmation/${orderIdsCreated[0]}`);
    } catch (err) {
      console.error('Error placing order:', err);
      alert('Could not place your order. Please try again!');
    } finally {
      setIsPlacingOrder(false);
    }
  };

  if (!user || user.isLocalGuest) {
    return (
      <div className="max-w-2xl mx-auto p-6 pt-24 text-center min-h-screen bg-black flex flex-col justify-center items-center">
        <AlertCircle className="w-12 h-12 text-zinc-600 mb-4 animate-bounce" />
        <h3 className="text-lg font-bold text-white mb-2">Sign In Required</h3>
        <p className="text-zinc-500 text-xs max-w-sm mb-6 leading-relaxed">Please sign in to complete checkout.</p>
        <button onClick={signIn} className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-black text-xs uppercase tracking-wider rounded-xl transition-all">Sign In</button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto pb-32 bg-black min-h-screen">
      <header className="sticky top-0 z-40 bg-black/90 backdrop-blur-md border-b border-zinc-900 px-4 h-14 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="p-2 -ml-2 text-zinc-400 hover:text-white transition-colors"><ArrowLeft className="w-6 h-6" /></button>
        <div className="flex-1">
          <h1 className="text-sm font-black text-white">Checkout</h1>
          <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold">Secure shopconn gateway</p>
        </div>
      </header>

      <div className="p-4 space-y-6">
        {/* Order Items */}
        <div className="bg-zinc-950 border border-zinc-900 rounded-3xl p-5 space-y-4">
          <h3 className="text-sm font-black text-white uppercase tracking-wider text-purple-400 flex items-center gap-2"><ShoppingBag className="w-4 h-4" /><span>Order Items</span></h3>
          <div className="divide-y divide-zinc-900 pr-1 max-h-64 overflow-y-auto">
            {checkoutItems.map((item, index) => (
              <div key={index} className="flex gap-4 py-3.5 first:pt-0 last:pb-0 items-center">
                <div className="w-12 h-12 bg-zinc-900 rounded-xl overflow-hidden border border-zinc-800 flex-shrink-0">
                  {item.imageUrl ? <img src={item.imageUrl} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center"><ShoppingBag className="w-5 h-5 text-zinc-700" /></div>}
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-bold text-white truncate">{item.title}</h4>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1">
                    <span className="text-[9px] text-zinc-500 font-bold uppercase">Qty: {item.quantity}</span>
                    {item.size && !item.customization && <span className="text-[9px] text-purple-400 font-bold bg-purple-950/20 px-1.5 py-0.5 rounded-full border border-purple-950">{item.size}</span>}
                    {item.color && !item.customization && <span className="text-[9px] text-emerald-400 font-bold bg-emerald-950/20 px-1.5 py-0.5 rounded-full border border-emerald-950">{item.color}</span>}
                  </div>
                  {item.customization && <div className="text-[10px] text-zinc-400 font-medium bg-zinc-950 px-2 py-1.5 border border-zinc-900 rounded-lg mt-1 break-words"><span className="text-[8px] font-black uppercase tracking-wider text-purple-400 block mb-0.5">Requirements:</span>{item.customization}</div>}
                </div>
                <span className="text-xs font-black text-white">{formatCurrency(item.price * item.quantity)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Shipping Address */}
        <div className="bg-zinc-950 border border-zinc-900 rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-white uppercase tracking-wider text-purple-400 flex items-center gap-2"><MapPin className="w-4 h-4" /><span>Shipping Address</span></h3>
            <button onClick={() => setShowAddAddressForm(!showAddAddressForm)} className="text-[10px] font-black text-purple-400 uppercase tracking-wider flex items-center gap-1 hover:text-purple-300"><Plus className="w-3.5 h-3.5" /><span>{showAddAddressForm ? 'Cancel' : 'Add New'}</span></button>
          </div>
          {showAddAddressForm && (
            <form onSubmit={handleAddNewAddress} className="space-y-3 bg-zinc-950 p-4 border border-zinc-900 rounded-2xl">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-2">New Delivery Address</h4>
              {[['Full Name', newFullName, setNewFullName, 'text'], ['Street Address', newStreet, setNewStreet, 'text'], ['City, State', newCity, setNewCity, 'text'], ['Zip Code', newZipCode, setNewZipCode, 'text'], ['Phone Number', newPhone, setNewPhone, 'tel']].map(([placeholder, value, setter, type]) => (
                <input key={placeholder as string} type={type as string} placeholder={placeholder as string} value={value as string} onChange={e => (setter as any)(e.target.value)} className="w-full bg-zinc-900 text-xs px-3.5 py-2.5 rounded-xl border border-zinc-800 focus:outline-none focus:ring-1 focus:ring-purple-500 text-white" />
              ))}
              <button type="submit" className="w-full py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all">Save & Set Active</button>
            </form>
          )}
          {!showAddAddressForm && (
            <div className="space-y-3">
              {addresses.map(addr => {
                const active = addr.id === selectedAddressId;
                return (
                  <div key={addr.id} onClick={() => setSelectedAddressId(addr.id)} className={cn("flex gap-3 p-3.5 rounded-2xl border text-left cursor-pointer transition-all", active ? "bg-purple-950/15 border-purple-500/40 text-white" : "bg-zinc-900/10 border-zinc-900 text-zinc-400 hover:bg-zinc-900/20")}>
                    <div className={cn("w-4 h-4 rounded-full border mt-0.5 flex items-center justify-center flex-shrink-0", active ? "border-purple-500" : "border-zinc-700")}>{active && <div className="w-2 h-2 bg-purple-500 rounded-full" />}</div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2"><span className="text-xs font-black text-white">{addr.fullName}</span>{addr.isDefault && <span className="text-[8px] font-black uppercase text-purple-400 bg-purple-950/50 border border-purple-900/30 px-1.5 py-0.5 rounded-full">DEFAULT</span>}</div>
                      <p className="text-[11px] mt-1 font-medium text-zinc-400 truncate">{addr.street}</p>
                      <p className="text-[10px] text-zinc-500 font-bold mt-0.5 uppercase">{addr.city} • {addr.zipCode}</p>
                      <p className="text-[10px] text-zinc-500 font-mono mt-1">{addr.phone}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Payment Method */}
        <div className="bg-zinc-950 border border-zinc-900 rounded-3xl p-5 space-y-4">
          <h3 className="text-sm font-black text-white uppercase tracking-wider text-purple-400 flex items-center gap-2"><CreditCard className="w-4 h-4" /><span>Payment Method</span></h3>
          <div className="space-y-2.5">
            {[{ id: 'cod', title: 'Cash on Delivery (COD)', desc: 'Pay with cash upon delivery' }, { id: 'upi', title: 'UPI', desc: 'Pay with any UPI app (GPay/PhonePe/Paytm)' }].map(pm => {
              const active = paymentMethod === pm.id;
              return (
                <div key={pm.id} className="space-y-3">
                  <div onClick={() => setPaymentMethod(pm.id as any)} className={cn("flex gap-3 p-3.5 rounded-2xl border text-left cursor-pointer transition-all", active ? "bg-purple-950/15 border-purple-500/40" : "bg-zinc-900/10 border-zinc-900 hover:bg-zinc-900/20")}>
                    <div className={cn("w-4 h-4 rounded-full border mt-0.5 flex items-center justify-center flex-shrink-0", active ? "border-purple-500" : "border-zinc-700")}>{active && <div className="w-2 h-2 bg-purple-500 rounded-full" />}</div>
                    <div><h4 className="text-xs font-bold text-white">{pm.title}</h4><p className="text-[10px] text-zinc-500 mt-0.5">{pm.desc}</p></div>
                  </div>
                  {active && pm.id === 'upi' && (
                    <div className="p-4 bg-zinc-950/65 border border-zinc-900 rounded-2xl space-y-3">
                      <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest pl-1 block">Your UPI ID</label>
                      <input type="text" placeholder="e.g. buyer@okgpay" value={upiId} onChange={e => setUpiId(e.target.value)} className="w-full bg-zinc-900 text-xs px-3.5 py-2.5 rounded-xl border border-zinc-800 focus:outline-none focus:ring-1 focus:ring-purple-500 text-white placeholder:text-zinc-700 font-mono" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Summary */}
        <div className="bg-zinc-950 border border-zinc-900 rounded-3xl p-5 space-y-3.5">
          <h3 className="text-xs font-black text-white uppercase tracking-wider text-purple-400 pb-1 border-b border-zinc-900">Payment Summary</h3>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between items-center"><span className="text-zinc-500 font-medium">Cart Subtotal</span><span className="text-white font-bold">{formatCurrency(subtotal)}</span></div>
            <div className="flex justify-between items-center"><span className="text-zinc-500 font-medium">Delivery Charge</span><span className="text-white font-bold">{formatCurrency(shippingCost)}</span></div>
            <div className="border-t border-zinc-900/50 pt-3.5 mt-1.5 flex justify-between items-center">
              <span className="text-sm font-black text-white">Grand Total</span>
              <span className="text-2xl font-black text-purple-400">{formatCurrency(grandTotal)}</span>
            </div>
          </div>
        </div>

        <div className="p-4 bg-zinc-900/25 border border-zinc-900/60 rounded-2xl flex gap-3 text-left">
          <Shield className="w-5 h-5 text-purple-400 mt-0.5 flex-shrink-0" />
          <p className="text-[10px] text-zinc-500 leading-relaxed">Your payment is secured under shopconn's escrow policy. Funds are only released to the seller after delivery.</p>
        </div>

        <button onClick={handlePlaceOrder} disabled={isPlacingOrder} className="w-full py-4 bg-purple-600 hover:bg-purple-700 text-white rounded-[2rem] text-sm font-extrabold uppercase tracking-widest shadow-xl hover:scale-[1.01] active:scale-95 transition-all text-center flex items-center justify-center gap-3 cursor-pointer">
          {isPlacingOrder ? <><Loader2 className="w-5 h-5 animate-spin" />Processing...</> : <><CheckCircle2 className="w-5 h-5" />Place Order ({formatCurrency(grandTotal)})</>}
        </button>
      </div>
    </div>
  );
};
