import React, { useEffect, useState } from 'react';
import { useAuth } from '../lib/AuthContext';
import { useCart } from '../lib/CartContext';
import {
  ShoppingBag,
  Package,
  Calendar,
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Receipt,
  RefreshCw,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { cn, formatCurrency } from '../lib/utils';
import { getOrders, updateOrder, Order } from '../lib/store';

const OrdersPage: React.FC = () => {
  const { user, signIn } = useAuth();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const [purchases, setPurchases] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [activeDisputeOrder, setActiveDisputeOrder] = useState<Order | null>(null);
  const [orderToCancel, setOrderToCancel] = useState<Order | null>(null);
  const [disputeType, setDisputeType] = useState<'return' | 'exchange' | 'complaint'>('return');
  const [disputeReason, setDisputeReason] = useState('');

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const reload = () => {
    if (!user || user.isLocalGuest) {
      setLoading(false);
      return;
    }
    const all = getOrders().filter((o) => o.buyerId === user.uid);
    all.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    setPurchases(all);
    setLoading(false);
  };

  useEffect(() => {
    reload();
  }, [user]);

  useEffect(() => {
    if (!activeDisputeOrder && !orderToCancel) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveDisputeOrder(null);
        setOrderToCancel(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeDisputeOrder, orderToCancel]);

  const confirmCancelOrder = () => {
    if (!orderToCancel) return;
    updateOrder(orderToCancel.id, {
      status: 'cancelled',
      statusTimestamps: { ...orderToCancel.statusTimestamps, cancelledAt: new Date().toISOString() },
      paymentStatus: 'REFUNDED',
    });
    setOrderToCancel(null);
    triggerToast('Order cancelled. Refund initiated.');
    reload();
  };

  const handleSubmitDispute = () => {
    if (!activeDisputeOrder || !disputeReason) return;
    updateOrder(activeDisputeOrder.id, {
      status: 'disputed',
      disputeNotes: `${disputeType.toUpperCase()}: ${disputeReason}`,
      statusTimestamps: {
        ...activeDisputeOrder.statusTimestamps,
        disputedAt: new Date().toISOString(),
      },
    });
    triggerToast('Claim submitted.');
    setActiveDisputeOrder(null);
    setDisputeReason('');
    reload();
  };

  const handleReorder = (item: Order['items'][0], sellerId: string, sellerName?: string) => {
    addToCart(
      {
        productId: item.productId,
        title: item.title,
        price: item.price,
        imageUrl: item.imageUrl,
        size: item.size || undefined,
        color: item.color || undefined,
        weight: item.weight || undefined,
        customization: item.customization || undefined,
        sellerId,
        sellerName,
      },
      item.quantity,
    );
    triggerToast(`Added "${item.title}" to your bag.`);
  };

  const handleDownloadInvoice = (order: Order) => {
    const w = window.open('', '_blank');
    if (!w) {
      triggerToast('Pop-ups are blocked. Allow pop-ups for this site to print your invoice.');
      return;
    }
    w.document.write(
      `<html><head><title>Invoice - ${order.id}</title></head><body style="font-family:system-ui,sans-serif;padding:40px;color:#111113"><h1 style="color:#d9384f;margin-bottom:4px">SHOPCONN</h1><h2 style="margin-top:0">Invoice: ${order.id}</h2><p style="color:#4a4a50">Date: ${new Date(order.createdAt).toLocaleDateString('en-IN')}</p><hr style="border:none;border-top:1px solid #deddd7;margin:20px 0"/><h3>Items</h3>${order.items.map((i) => `<p>${i.title} &times; ${i.quantity} — ₹${i.price * i.quantity}</p>`).join('')}<hr style="border:none;border-top:1px solid #deddd7;margin:20px 0"/><h3>Total: ₹${order.totalAmount}</h3></body></html>`,
    );
    w.document.close();
    setTimeout(() => w.print(), 500);
  };

  const formatTimeText = (iso?: string) =>
    iso
      ? new Date(iso).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }) +
        ' ' +
        new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
      : 'Pending';

  if (!user || user.isLocalGuest) {
    return (
      <div className="max-w-2xl mx-auto pb-24 bg-canvas min-h-dvh px-4 flex flex-col justify-center items-center text-center">
        <div className="w-16 h-16 rounded-full bg-accent-soft text-accent-text flex items-center justify-center mb-5">
          <ShoppingBag className="w-7 h-7" />
        </div>
        <h2 className="text-2xl font-extrabold text-ink mb-2">My Orders</h2>
        <p className="text-ink-muted text-sm max-w-[280px] mb-6">
          Sign in to view purchases and track deliveries.
        </p>
        <button
          onClick={signIn}
          className="px-6 py-2.5 bg-cta hover:bg-cta-hover text-cta-fg rounded-full text-sm font-semibold transition-colors cursor-pointer"
        >
          Sign in
        </button>
      </div>
    );
  }

  const timelineStages = [
    { id: 'placed', title: 'Order placed', key: 'placedAt', index: 0 },
    { id: 'accepted', title: 'Seller accepted', key: 'acceptedAt', index: 1 },
    { id: 'packed', title: 'Packed', key: 'packedAt', index: 2 },
    { id: 'pickup_assigned', title: 'Pickup assigned', key: 'pickupAssignedAt', index: 3 },
    { id: 'out_for_delivery', title: 'Out for delivery', key: 'outForDeliveryAt', index: 4 },
    { id: 'delivered', title: 'Delivered', key: 'deliveredAt', index: 5 },
  ];

  const getStatusIndex = (st: string) =>
    ({
      pending: 0,
      accepted: 1,
      packed: 2,
      ready_for_pickup: 2,
      pickup_assigned: 3,
      out_for_delivery: 4,
      delivered: 5,
    })[st] ?? 0;

  return (
    <div className="max-w-2xl mx-auto pb-32 bg-canvas min-h-dvh px-4 relative">
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="fixed top-16 left-4 right-4 md:left-auto md:right-4 md:max-w-sm bg-elevated border border-line p-3.5 rounded-2xl shadow-modal z-50 flex items-center gap-2.5 text-xs text-ink font-semibold"
          >
            <CheckCircle2 className="w-4 h-4 text-success-text flex-shrink-0" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {orderToCancel && (
          <div className="fixed inset-0 z-50 bg-backdrop backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="cancel-order-title"
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-elevated border border-line p-6 rounded-3xl shadow-modal w-full max-w-sm space-y-4 overscroll-contain"
            >
              <div className="flex justify-between items-center">
                <h3 id="cancel-order-title" className="text-base font-bold text-ink">
                  Cancel order?
                </h3>
                <button
                  onClick={() => setOrderToCancel(null)}
                  aria-label="Close"
                  className="p-1.5 text-ink-muted hover:text-ink bg-subtle rounded-full cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-ink-secondary leading-relaxed">
                This will cancel order <strong className="text-ink">#{orderToCancel.id.slice(0, 8)}</strong> and initiate a refund if already paid.
              </p>
              <div className="flex gap-2.5 pt-1">
                <button
                  onClick={() => setOrderToCancel(null)}
                  className="flex-1 py-2.5 bg-subtle hover:bg-muted text-ink rounded-full text-xs font-semibold cursor-pointer"
                >
                  Keep order
                </button>
                <button
                  onClick={confirmCancelOrder}
                  className="flex-1 py-2.5 bg-danger hover:bg-danger-hover text-accent-fg rounded-full text-xs font-semibold cursor-pointer"
                >
                  Yes, cancel order
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {activeDisputeOrder && (
          <div className="fixed inset-0 z-50 bg-backdrop backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="File a claim"
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-elevated border border-line p-6 rounded-3xl shadow-modal w-full max-w-sm space-y-4"
            >
              <div className="flex justify-between items-center">
                <h3 className="text-base font-bold text-ink">File a claim</h3>
                <button
                  onClick={() => setActiveDisputeOrder(null)}
                  aria-label="Close"
                  className="p-1.5 text-ink-muted hover:text-ink bg-subtle rounded-full cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex gap-1.5 p-1 bg-subtle rounded-full">
                {(['return', 'exchange', 'complaint'] as const).map((type) => (
                  <button
                    key={type}
                    onClick={() => setDisputeType(type)}
                    className={cn(
                      'flex-1 py-1.5 text-xs font-semibold capitalize rounded-full transition-colors cursor-pointer',
                      disputeType === type
                        ? 'bg-cta text-cta-fg'
                        : 'text-ink-secondary hover:text-ink',
                    )}
                  >
                    {type}
                  </button>
                ))}
              </div>
              <textarea
                placeholder="Describe your issue…"
                value={disputeReason}
                onChange={(e) => setDisputeReason(e.target.value)}
                rows={4}
                className="w-full bg-canvas border border-line rounded-2xl text-xs p-3.5 focus:outline-none focus:border-line-strong focus:ring-2 focus:ring-accent/15 text-ink placeholder:text-ink-muted resize-none"
              />
              <div className="flex gap-2.5 pt-1">
                <button
                  onClick={() => setActiveDisputeOrder(null)}
                  className="flex-1 py-2.5 bg-subtle hover:bg-muted text-ink rounded-full text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubmitDispute}
                  className="flex-1 py-2.5 bg-accent hover:bg-accent-hover text-accent-fg rounded-full text-xs font-semibold cursor-pointer"
                >
                  Submit claim
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="pt-6 pb-5 text-left">
        <h2 className="text-2xl font-extrabold text-ink tracking-tight flex items-center gap-2.5">
          <Package className="text-accent-text w-6 h-6" />
          <span>My Orders</span>
        </h2>
        <p className="text-sm text-ink-muted mt-1">Purchase history and live delivery tracking</p>
      </div>

      {loading ? (
        <div className="flex justify-center items-center h-48">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-accent border-t-transparent" />
        </div>
      ) : purchases.length === 0 ? (
        <div className="bg-surface border border-line-subtle shadow-card rounded-3xl p-10 text-center flex flex-col items-center justify-center">
          <div className="w-16 h-16 rounded-full bg-subtle flex items-center justify-center mb-4">
            <ShoppingBag className="w-7 h-7 text-ink-muted" />
          </div>
          <h3 className="text-base font-bold text-ink mb-1">No orders yet</h3>
          <p className="text-xs text-ink-muted max-w-[240px] leading-relaxed mb-5">
            Once you place an order, you can track its progress here.
          </p>
          <button
            onClick={() => navigate('/')}
            className="px-5 py-2.5 bg-cta hover:bg-cta-hover text-cta-fg text-xs font-semibold rounded-full cursor-pointer"
          >
            Start shopping
          </button>
        </div>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key="buyer-view"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            {purchases.map((order) => {
              const item = order.items?.[0];
              if (!item) return null;
              const showDetails = selectedOrderId === order.id;
              const currentStageIdx = getStatusIndex(order.status);
              const addressText = order.deliveryAddress
                ? `${order.deliveryAddress.fullName}, ${order.deliveryAddress.street}, ${order.deliveryAddress.city} - ${order.deliveryAddress.zipCode}`
                : 'N/A';
              const getHumanLabel = (st: string) =>
                st === 'pending' ? 'Order placed' : st.replace(/_/g, ' ');

              return (
                <article
                  key={order.id}
                  className="bg-surface border border-line-subtle rounded-3xl p-5 space-y-4 shadow-card hover:border-line transition-[transform,background-color,border-color,color,opacity,box-shadow] text-left"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-line-subtle pb-3">
                    <div className="space-y-1">
                      <span className="text-[11px] font-semibold text-ink bg-subtle px-2.5 py-0.5 rounded-md font-mono">
                        #{order.id.toUpperCase().slice(0, 12)}
                      </span>
                      <div className="flex items-center gap-1.5 text-[11px] text-ink-muted font-medium">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{new Date(order.createdAt).toLocaleDateString('en-IN')}</span>
                      </div>
                    </div>
                    <span
                      className={cn(
                        'text-[11px] font-semibold capitalize px-2.5 py-1 border rounded-full',
                        order.status === 'delivered' &&
                          'bg-success-soft text-success-text border-success-border',
                        order.status === 'cancelled' &&
                          'bg-danger-soft text-danger-text border-danger-border',
                        ['pending', 'accepted', 'packed', 'pickup_assigned', 'out_for_delivery'].includes(
                          order.status,
                        ) && 'bg-accent-soft text-accent-text border-accent-border',
                        ['disputed', 'returned', 'refunded'].includes(order.status) &&
                          'bg-warning-soft text-warning-text border-warning-border',
                      )}
                    >
                      {getHumanLabel(order.status)}
                    </span>
                  </div>

                  <div className="flex gap-3.5">
                    <div className="w-16 h-16 rounded-2xl overflow-hidden border border-line-subtle bg-subtle flex-shrink-0">
                      {item.imageUrl ? (
                        <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <ShoppingBag className="w-6 h-6 text-ink-muted" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0 py-0.5">
                      <h4 className="text-sm font-bold text-ink truncate">{item.title}</h4>
                      <p className="text-xs text-ink-muted mt-0.5">
                        Sold by{' '}
                        <span className="text-ink-secondary font-medium">
                          {order.sellerName || 'SHOPCONN Seller'}
                        </span>
                      </p>
                      <div className="flex items-center gap-1.5 mt-1.5 tabular-nums">
                        <span className="text-sm font-extrabold text-ink">
                          {formatCurrency(order.totalAmount)}
                        </span>
                        <span className="text-xs text-ink-muted">· Qty {item.quantity}</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-canvas border border-line-subtle p-3 rounded-xl flex justify-between items-start gap-4 text-xs">
                    <span className="font-semibold text-ink-muted flex-shrink-0">Deliver to</span>
                    <span className="text-ink-secondary text-right leading-snug">{addressText}</span>
                  </div>

                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={() => setSelectedOrderId(showDetails ? null : order.id)}
                      className="flex-1 py-2.5 bg-subtle hover:bg-muted rounded-full text-center text-xs font-semibold text-ink transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span>{showDetails ? 'Hide tracking' : 'Track order'}</span>
                      <ChevronRight
                        className={cn(
                          'w-3.5 h-3.5 transform transition-transform text-ink-muted',
                          showDetails && 'rotate-90',
                        )}
                      />
                    </button>
                    <button
                      onClick={() => handleDownloadInvoice(order)}
                      className="p-2.5 bg-subtle hover:bg-muted rounded-full text-ink-secondary hover:text-ink transition-colors flex items-center justify-center cursor-pointer"
                      title="Download invoice"
                      aria-label="Download invoice"
                    >
                      <Receipt className="w-4 h-4" />
                    </button>
                  </div>

                  {showDetails && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="border-t border-line-subtle pt-4 space-y-4 overflow-hidden"
                    >
                      {['cancelled', 'disputed'].includes(order.status) && (
                        <div className="p-3 bg-danger-soft border border-danger-border rounded-2xl flex gap-2 text-xs text-danger-text">
                          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                          <p>
                            {order.status === 'cancelled'
                              ? 'Order cancelled. Refund processed.'
                              : `Dispute: ${order.disputeNotes}`}
                          </p>
                        </div>
                      )}

                      {!['cancelled', 'refunded'].includes(order.status) && (
                        <div className="relative pl-6 space-y-4 py-1 border-l-2 border-line ml-3 text-left">
                          {timelineStages.map((stg) => {
                            const completed = currentStageIdx >= stg.index;
                            const timestamp = order.statusTimestamps?.[stg.key];
                            return (
                              <div key={stg.id} className="relative text-xs">
                                <div
                                  className={cn(
                                    'absolute -left-[31px] top-0.5 w-3 h-3 rounded-full border-2 transition-[transform,background-color,border-color,color,opacity,box-shadow]',
                                    completed
                                      ? 'bg-accent border-accent'
                                      : 'bg-surface border-line-strong',
                                  )}
                                />
                                <div className="flex items-center justify-between gap-2">
                                  <span
                                    className={cn(
                                      'font-semibold',
                                      completed ? 'text-ink' : 'text-ink-muted',
                                    )}
                                  >
                                    {stg.title}
                                  </span>
                                  {timestamp ? (
                                    <span className="text-[11px] text-ink-muted tabular-nums">
                                      {formatTimeText(timestamp)}
                                    </span>
                                  ) : (
                                    <span className="text-[11px] text-ink-muted italic">Pending</span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2 pt-2 border-t border-line-subtle">
                        {['pending', 'accepted'].includes(order.status) && (
                          <button
                            onClick={() => setOrderToCancel(order)}
                            className="px-3.5 py-2 bg-danger-soft border border-danger-border text-xs font-semibold text-danger-text rounded-full hover:bg-danger hover:text-accent-fg transition-colors flex items-center gap-1 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Cancel order</span>
                          </button>
                        )}
                        {order.status === 'delivered' && (
                          <>
                            <button
                              onClick={() => {
                                setActiveDisputeOrder(order);
                                setDisputeType('return');
                              }}
                              className="px-3.5 py-2 bg-subtle hover:bg-muted border border-line text-xs font-semibold text-ink rounded-full transition-colors cursor-pointer"
                            >
                              Return
                            </button>
                            <button
                              onClick={() => {
                                setActiveDisputeOrder(order);
                                setDisputeType('exchange');
                              }}
                              className="px-3.5 py-2 bg-subtle hover:bg-muted border border-line text-xs font-semibold text-ink rounded-full transition-colors cursor-pointer"
                            >
                              Exchange
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => handleReorder(item, order.sellerId, order.sellerName)}
                          className="px-4 py-2 bg-cta hover:bg-cta-hover text-cta-fg text-xs font-semibold rounded-full transition-colors ml-auto flex items-center gap-1.5 cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Buy again</span>
                        </button>
                      </div>
                    </motion.div>
                  )}
                </article>
              );
            })}
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
};

export default OrdersPage;
