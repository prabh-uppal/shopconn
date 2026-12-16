import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { CheckCircle2, ArrowRight, ShieldCheck, MapPin } from 'lucide-react';
import { motion } from 'framer-motion';
import { getOrders } from '../lib/store';
import { formatCurrency } from '../lib/utils';

export const OrderConfirmationPage: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const [orderData, setOrderData] = useState<ReturnType<typeof getOrders>[number] | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!orderId) return;

    const order = getOrders().find((o) => o.id === orderId);
    setOrderData(order || null);
    setLoading(false);
  }, [orderId]);

  return (
    <div className="max-w-2xl mx-auto pb-24 bg-black min-h-screen px-4 flex flex-col justify-center items-center">
      {/* Success Celebration Checkmark Banner */}
      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', damping: 15, stiffness: 100 }}
        className="w-20 h-20 bg-purple-900/10 border-2 border-purple-500 rounded-3xl flex items-center justify-center mb-6 shadow-2xl shadow-purple-950/40 relative"
      >
        <CheckCircle2 className="w-10 h-10 text-purple-400 fill-purple-950/20" />
        <motion.div
          animate={{ scale: [1, 1.15, 1] }}
          transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
          className="absolute inset-0 rounded-3xl border border-purple-500/20 pointer-events-none"
        />
      </motion.div>

      <motion.h2
        initial={{ y: 15, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.15 }}
        className="text-2xl font-black text-white tracking-tight leading-none mb-3 text-center"
      >
        Order Confirmed!
      </motion.h2>

      <motion.p
        initial={{ y: 15, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="text-zinc-400 text-xs text-center max-w-sm mb-8 leading-relaxed font-semibold uppercase tracking-wider"
      >
        Your payout is locked in local escrow. The seller has been notified to pick, pack, and
        prepare shipment!
      </motion.p>

      {/* Info Card displays */}
      {!loading && orderData && (
        <motion.div
          initial={{ y: 25, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="w-full bg-zinc-950 border border-zinc-900 rounded-[2rem] p-5 mb-8 space-y-4 max-w-md"
        >
          <div className="flex justify-between items-center pb-3 border-b border-zinc-900 text-xs">
            <span className="text-zinc-500 font-bold uppercase tracking-wider">
              Transaction Code
            </span>
            <span className="text-purple-400 font-mono font-bold uppercase select-all bg-zinc-900 px-2 py-0.5 rounded-md">
              {orderData.id.replace('order_', '#HS-')}
            </span>
          </div>

          <div className="flex gap-4 items-start text-left text-xs leading-relaxed">
            <MapPin className="w-4 h-4 text-zinc-500 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-zinc-500 font-bold uppercase tracking-widest text-[9px]">
                Delivering To
              </p>
              <h4 className="font-bold text-white mt-1">{orderData.deliveryAddress?.fullName}</h4>
              <p className="text-zinc-400 text-[11px] mt-0.5">
                {orderData.deliveryAddress?.street}
              </p>
              <p className="text-zinc-500 text-[10px] uppercase font-bold mt-0.5">
                {orderData.deliveryAddress?.city} • {orderData.deliveryAddress?.zipCode}
              </p>
            </div>
          </div>

          <div className="flex justify-between items-center pt-3 border-t border-zinc-900 text-xs">
            <span className="text-zinc-500 font-bold uppercase tracking-wider">Amount Paid</span>
            <span className="text-white font-black text-sm">
              {formatCurrency(orderData.totalAmount)}
            </span>
          </div>
        </motion.div>
      )}

      {/* Action triggers */}
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="flex flex-col gap-3 w-full max-w-xs"
      >
        <Link
          to="/orders"
          className="w-full py-3.5 bg-purple-600 hover:bg-purple-700 text-white rounded-2xl text-xs font-black uppercase tracking-wider text-center flex items-center justify-center gap-2 shadow-lg shadow-purple-900/10 transition-colors"
        >
          <span>Track Order Progress</span>
          <ArrowRight className="w-4 h-4" />
        </Link>

        <Link
          to="/"
          className="w-full py-3.5 bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 text-zinc-400 hover:text-white rounded-2xl text-xs font-black uppercase tracking-wider text-center transition-colors"
        >
          Keep Browsing
        </Link>
      </motion.div>

      {/* Trust Signer */}
      <div className="flex items-center gap-1.5 mt-10 text-[10px] text-zinc-650 font-bold uppercase tracking-wide">
        <ShieldCheck className="w-4 h-4 text-emerald-500" />
        <span>100% Secure Escrow Checkout Protection</span>
      </div>
    </div>
  );
};
