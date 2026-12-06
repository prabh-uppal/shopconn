import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, Truck, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import { getOrders, updateOrder, addNotification } from '../lib/store';

const AdminLogistics: React.FC = () => {
  const { user } = useAuth();
  const [adminCourierPartner, setAdminCourierPartner] = useState('Delhivery Logistics');
  const [adminTrackingId, setAdminTrackingId] = useState('');
  const [tick, setTick] = useState(0);

  const allOrders = getOrders().sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const handleAdminAssignPickup = (orderId: string, partner: string, trkId: string, buyerId: string) => {
    const tracking = trkId.trim() || `HS-AWB-${Math.floor(100000 + Math.random() * 900000)}`;
    const order = allOrders.find(o => o.id === orderId);
    if (!order) return;
    updateOrder(orderId, { status: 'pickup_assigned', deliveryPartner: partner, trackingId: tracking, statusTimestamps: { ...order.statusTimestamps, pickupAssignedAt: new Date().toISOString() } });
    addNotification({ userId: buyerId, type: 'order', message: `Carrier (${partner}) with AWB: ${tracking} assigned to your order.`, senderName: 'shopconn logistics', senderPhoto: '', read: false });
    setAdminTrackingId('');
    setTick(t => t + 1);
    alert('Courier Pickup assigned!');
  };

  const handleAdminOutForDelivery = (orderId: string, buyerId: string) => {
    const order = allOrders.find(o => o.id === orderId);
    if (!order) return;
    updateOrder(orderId, { status: 'out_for_delivery', statusTimestamps: { ...order.statusTimestamps, outForDeliveryAt: new Date().toISOString() } });
    addNotification({ userId: buyerId, type: 'order', message: 'Your shopconn package is out for delivery!', senderName: 'shopconn logistics', senderPhoto: '', read: false });
    setTick(t => t + 1);
  };

  const handleAdminMarkDelivered = (orderId: string, buyerId: string) => {
    const order = allOrders.find(o => o.id === orderId);
    if (!order) return;
    updateOrder(orderId, { status: 'delivered', paymentStatus: 'SETTLED_TO_SELLER', statusTimestamps: { ...order.statusTimestamps, deliveredAt: new Date().toISOString() } });
    addNotification({ userId: buyerId, type: 'order', message: 'Your shopconn package has been delivered!', senderName: 'shopconn logistics', senderPhoto: '', read: false });
    setTick(t => t + 1);
  };

  if (!user || user.isLocalGuest) return null;

  return (
    <div className="space-y-4 text-left mt-6 pt-6 border-t border-zinc-900">
      <div className="bg-purple-950/15 border border-purple-900/10 p-4 rounded-2xl text-left text-xs text-purple-300 font-sans">
        <p className="font-extrabold uppercase tracking-wide">Admin Logistics Coordination Desk</p>
        <p className="text-zinc-500 mt-1">Assign AWB codes, dispatch carriers, and complete deliveries.</p>
      </div>

      {allOrders.length === 0 ? (
        <div className="bg-zinc-950 border border-zinc-900 rounded-[2rem] p-10 text-center flex flex-col items-center justify-center">
          <Shield className="w-10 h-10 text-zinc-700 mb-4" />
          <h3 className="text-sm font-bold text-white mb-1">No orders yet</h3>
          <p className="text-xs text-zinc-500 max-w-[240px] leading-relaxed">Place a test order from the marketplace to seed records.</p>
        </div>
      ) : (
        allOrders.map(order => {
          const item = order.items?.[0];
          if (!item) return null;
          return (
            <div key={order.id} className="bg-zinc-950 border border-zinc-900 rounded-[2rem] p-5 space-y-4 text-left font-sans">
              <div className="flex items-center justify-between border-b border-zinc-900 pb-2.5 text-[11px]">
                <div>
                  <span className="font-bold text-zinc-300 block font-mono">UID: {order.id.toUpperCase().slice(0, 16)}</span>
                  <span className="text-[9px] text-purple-400 font-bold uppercase block mt-1 tracking-wider">Seller: {order.sellerId.slice(0, 10)} • Buyer: {order.buyerId.slice(0, 10)}</span>
                </div>
                <span className="text-[9px] font-extrabold uppercase text-purple-400 bg-purple-950/25 border border-purple-900/25 px-2 py-0.5 rounded font-mono">{order.status.toUpperCase()}</span>
              </div>

              <div className="flex gap-4">
                {item.imageUrl && <img src={item.imageUrl} alt="" className="w-10 h-10 rounded-lg object-cover bg-zinc-900 border border-zinc-800" />}
                <div className="text-xs">
                  <h4 className="text-white font-extrabold truncate w-[240px]">{item.title}</h4>
                  <p className="text-zinc-500 font-bold mt-1">₹{order.totalAmount} • Qty {item.quantity}</p>
                </div>
              </div>

              <div className="p-3 bg-zinc-900/25 border border-zinc-900 rounded-xl text-[11px] text-zinc-400">
                <p className="text-zinc-300 font-semibold">{order.deliveryAddress?.fullName}</p>
                <p>{order.deliveryAddress?.street}, {order.deliveryAddress?.city} - {order.deliveryAddress?.zipCode}</p>
              </div>

              <div className="pt-2 border-t border-zinc-900/40">
                <span className="block text-[9px] font-black uppercase text-zinc-600 tracking-wider mb-2">Dispatcher Control</span>

                {['packed', 'ready_for_pickup', 'accepted'].includes(order.status) && (
                  <div className="space-y-3 bg-zinc-900/40 p-3 rounded-xl border border-zinc-800">
                    <span className="block text-[8px] font-black uppercase tracking-widest text-purple-400">Assign Carrier Courier</span>
                    <div className="grid grid-cols-2 gap-2">
                      <select value={adminCourierPartner} onChange={e => setAdminCourierPartner(e.target.value)} className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-2 text-white text-xs focus:outline-none">
                        <option>Delhivery Logistics</option>
                        <option>FedEx Express India</option>
                        <option>Blue Dart Express</option>
                        <option>DTDC India Express</option>
                        <option>Speed Post India</option>
                      </select>
                      <input type="text" placeholder="AWB Number" value={adminTrackingId} onChange={e => setAdminTrackingId(e.target.value)} className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-2 text-white text-xs font-mono focus:outline-none placeholder:text-zinc-700" />
                    </div>
                    <button onClick={() => handleAdminAssignPickup(order.id, adminCourierPartner, adminTrackingId, order.buyerId)} className="w-full py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-[10px] font-black uppercase tracking-widest transition-colors flex items-center justify-center gap-1.5 cursor-pointer">
                      <Truck className="w-3.5 h-3.5" /><span>Assign AWB & Tracking</span>
                    </button>
                  </div>
                )}

                {order.status === 'pickup_assigned' && (
                  <div className="p-3 bg-zinc-900/10 border border-zinc-900 rounded-xl space-y-2">
                    <div className="text-[10px] text-zinc-400 font-bold">📦 {order.deliveryPartner} (AWB: <span className="text-purple-400 font-mono">{order.trackingId}</span>)</div>
                    <button onClick={() => handleAdminOutForDelivery(order.id, order.buyerId)} className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-[10px] font-black uppercase tracking-wider cursor-pointer">Mark Out For Delivery</button>
                  </div>
                )}

                {order.status === 'out_for_delivery' && (
                  <div className="p-3 bg-zinc-900/10 border border-zinc-900 rounded-xl space-y-2">
                    <div className="text-[10px] text-zinc-400 font-bold flex items-center gap-1"><Truck className="w-3.5 h-3.5 text-purple-400 animate-bounce" /><span>Out for delivery with {order.deliveryPartner}</span></div>
                    <button onClick={() => handleAdminMarkDelivered(order.id, order.buyerId)} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[10px] font-black uppercase tracking-wider cursor-pointer">Mark Delivered</button>
                  </div>
                )}

                {order.status === 'pending' && <p className="text-[10px] text-zinc-500 italic">⌛ Awaiting seller acceptance.</p>}
                {order.status === 'delivered' && <div className="p-2.5 bg-emerald-950/10 border border-emerald-900/25 rounded-xl text-[10px] text-emerald-400 font-black uppercase flex items-center gap-1"><CheckCircle2 className="w-4 h-4" /><span>Delivered. Escrow settled.</span></div>}
                {order.status === 'cancelled' && <p className="text-[10px] text-red-400 italic">Cancelled. Refunded.</p>}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
};

export default AdminLogistics;
