import React, { useState } from 'react';
import { Shield, Truck, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import { getOrders, updateOrder, addNotification } from '../lib/store';

const AdminLogistics: React.FC = () => {
  const { user } = useAuth();
  const [adminCourierPartner, setAdminCourierPartner] = useState('Delhivery Logistics');
  const [adminTrackingId, setAdminTrackingId] = useState('');
  const [, setTick] = useState(0);

  const allOrders = getOrders().sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  const handleAdminAssignPickup = (
    orderId: string,
    partner: string,
    trkId: string,
    buyerId: string,
  ) => {
    const tracking = trkId.trim() || `HS-AWB-${Math.floor(100000 + Math.random() * 900000)}`;
    const order = allOrders.find((o) => o.id === orderId);
    if (!order) return;
    updateOrder(orderId, {
      status: 'pickup_assigned',
      deliveryPartner: partner,
      trackingId: tracking,
      statusTimestamps: { ...order.statusTimestamps, pickupAssignedAt: new Date().toISOString() },
    });
    addNotification({
      userId: buyerId,
      type: 'order',
      message: `Carrier (${partner}) with AWB: ${tracking} assigned to your order.`,
      senderName: 'SHOPCONN logistics',
      senderPhoto: '',
      read: false,
    });
    setAdminTrackingId('');
    setTick((t) => t + 1);
    alert('Courier pickup assigned.');
  };

  const handleAdminOutForDelivery = (orderId: string, buyerId: string) => {
    const order = allOrders.find((o) => o.id === orderId);
    if (!order) return;
    updateOrder(orderId, {
      status: 'out_for_delivery',
      statusTimestamps: { ...order.statusTimestamps, outForDeliveryAt: new Date().toISOString() },
    });
    addNotification({
      userId: buyerId,
      type: 'order',
      message: 'Your SHOPCONN package is out for delivery.',
      senderName: 'SHOPCONN logistics',
      senderPhoto: '',
      read: false,
    });
    setTick((t) => t + 1);
  };

  const handleAdminMarkDelivered = (orderId: string, buyerId: string) => {
    const order = allOrders.find((o) => o.id === orderId);
    if (!order) return;
    updateOrder(orderId, {
      status: 'delivered',
      paymentStatus: 'SETTLED_TO_SELLER',
      statusTimestamps: { ...order.statusTimestamps, deliveredAt: new Date().toISOString() },
    });
    addNotification({
      userId: buyerId,
      type: 'order',
      message: 'Your SHOPCONN package has been delivered.',
      senderName: 'SHOPCONN logistics',
      senderPhoto: '',
      read: false,
    });
    setTick((t) => t + 1);
  };

  if (!user || user.isLocalGuest) return null;

  return (
    <div className="space-y-4 text-left mt-6 pt-6 border-t border-line-subtle">
      <div className="bg-accent-soft border border-accent-border p-4 rounded-2xl text-xs">
        <p className="font-bold text-accent-text">Admin logistics desk</p>
        <p className="text-ink-secondary mt-0.5">
          Assign AWB codes, dispatch carriers, and complete deliveries.
        </p>
      </div>

      {allOrders.length === 0 ? (
        <div className="bg-canvas border border-line-subtle rounded-3xl p-10 text-center flex flex-col items-center justify-center">
          <Shield className="w-9 h-9 text-ink-muted mb-3" />
          <h3 className="text-sm font-bold text-ink mb-1">No orders yet</h3>
          <p className="text-xs text-ink-muted max-w-[240px] leading-relaxed">
            Place a test order from the marketplace to seed records.
          </p>
        </div>
      ) : (
        allOrders.map((order) => {
          const item = order.items?.[0];
          if (!item) return null;
          return (
            <div
              key={order.id}
              className="bg-canvas border border-line-subtle rounded-3xl p-5 space-y-4 text-left"
            >
              <div className="flex items-center justify-between border-b border-line-subtle pb-2.5 text-xs">
                <div>
                  <span className="font-bold text-ink block font-mono">
                    {order.id.toUpperCase().slice(0, 16)}
                  </span>
                  <span className="text-[11px] text-ink-muted block mt-0.5">
                    Seller: {order.sellerId.slice(0, 10)} · Buyer: {order.buyerId.slice(0, 10)}
                  </span>
                </div>
                <span className="text-[10px] font-bold uppercase text-accent-text bg-accent-soft border border-accent-border px-2.5 py-0.5 rounded-full">
                  {order.status.replace(/_/g, ' ')}
                </span>
              </div>

              <div className="flex gap-3.5 items-center">
                {item.imageUrl && (
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-11 h-11 rounded-xl object-cover bg-subtle border border-line-subtle"
                  />
                )}
                <div className="text-xs min-w-0">
                  <h4 className="text-ink font-bold truncate">{item.title}</h4>
                  <p className="text-ink-muted font-medium mt-0.5 tabular-nums">
                    ₹{order.totalAmount} · Qty {item.quantity}
                  </p>
                </div>
              </div>

              <div className="p-3 bg-surface border border-line-subtle rounded-xl text-xs text-ink-secondary">
                <p className="text-ink font-semibold">{order.deliveryAddress?.fullName}</p>
                <p>
                  {order.deliveryAddress?.street}, {order.deliveryAddress?.city} -{' '}
                  {order.deliveryAddress?.zipCode}
                </p>
              </div>

              <div className="pt-2 border-t border-line-subtle">
                <span className="block text-[11px] font-bold text-ink-muted mb-2">
                  Dispatcher control
                </span>

                {['packed', 'ready_for_pickup', 'accepted'].includes(order.status) && (
                  <div className="space-y-3 bg-surface p-3.5 rounded-xl border border-line-subtle">
                    <span className="block text-[11px] font-semibold text-ink">Assign carrier</span>
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={adminCourierPartner}
                        onChange={(e) => setAdminCourierPartner(e.target.value)}
                        className="w-full bg-canvas border border-line rounded-lg p-2 text-ink text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
                      >
                        <option>Delhivery Logistics</option>
                        <option>FedEx Express India</option>
                        <option>Blue Dart Express</option>
                        <option>DTDC India Express</option>
                        <option>Speed Post India</option>
                      </select>
                      <input
                        type="text"
                        placeholder="AWB Number"
                        value={adminTrackingId}
                        onChange={(e) => setAdminTrackingId(e.target.value)}
                        className="w-full bg-canvas border border-line rounded-lg p-2 text-ink text-xs font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 placeholder:text-ink-muted"
                      />
                    </div>
                    <button
                      onClick={() =>
                        handleAdminAssignPickup(
                          order.id,
                          adminCourierPartner,
                          adminTrackingId,
                          order.buyerId,
                        )
                      }
                      className="w-full py-2.5 bg-cta hover:bg-cta-hover text-cta-fg rounded-full text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Truck className="w-3.5 h-3.5" />
                      <span>Assign AWB &amp; tracking</span>
                    </button>
                  </div>
                )}

                {order.status === 'pickup_assigned' && (
                  <div className="p-3 bg-surface border border-line-subtle rounded-xl space-y-2.5">
                    <div className="text-xs text-ink-secondary font-medium">
                      {order.deliveryPartner} (AWB:{' '}
                      <span className="text-ink font-mono font-semibold">{order.trackingId}</span>)
                    </div>
                    <button
                      onClick={() => handleAdminOutForDelivery(order.id, order.buyerId)}
                      className="px-4 py-2 bg-cta hover:bg-cta-hover text-cta-fg rounded-full text-xs font-semibold cursor-pointer"
                    >
                      Mark out for delivery
                    </button>
                  </div>
                )}

                {order.status === 'out_for_delivery' && (
                  <div className="p-3 bg-surface border border-line-subtle rounded-xl space-y-2.5">
                    <div className="text-xs text-ink-secondary font-medium flex items-center gap-1.5">
                      <Truck className="w-4 h-4 text-accent-text" />
                      <span>Out for delivery with {order.deliveryPartner}</span>
                    </div>
                    <button
                      onClick={() => handleAdminMarkDelivered(order.id, order.buyerId)}
                      className="px-4 py-2 bg-success hover:bg-success-hover text-accent-fg rounded-full text-xs font-semibold cursor-pointer"
                    >
                      Mark delivered
                    </button>
                  </div>
                )}

                {order.status === 'pending' && (
                  <p className="text-xs text-ink-muted italic">Awaiting seller acceptance.</p>
                )}
                {order.status === 'delivered' && (
                  <div className="p-2.5 bg-success-soft border border-success-border rounded-xl text-xs text-success-text font-semibold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Delivered · escrow settled</span>
                  </div>
                )}
                {order.status === 'cancelled' && (
                  <p className="text-xs text-danger-text italic">Cancelled and refunded.</p>
                )}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
};

export default AdminLogistics;
