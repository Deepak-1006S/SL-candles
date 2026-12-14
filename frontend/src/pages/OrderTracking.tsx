import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, PackageSearch, Search } from 'lucide-react';
import type { Order } from '../types';
import { trackOrder } from '../api/orders';
import { ApiError } from '../api/client';
import { useSettings } from '../context/SettingsContext';
import { formatCurrency, formatDateTime } from '../utils/format';
import OrderStatusBadge from '../components/OrderStatusBadge';
import OrderProgress from '../components/OrderProgress';
import Seo from '../components/Seo';

export default function OrderTracking() {
  const [orderNumber, setOrderNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { settings } = useSettings();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setOrder(null);

    if (!orderNumber.trim() || !/^[6-9]\d{9}$/.test(phone.trim())) {
      setError('Please enter a valid order ID and 10-digit phone number.');
      return;
    }

    setLoading(true);
    try {
      const res = await trackOrder(orderNumber.trim(), phone.trim());
      setOrder(res.order);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 lg:px-8">
      <Seo title="Track Your Order" description="Track your SL Handmade Candles order using your order ID and phone number." />

      <div className="mb-8 text-center">
        <PackageSearch className="mx-auto mb-3 h-12 w-12 text-gold-500" />
        <h1 className="section-heading">Track Your Order</h1>
        <p className="mt-2 text-brown-600">Enter your Order ID and the phone number used at checkout.</p>
      </div>

      <form onSubmit={handleSubmit} className="card space-y-4 p-6">
        <div>
          <label className="label-field">Order ID</label>
          <input
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="e.g. SLHC-20261212-7F3K9"
            className="input-field"
          />
        </div>
        <div>
          <label className="label-field">Phone Number</label>
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
            placeholder="10-digit mobile number"
            inputMode="numeric"
            className="input-field"
          />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Searching...
            </>
          ) : (
            <>
              <Search className="h-4 w-4" /> Track Order
            </>
          )}
        </button>
      </form>

      {order && (
        <div className="card mt-6 p-6 fade-in">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono font-semibold text-brown-800">{order.orderNumber}</span>
            <OrderStatusBadge status={order.status} />
          </div>

          <OrderProgress status={order.status} />

          <div className="mt-6 border-t border-beige-200 pt-5">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-brown-700">Items</h2>
            <ul className="divide-y divide-beige-200">
              {order.items.map((item, i) => (
                <li key={i} className="flex justify-between py-2 text-sm">
                  <span className="text-brown-600">
                    {item.nameSnapshot} &times;{item.quantity}
                  </span>
                  <span className="font-medium text-brown-800">
                    {formatCurrency(item.lineTotal, settings.currency)}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex justify-between border-t border-beige-200 pt-3 text-base font-semibold text-brown-800">
              <span>Total</span>
              <span>{formatCurrency(order.total, settings.currency)}</span>
            </div>
          </div>

          <div className="mt-5 border-t border-beige-200 pt-5">
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-brown-700">Status History</h2>
            <ul className="space-y-2">
              {order.statusHistory.map((h, i) => (
                <li key={i} className="flex items-center justify-between text-sm">
                  <span className="text-brown-700">{h.status}</span>
                  <span className="text-brown-400">{formatDateTime(h.changedAt)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <p className="mt-6 text-center text-sm text-brown-500">
        Need help?{' '}
        <Link to="/about" className="text-gold-600 hover:underline">
          Contact us
        </Link>
      </p>
    </div>
  );
}
