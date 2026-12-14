import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2, Copy } from 'lucide-react';
import type { Order } from '../types';
import { trackOrder } from '../api/orders';
import { useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDateTime } from '../utils/format';
import OrderStatusBadge from '../components/OrderStatusBadge';
import OrderProgress from '../components/OrderProgress';
import Seo from '../components/Seo';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';

export default function OrderConfirmation() {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const location = useLocation();
  const { settings } = useSettings();
  const { showToast } = useToast();

  const stateOrder = (location.state as { order?: Order; phone?: string } | null)?.order;
  const statePhone = (location.state as { order?: Order; phone?: string } | null)?.phone;

  const [order, setOrder] = useState<Order | null>(stateOrder || null);
  const [loading, setLoading] = useState(!stateOrder);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (stateOrder || !orderNumber || !statePhone) {
      setLoading(false);
      return;
    }
    trackOrder(orderNumber, statePhone)
      .then((res) => setOrder(res.order))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [orderNumber, statePhone, stateOrder]);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20">
        <EmptyState
          title="Order details unavailable"
          description="We couldn't load this order automatically. You can look it up using the order tracking page with your order ID and phone number."
          action={
            <Link to="/track-order" className="btn-primary">
              Track My Order
            </Link>
          }
        />
      </div>
    );
  }

  const copyOrderNumber = () => {
    navigator.clipboard?.writeText(order.orderNumber);
    showToast('Order ID copied to clipboard.', 'success');
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <Seo title="Order Confirmed" />

      <div className="mb-8 text-center">
        <CheckCircle2 className="mx-auto mb-3 h-14 w-14 text-green-500" />
        <h1 className="font-display text-3xl font-semibold text-brown-800">Thank You, {order.customer.name}!</h1>
        <p className="mt-2 text-brown-600">Your order has been placed successfully.</p>
      </div>

      <div className="card mb-6 p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-sm text-brown-500">Order ID:</span>
            <span className="font-mono font-semibold text-brown-800">{order.orderNumber}</span>
            <button type="button" onClick={copyOrderNumber} aria-label="Copy order ID" className="text-brown-400 hover:text-gold-600">
              <Copy className="h-4 w-4" />
            </button>
          </div>
          <OrderStatusBadge status={order.status} />
        </div>

        <OrderProgress status={order.status} />

        <div className="mt-6 border-t border-beige-200 pt-5">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-brown-700">Items Ordered</h2>
          <ul className="divide-y divide-beige-200">
            {order.items.map((item, i) => (
              <li key={i} className="flex justify-between py-2.5 text-sm">
                <span className="text-brown-600">
                  {item.nameSnapshot} <span className="text-brown-400">&times;{item.quantity}</span>
                </span>
                <span className="font-medium text-brown-800">
                  {formatCurrency(item.lineTotal, settings.currency)}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-3 space-y-1.5 border-t border-beige-200 pt-3 text-sm">
            <div className="flex justify-between text-brown-600">
              <span>Subtotal</span>
              <span>{formatCurrency(order.subtotal, settings.currency)}</span>
            </div>
            <div className="flex justify-between text-brown-600">
              <span>Shipping</span>
              <span>{order.shippingCharge === 0 ? 'Free' : formatCurrency(order.shippingCharge, settings.currency)}</span>
            </div>
            <div className="flex justify-between text-base font-semibold text-brown-800">
              <span>Total</span>
              <span>{formatCurrency(order.total, settings.currency)}</span>
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 border-t border-beige-200 pt-5 sm:grid-cols-2">
          <div>
            <h3 className="mb-1 text-sm font-semibold uppercase tracking-wider text-brown-700">Delivery Address</h3>
            <p className="text-sm text-brown-600">
              {order.customer.name}
              <br />
              {order.customer.address.line1}
              {order.customer.address.line2 && <>, {order.customer.address.line2}</>}
              <br />
              {order.customer.address.city}, {order.customer.address.state} - {order.customer.address.pincode}
              <br />
              {order.customer.phone}
            </p>
          </div>
          <div>
            <h3 className="mb-1 text-sm font-semibold uppercase tracking-wider text-brown-700">Payment</h3>
            <p className="text-sm text-brown-600">{order.paymentMethod}</p>
            <p className="text-xs text-brown-500">
              Placed on {formatDateTime(order.createdAt)}
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Link to="/shop" className="btn-secondary flex-1 text-center">
          Continue Shopping
        </Link>
        <Link to="/track-order" className="btn-primary flex-1 text-center">
          Track This Order
        </Link>
      </div>
    </div>
  );
}
