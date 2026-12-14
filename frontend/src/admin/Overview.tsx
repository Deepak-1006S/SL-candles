import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  Clock,
  Package,
  ShoppingCart,
  XCircle,
} from 'lucide-react';
import { fetchDashboardOverview } from '../api/admin';
import type { DashboardOverview } from '../types';
import { formatCurrency, formatDateTime } from '../utils/format';
import { useSettings } from '../context/SettingsContext';
import OrderStatusBadge from '../components/OrderStatusBadge';
import Spinner from '../components/Spinner';

const STAT_CARDS = (data: DashboardOverview, currency: string) => [
  {
    label: 'Total Revenue',
    value: formatCurrency(data.totalRevenue, currency),
    icon: Banknote,
    color: 'bg-green-100 text-green-700',
  },
  {
    label: 'Total Orders',
    value: data.totalOrders.toLocaleString(),
    icon: ShoppingCart,
    color: 'bg-blue-100 text-blue-700',
  },
  {
    label: 'Pending Orders',
    value: data.pendingOrders.toLocaleString(),
    icon: Clock,
    color: 'bg-amber-100 text-amber-700',
  },
  {
    label: 'Completed Orders',
    value: data.completedOrders.toLocaleString(),
    icon: CheckCircle2,
    color: 'bg-emerald-100 text-emerald-700',
  },
  {
    label: 'Total Products',
    value: data.totalProducts.toLocaleString(),
    icon: Package,
    color: 'bg-indigo-100 text-indigo-700',
  },
  {
    label: 'Low Stock',
    value: data.lowStockProducts.toLocaleString(),
    icon: AlertTriangle,
    color: 'bg-orange-100 text-orange-700',
  },
  {
    label: 'Out of Stock',
    value: data.outOfStockProducts.toLocaleString(),
    icon: XCircle,
    color: 'bg-red-100 text-red-700',
  },
];

export default function Overview() {
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const { settings } = useSettings();

  useEffect(() => {
    fetchDashboardOverview()
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  if (!data) {
    return <p className="text-brown-500">Unable to load dashboard data.</p>;
  }

  const maxRevenue = Math.max(...data.salesByDay.map((d) => d.revenue), 1);

  return (
    <div>
      <h1 className="mb-6 font-display text-2xl font-semibold text-brown-800 sm:text-3xl">Dashboard Overview</h1>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {STAT_CARDS(data, settings.currency).map((stat) => (
          <div key={stat.label} className="card p-5">
            <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-lg ${stat.color}`}>
              <stat.icon className="h-5 w-5" />
            </div>
            <p className="text-xs text-brown-500">{stat.label}</p>
            <p className="mt-1 text-xl font-semibold text-brown-800">{stat.value}</p>
          </div>
        ))}
      </div>

      {data.salesByDay.length > 0 && (
        <div className="card mt-6 p-6">
          <h2 className="mb-4 font-display text-lg font-semibold text-brown-800">
            Sales (Last 30 Days)
          </h2>
          <div className="flex h-40 items-end gap-1 overflow-x-auto">
            {data.salesByDay.map((day) => (
              <div key={day._id} className="flex flex-1 flex-col items-center gap-1" title={`${day._id}: ${formatCurrency(day.revenue, settings.currency)}`}>
                <div
                  className="w-full min-w-[4px] rounded-t bg-gold-400 transition-all hover:bg-gold-500"
                  style={{ height: `${Math.max((day.revenue / maxRevenue) * 100, 2)}%` }}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card mt-6 overflow-hidden">
        <div className="flex items-center justify-between border-b border-beige-200 px-6 py-4">
          <h2 className="font-display text-lg font-semibold text-brown-800">Recent Orders</h2>
          <Link to="/admin/orders" className="text-sm text-gold-600 hover:underline">
            View all
          </Link>
        </div>
        {data.recentOrders.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-brown-500">No orders yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-beige-200 text-left text-xs uppercase tracking-wider text-brown-500">
                  <th className="px-6 py-3 font-medium">Order ID</th>
                  <th className="px-6 py-3 font-medium">Customer</th>
                  <th className="px-6 py-3 font-medium">Total</th>
                  <th className="px-6 py-3 font-medium">Status</th>
                  <th className="px-6 py-3 font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-beige-200">
                {data.recentOrders.map((order) => (
                  <tr key={order._id} className="hover:bg-cream-50">
                    <td className="px-6 py-3">
                      <Link to={`/admin/orders/${order._id}`} className="font-mono text-xs text-gold-600 hover:underline">
                        {order.orderNumber}
                      </Link>
                    </td>
                    <td className="px-6 py-3 text-brown-700">{order.customer.name}</td>
                    <td className="px-6 py-3 font-medium text-brown-800">
                      {formatCurrency(order.total, settings.currency)}
                    </td>
                    <td className="px-6 py-3">
                      <OrderStatusBadge status={order.status} />
                    </td>
                    <td className="px-6 py-3 text-xs text-brown-500">{formatDateTime(order.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
