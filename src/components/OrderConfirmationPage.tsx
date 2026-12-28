import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, ArrowRight, ShieldCheck, MapPin } from 'lucide-react';
import { motion } from 'framer-motion';
import { orderService } from '../api/services';
import type { OrderRecord } from '../api/types';
import { getApiErrorMessage } from '../api/utils';
import { isUuid } from '../lib/checkout';
import { getOrders } from '../lib/store';
import { formatCurrency } from '../lib/utils';

type DisplayOrder = Pick<
  OrderRecord,
  'id' | 'deliveryAddress' | 'totalAmount' | 'paymentMethod' | 'paymentStatus'
>;

export const OrderConfirmationPage: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const [orderData, setOrderData] = useState<DisplayOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadOrder = async () => {
      if (!orderId) {
        setLoading(false);
        return;
      }

      if (isUuid(orderId)) {
        try {
          const remote = await orderService.getById(orderId);
          if (active) setOrderData(remote);
        } catch (err) {
          if (active) setError(getApiErrorMessage(err, 'Could not load order details.'));
        } finally {
          if (active) setLoading(false);
        }
        return;
      }

      const local = getOrders().find((o) => o.id === orderId);
      if (active) {
        setOrderData(
          local
            ? {
                id: local.id,
                deliveryAddress: local.deliveryAddress,
                totalAmount: local.totalAmount,
                paymentMethod: local.paymentMethod,
                paymentStatus: (local.paymentStatus?.toLowerCase() as OrderRecord['paymentStatus']) || 'pending',
              }
            : null,
        );
        setLoading(false);
      }
    };

    void loadOrder();
    return () => {
      active = false;
    };
  }, [orderId]);

  return (
    <div className="max-w-2xl mx-auto pb-24 bg-canvas min-h-dvh px-4 flex flex-col justify-center items-center">
      <motion.div
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', damping: 18, stiffness: 200 }}
        className="w-20 h-20 bg-success-soft border-2 border-success-border rounded-full flex items-center justify-center mb-6 shadow-card"
      >
        <CheckCircle2 className="w-10 h-10 text-success-text" />
      </motion.div>

      <motion.h1
        initial={{ y: 12, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.12 }}
        className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight mb-2 text-center"
      >
        Order confirmed
      </motion.h1>

      <motion.p
        initial={{ y: 12, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.18 }}
        className="text-ink-secondary text-sm text-center max-w-sm mb-8 leading-relaxed"
      >
        Your order has been placed. The shop has been notified to pack and ship your items.
      </motion.p>

      {error && (
        <div
          role="alert"
          className="w-full max-w-md mb-6 rounded-2xl border border-danger-border bg-danger-soft px-4 py-3 text-xs text-danger-text flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!loading && orderData && (
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.25 }}
          className="w-full bg-surface border border-line-subtle shadow-card rounded-3xl p-5 mb-8 space-y-4 max-w-md"
        >
          <div className="flex justify-between items-center pb-3 border-b border-line-subtle text-xs">
            <span className="text-ink-muted font-semibold">Order reference</span>
            <span className="text-ink font-mono font-bold uppercase select-all bg-subtle px-2.5 py-1 rounded-md">
              {orderData.id.startsWith('order_')
                ? orderData.id.replace('order_', '#SC-')
                : `#${orderData.id.slice(0, 8)}`}
            </span>
          </div>

          <div className="flex gap-3 items-start text-left text-xs leading-relaxed">
            <MapPin className="w-4 h-4 text-accent-text mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-ink-muted font-semibold text-[11px]">Delivering to</p>
              <h2 className="font-bold text-ink mt-0.5 text-sm">
                {orderData.deliveryAddress?.fullName}
              </h2>
              <p className="text-ink-secondary mt-0.5">{orderData.deliveryAddress?.street}</p>
              <p className="text-ink-muted mt-0.5">
                {orderData.deliveryAddress?.city} · {orderData.deliveryAddress?.zipCode}
              </p>
            </div>
          </div>

          <div className="flex justify-between items-center pt-3 border-t border-line-subtle text-xs">
            <span className="text-ink-muted font-medium">Payment</span>
            <span className="font-semibold text-ink">
              {orderData.paymentMethod} ·{' '}
              <span className="capitalize text-ink-secondary">{orderData.paymentStatus}</span>
            </span>
          </div>

          <div className="flex justify-between items-center pt-3 border-t border-line-subtle text-sm tabular-nums">
            <span className="text-ink-secondary font-medium">Amount total</span>
            <span className="text-ink font-extrabold text-base">
              {formatCurrency(Number(orderData.totalAmount))}
            </span>
          </div>
        </motion.div>
      )}

      <motion.div
        initial={{ y: 16, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.32 }}
        className="flex flex-col gap-3 w-full max-w-xs"
      >
        <Link
          to="/orders"
          className="w-full py-3.5 bg-cta hover:bg-cta-hover text-cta-fg rounded-full text-sm font-semibold text-center flex items-center justify-center gap-2 shadow-card transition-colors"
        >
          <span>Track order progress</span>
          <ArrowRight className="w-4 h-4" />
        </Link>

        <Link
          to="/"
          className="w-full py-3.5 bg-surface hover:bg-subtle border border-line text-ink rounded-full text-sm font-semibold text-center transition-colors"
        >
          Continue shopping
        </Link>
      </motion.div>

      <div className="flex items-center gap-1.5 mt-10 text-xs text-ink-muted font-medium">
        <ShieldCheck className="w-4 h-4 text-success-text" />
        <span>Escrow checkout protection</span>
      </div>
    </div>
  );
};
