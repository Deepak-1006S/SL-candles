import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ShoppingCart } from 'lucide-react';
import { adminFetchOrders } from '../api/admin';
import type { Order, OrderStatus } from '../types';
import { useSettings } from '../context/SettingsContext';
import { formatCurrency, formatDateTime } from '../utils/format';
import OrderStatusBadge from '../components/OrderStatusBadge';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';

const STATUSES: OrderStatus[] = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

export default function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<OrderStatus | ''>('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const { settings } = useSettings();

  useEffect(() => {
    const timeout = setTimeout(() => {
      setLoading(true);
      adminFetchOrders({
        search: search || undefined,
        status: status || undefined,
        from: from || undefined,
        to: to || undefined,
        limit: 100,
      })
        .then((res) => setOrders(res.items))
        .finally(() => setLoading(false));
    }, 300);
    return () => clearTimeout(timeout);
  }, [search, status, from, to]);

  return (
    <div>
      <h1 className="mb-6 font-display text-2xl font-semibold text-brown-800 sm:text-3xl">Orders</h1>

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brown-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, phone, order ID..."
            className="input-field pl-9"
          />
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value as OrderStatus | '')} className="input-field">
          <option value="">All Statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="input-field" />
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="input-field" />
        </div>
      </div>

      {loading ? (
        <div className="flex min-h-[30vh] items-center justify-center">
          <Spinner className="h-8 w-8" />
        </div>
      ) : orders.length === 0 ? (
        <EmptyState icon={ShoppingCart} title="No orders found" description="Try adjusting your filters." />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-beige-200 text-left text-xs uppercase tracking-wider text-brown-500">
                  <th className="px-5 py-3 font-medium">Order ID</th>
                  <th className="px-5 py-3 font-medium">Customer</th>
                  <th className="px-5 py-3 font-medium">Phone</th>
                  <th className="px-5 py-3 font-medium">Items</th>
                  <th className="px-5 py-3 font-medium">Total</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-beige-200">
                {orders.map((order) => (
                  <tr key={order._id} className="cursor-pointer hover:bg-cream-50">
                    <td className="px-5 py-3">
                      <Link to={`/admin/orders/${order._id}`} className="font-mono text-xs font-medium text-gold-600 hover:underline">
                        {order.orderNumber}
                      </Link>
                    </td>
                    <td className="px-5 py-3 text-brown-700">{order.customer.name}</td>
                    <td className="px-5 py-3 text-brown-600">{order.customer.phone}</td>
                    <td className="px-5 py-3 text-brown-600">{order.items.length}</td>
                    <td className="px-5 py-3 font-medium text-brown-800">
                      {formatCurrency(order.total, settings.currency)}
                    </td>
                    <td className="px-5 py-3">
                      <OrderStatusBadge status={order.status} />
                    </td>
                    <td className="px-5 py-3 text-xs text-brown-500">{formatDateTime(order.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
