import React, { useEffect, useState } from 'react';
import { useAuth } from '../lib/AuthContext';
import { useCart } from '../lib/CartContext';
import { ShoppingBag, Package, Calendar, ArrowLeft, AlertCircle, CheckCircle2, ChevronRight, MapPin, Receipt, RefreshCw, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { cn, formatCurrency } from '../lib/utils';
import { getOrders, updateOrder, Order, addNotification } from '../lib/store';

const OrdersPage: React.FC = () => {
  const { user, signIn } = useAuth();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const [purchases, setPurchases] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [activeDisputeOrder, setActiveDisputeOrder] = useState<Order | null>(null);
  const [disputeType, setDisputeType] = useState<'return' | 'exchange' | 'complaint'>('return');
  const [disputeReason, setDisputeReason] = useState('');

  const triggerToast = (msg: string) => { setToastMessage(msg); setTimeout(() => setToastMessage(null), 3000); };

  const reload = () => {
    if (!user || user.isLocalGuest) { setLoading(false); return; }
    const all = getOrders().filter(o => o.buyerId === user.uid);
    all.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    setPurchases(all);
    setLoading(false);
  };

  useEffect(() => { reload(); }, [user]);

  const handleCancelOrder = (order: Order) => {
    if (!window.confirm('Cancel this order?')) return;
    updateOrder(order.id, { status: 'cancelled', statusTimestamps: { ...order.statusTimestamps, cancelledAt: new Date().toISOString() }, paymentStatus: 'REFUNDED' });
    triggerToast('Order cancelled. Refund processed.');
    reload();
  };

  const handleSubmitDispute = () => {
    if (!activeDisputeOrder || !disputeReason) return;
    updateOrder(activeDisputeOrder.id, { status: 'disputed', disputeNotes: `${disputeType.toUpperCase()}: ${disputeReason}`, statusTimestamps: { ...activeDisputeOrder.statusTimestamps, disputedAt: new Date().toISOString() } });
    triggerToast('Dispute filed successfully.');
    setActiveDisputeOrder(null);
    reload();
  };

  const handleReorder = (item: Order['items'][0], sellerId: string, sellerName?: string) => {
    addToCart({ productId: item.productId, title: item.title, price: item.price, imageUrl: item.imageUrl, size: item.size || undefined, color: item.color || undefined, weight: item.weight || undefined, customization: item.customization || undefined, sellerId, sellerName }, item.quantity);
    triggerToast(`Added "${item.title}" to cart!`);
  };

  const handleDownloadInvoice = (order: Order) => {
    const w = window.open('', '_blank');
    if (!w) { alert('Pop-up blocked!'); return; }
    w.document.write(`<html><head><title>Invoice - ${order.id}</title></head><body style="font-family:sans-serif;padding:40px"><h1 style="color:#7c3aed">SHOPCONN</h1><h2>Invoice: ${order.id}</h2><p>Date: ${new Date(order.createdAt).toLocaleDateString()}</p><hr/><h3>Items</h3>${order.items.map(i => `<p>${i.title} x${i.quantity} — ₹${i.price * i.quantity}</p>`).join('')}<hr/><h3>Total: ₹${order.totalAmount}</h3></body></html>`);
    w.document.close();
    setTimeout(() => w.print(), 500);
  };

  const formatTimeText = (iso?: string) => iso ? new Date(iso).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }) + ' ' + new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : 'Pending';

  if (!user || user.isLocalGuest) {
    return (
      <div className="max-w-2xl mx-auto pb-24 bg-black min-h-screen px-4 flex flex-col justify-center items-center text-center">
        <ShoppingBag className="w-8 h-8 text-purple-500 animate-pulse mb-6" />
        <h2 className="text-2xl font-black text-white mb-3">My Orders</h2>
        <p className="text-zinc-400 text-sm max-w-[280px] mb-6">Sign in to track your orders.</p>
        <button onClick={signIn} className="px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-2xl text-xs font-bold uppercase tracking-widest transition-colors">Sign In</button>
      </div>
    );
  }

  const timelineStages = [
    { id: 'placed', title: 'Order Placed', key: 'placedAt', index: 0 },
    { id: 'accepted', title: 'Seller Accepted', key: 'acceptedAt', index: 1 },
    { id: 'packed', title: 'Product Packed', key: 'packedAt', index: 2 },
    { id: 'pickup_assigned', title: 'Pickup Assigned', key: 'pickupAssignedAt', index: 3 },
    { id: 'out_for_delivery', title: 'Out For Delivery', key: 'outForDeliveryAt', index: 4 },
    { id: 'delivered', title: 'Delivered', key: 'deliveredAt', index: 5 },
  ];

  const getStatusIndex = (st: string) => ({ pending: 0, accepted: 1, packed: 2, ready_for_pickup: 2, pickup_assigned: 3, out_for_delivery: 4, delivered: 5 }[st] ?? 0);

  return (
    <div className="max-w-2xl mx-auto pb-32 bg-black min-h-screen px-4 relative">
      <AnimatePresence>
        {toastMessage && (
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="fixed top-16 left-4 right-4 md:left-auto md:right-4 md:max-w-sm bg-purple-950 border border-purple-500/30 p-3.5 rounded-2xl shadow-xl z-50 flex items-center gap-3 text-xs text-purple-300 font-bold">
            <CheckCircle2 className="w-4 h-4 text-purple-400 flex-shrink-0" /><span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {activeDisputeOrder && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-zinc-950 border border-zinc-900 p-6 rounded-[2rem] w-full max-w-sm space-y-4">
              <div className="flex justify-between items-start">
                <h3 className="text-base font-black text-white mt-2">Log Dispute</h3>
                <button onClick={() => setActiveDisputeOrder(null)} className="p-1 text-zinc-500 hover:text-white bg-zinc-900 rounded-lg"><X className="w-4 h-4" /></button>
              </div>
              <div className="flex gap-2 p-1 bg-zinc-900 rounded-xl">
                {(['return', 'exchange', 'complaint'] as const).map(type => (
                  <button key={type} onClick={() => setDisputeType(type)} className={cn("flex-1 py-1.5 text-[10px] font-black uppercase rounded-lg transition-colors", disputeType === type ? "bg-purple-600 text-white" : "text-zinc-400 hover:text-white")}>{type}</button>
                ))}
              </div>
              <textarea placeholder="Describe your issue..." value={disputeReason} onChange={e => setDisputeReason(e.target.value)} rows={4} className="w-full bg-zinc-900 border border-zinc-800 rounded-xl text-xs p-3 focus:outline-none focus:ring-1 focus:ring-purple-500 text-white placeholder:text-zinc-600" />
              <div className="flex gap-3 pt-2">
                <button onClick={() => setActiveDisputeOrder(null)} className="flex-1 py-2.5 bg-zinc-900 text-zinc-400 rounded-xl text-xs font-bold uppercase">Cancel</button>
                <button onClick={handleSubmitDispute} className="flex-1 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold uppercase">File Claim</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="pt-6 pb-4 text-left">
        <h2 className="text-2xl font-black text-white tracking-tight flex items-center gap-2"><Package className="text-purple-500 w-6 h-6 animate-pulse" /><span>My Orders</span></h2>
        <p className="text-xs text-zinc-500 mt-1">Your purchase history and order tracking</p>
      </div>

      {loading ? (
        <div className="flex justify-center items-center h-48"><div className="animate-spin rounded-full h-8 w-8 border-2 border-purple-500 border-t-transparent" /></div>
      ) : purchases.length === 0 ? (
        <div className="bg-zinc-950 border border-zinc-900 rounded-[2rem] p-10 text-center flex flex-col items-center justify-center">
          <ShoppingBag className="w-10 h-10 text-zinc-700 mb-4 animate-bounce" />
          <h3 className="text-sm font-bold text-white mb-1">No Orders Yet</h3>
          <p className="text-xs text-zinc-500 max-w-[240px] leading-relaxed mb-4">You haven't placed any orders yet.</p>
          <button onClick={() => navigate('/')} className="px-5 py-2.5 bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 text-xs font-black text-purple-400 rounded-xl">Go Shopping</button>
        </div>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div key="buyer-view" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-4">
            {purchases.map(order => {
              const item = order.items?.[0];
              if (!item) return null;
              const showDetails = selectedOrderId === order.id;
              const currentStageIdx = getStatusIndex(order.status);
              const addressText = order.deliveryAddress ? `${order.deliveryAddress.fullName}, ${order.deliveryAddress.street}, ${order.deliveryAddress.city} - ${order.deliveryAddress.zipCode}` : 'N/A';
              const getHumanLabel = (st: string) => st === 'pending' ? 'ORDER PLACED' : st.replace('_', ' ').toUpperCase();

              return (
                <div key={order.id} className="bg-zinc-950 border border-zinc-900 rounded-[2rem] p-4 space-y-4 hover:border-zinc-800 transition-all text-left">
                  <div className="flex items-center justify-between border-b border-zinc-900 pb-3">
                    <div className="space-y-1">
                      <span className="text-[10px] uppercase font-black tracking-widest text-purple-400 bg-purple-950/40 px-2.5 py-0.5 rounded-full font-mono">ID: {order.id.toUpperCase().slice(0, 16)}</span>
                      <div className="flex items-center gap-1.5 text-[10px] text-zinc-500 font-bold uppercase mt-1"><Calendar className="w-3.5 h-3.5" /><span>{new Date(order.createdAt).toLocaleDateString('en-IN')}</span></div>
                    </div>
                    <span className={cn("text-[9px] font-black uppercase tracking-wider px-2.5 py-1 border rounded-lg", order.status === 'delivered' && "bg-emerald-950/20 text-emerald-400 border-emerald-900/30", order.status === 'cancelled' && "bg-red-950/20 text-red-400 border-red-900/30", ['pending', 'accepted', 'packed', 'pickup_assigned', 'out_for_delivery'].includes(order.status) && "bg-purple-950/20 text-purple-400 border-purple-900/30", ['disputed', 'returned', 'refunded'].includes(order.status) && "bg-orange-950/25 text-orange-400 border-orange-900/30")}>{getHumanLabel(order.status)}</span>
                  </div>

                  <div className="flex gap-4">
                    <div className="w-16 h-16 rounded-2xl overflow-hidden border border-zinc-900 bg-zinc-900 flex-shrink-0">
                      {item.imageUrl ? <img src={item.imageUrl} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center"><ShoppingBag className="w-6 h-6 text-zinc-700" /></div>}
                    </div>
                    <div className="flex-1 min-w-0 py-0.5">
                      <h4 className="text-sm font-black text-white truncate">{item.title}</h4>
                      <p className="text-[10px] text-zinc-500 mt-0.5 font-bold uppercase">Seller: <span className="text-zinc-400">{order.sellerName || 'Shopconn Maker'}</span></p>
                      <div className="flex items-center gap-1.5 mt-2"><span className="text-xs font-black text-purple-400">{formatCurrency(order.totalAmount)}</span><span className="text-[10px] text-zinc-500 font-bold uppercase">• Qty: {item.quantity}</span></div>
                    </div>
                  </div>

                  <div className="bg-zinc-900/15 border border-zinc-900/50 p-3 rounded-xl space-y-1.5 text-[11px] text-zinc-400">
                    <div className="flex justify-between items-start gap-4"><span className="font-bold text-zinc-500 uppercase text-[9px] tracking-wider flex-shrink-0 mt-0.5">Delivery Address:</span><span className="text-zinc-300 font-medium text-right text-[11px] leading-tight">{addressText}</span></div>
                  </div>

                  <div className="flex gap-2.5 pt-1.5">
                    <button onClick={() => setSelectedOrderId(showDetails ? null : order.id)} className="flex-1 py-2.5 bg-zinc-900 hover:bg-zinc-850 border border-zinc-850 rounded-xl text-center text-xs font-black text-zinc-300 transition-all flex items-center justify-center gap-1.5">
                      <span>{showDetails ? 'Hide Progress' : 'Track Order'}</span>
                      <ChevronRight className={cn("w-3.5 h-3.5 transform transition-transform text-zinc-400", showDetails && "rotate-90")} />
                    </button>
                    <button onClick={() => handleDownloadInvoice(order)} className="p-2 bg-zinc-900 hover:bg-zinc-850 border border-zinc-850 rounded-xl text-zinc-400 hover:text-white transition-all flex items-center justify-center" title="Download invoice"><Receipt className="w-4 h-4" /></button>
                  </div>

                  {showDetails && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="border-t border-zinc-900/50 pt-4 mt-1.5 space-y-4 overflow-hidden">
                      {['cancelled', 'disputed'].includes(order.status) && (
                        <div className="p-3 bg-red-950/15 border border-red-950/20 rounded-2xl flex gap-2 text-[11px] text-red-300">
                          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                          <p>{order.status === 'cancelled' ? 'Order cancelled. Refund processed.' : `Dispute: ${order.disputeNotes}`}</p>
                        </div>
                      )}
                      {!['cancelled', 'refunded'].includes(order.status) && (
                        <div className="relative pl-6 space-y-4 py-2 border-l border-zinc-900 ml-3 text-left">
                          {timelineStages.map(stg => {
                            const completed = currentStageIdx >= stg.index;
                            const timestamp = order.statusTimestamps?.[stg.key];
                            return (
                              <div key={stg.id} className="relative text-[11px]">
                                <div className={cn("absolute -left-[30px] top-0.5 w-[11px] h-[11px] rounded-full border-2 transition-all", completed ? "bg-purple-500 border-purple-500" : "bg-black border-zinc-850")} />
                                <div className="flex flex-col text-left">
                                  <div className="flex items-center justify-between">
                                    <span className={cn("font-bold text-xs uppercase tracking-wider", completed ? "text-purple-400" : "text-zinc-700")}>{stg.title}</span>
                                    {timestamp ? <span className="text-[10px] text-zinc-500 font-mono">{formatTimeText(timestamp)}</span> : <span className="text-[9px] text-zinc-700 italic">Expected</span>}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                      <div className="flex flex-wrap gap-2 pt-2 border-t border-zinc-900/40">
                        {['pending', 'accepted'].includes(order.status) && <button onClick={() => handleCancelOrder(order)} className="px-3.5 py-2 bg-red-950/20 border border-red-950/40 text-[10px] font-black text-red-400 uppercase tracking-wider rounded-xl hover:bg-red-900 hover:text-white transition-all flex items-center gap-1"><X className="w-3.5 h-3.5" /><span>Cancel Order</span></button>}
                        {order.status === 'delivered' && (
                          <>
                            <button onClick={() => { setActiveDisputeOrder(order); setDisputeType('return'); }} className="px-3 py-2 bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 text-[10px] font-black text-zinc-300 uppercase tracking-wider rounded-xl transition-colors">Return</button>
                            <button onClick={() => { setActiveDisputeOrder(order); setDisputeType('exchange'); }} className="px-3 py-2 bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 text-[10px] font-black text-zinc-300 uppercase tracking-wider rounded-xl transition-colors">Exchange</button>
                          </>
                        )}
                        <button onClick={() => handleReorder(item, order.sellerId, order.sellerName)} className="px-3.5 py-2 bg-purple-650/10 border border-purple-500/25 text-[10px] text-white hover:bg-purple-600 font-extrabold uppercase tracking-wider rounded-xl transition-colors ml-auto flex items-center gap-1"><RefreshCw className="w-3.5 h-3.5" /><span>Reorder</span></button>
                      </div>
                    </motion.div>
                  )}
                </div>
              );
            })}
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
};

export default OrdersPage;
