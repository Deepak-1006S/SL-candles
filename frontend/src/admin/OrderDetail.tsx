import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { adminFetchOrder, adminUpdateOrderStatus } from '../api/admin';
import type { Order, OrderStatus } from '../types';
import { useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import { ApiError } from '../api/client';
import { formatCurrency, formatDateTime } from '../utils/format';
import OrderStatusBadge from '../components/OrderStatusBadge';
import Spinner from '../components/Spinner';

const STATUS_FLOW: OrderStatus[] = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered'];

export default function AdminOrderDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { settings } = useSettings();
  const { showToast } = useToast();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [note, setNote] = useState('');

  const load = () => {
    if (!id) return;
    setLoading(true);
    adminFetchOrder(id)
      .then((res) => setOrder(res.order))
      .catch(() => {
        showToast('Order not found.', 'error');
        navigate('/admin/orders');
      })
      .finally(() => setLoading(false));
  };

  useEffect(load, [id]);

  const handleStatusChange = async (status: OrderStatus) => {
    if (!id) return;
    setUpdating(true);
    try {
      const res = await adminUpdateOrderStatus(id, status, note.trim() || undefined);
      setOrder(res.order);
      setNote('');
      showToast(`Order status updated to ${status}.`, 'success');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to update order status.', 'error');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  if (!order) return null;

  const currentIndex = STATUS_FLOW.indexOf(order.status);
  const nextStatus = currentIndex >= 0 && currentIndex < STATUS_FLOW.length - 1 ? STATUS_FLOW[currentIndex + 1] : null;
  const canCancel = order.status !== 'Delivered' && order.status !== 'Cancelled';

  return (
    <div className="mx-auto max-w-4xl">
      <Link to="/admin/orders" className="mb-4 inline-flex items-center gap-1.5 text-sm text-brown-500 hover:text-gold-600">
        <ArrowLeft className="h-4 w-4" /> Back to Orders
      </Link>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-brown-800 sm:text-3xl">{order.orderNumber}</h1>
          <p className="text-sm text-brown-500">Placed on {formatDateTime(order.createdAt)}</p>
        </div>
        <OrderStatusBadge status={order.status} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="card p-6">
            <h2 className="mb-4 font-display text-lg font-semibold text-brown-800">Items</h2>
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

          <div className="card p-6">
            <h2 className="mb-4 font-display text-lg font-semibold text-brown-800">Customer Information</h2>
            <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-brown-500">Name</dt>
                <dd className="font-medium text-brown-800">{order.customer.name}</dd>
              </div>
              <div>
                <dt className="text-brown-500">Phone</dt>
                <dd className="font-medium text-brown-800">{order.customer.phone}</dd>
              </div>
              {order.customer.email && (
                <div>
                  <dt className="text-brown-500">Email</dt>
                  <dd className="font-medium text-brown-800">{order.customer.email}</dd>
                </div>
              )}
              <div>
                <dt className="text-brown-500">Payment Method</dt>
                <dd className="font-medium text-brown-800">{order.paymentMethod}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-brown-500">Delivery Address</dt>
                <dd className="font-medium text-brown-800">
                  {order.customer.address.line1}
                  {order.customer.address.line2 && <>, {order.customer.address.line2}</>}, {order.customer.address.city},{' '}
                  {order.customer.address.state} - {order.customer.address.pincode}
                </dd>
              </div>
            </dl>
          </div>

          <div className="card p-6">
            <h2 className="mb-4 font-display text-lg font-semibold text-brown-800">Status History</h2>
            <ul className="space-y-2">
              {order.statusHistory.map((h, i) => (
                <li key={i} className="flex items-start justify-between gap-3 text-sm">
                  <div>
                    <OrderStatusBadge status={h.status} />
                    {h.note && <p className="mt-1 text-xs text-brown-500">{h.note}</p>}
                  </div>
                  <span className="whitespace-nowrap text-xs text-brown-400">{formatDateTime(h.changedAt)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="card h-fit space-y-4 p-6">
          <h2 className="font-display text-lg font-semibold text-brown-800">Update Status</h2>
          <div>
            <label className="label-field">Note (optional)</label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="input-field"
              placeholder="Add a note for this status change"
            />
          </div>

          {order.status === 'Cancelled' ? (
            <p className="text-sm text-brown-500">This order has been cancelled.</p>
          ) : order.status === 'Delivered' ? (
            <p className="text-sm text-green-700">This order has been delivered.</p>
          ) : (
            <div className="space-y-2">
              {nextStatus && (
                <button
                  type="button"
                  disabled={updating}
                  onClick={() => handleStatusChange(nextStatus)}
                  className="btn-primary w-full"
                >
                  {updating ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Mark as {nextStatus}
                </button>
              )}
              <div>
                <label className="label-field mt-2">Or set status directly</label>
                <select
                  value=""
                  disabled={updating}
                  onChange={(e) => e.target.value && handleStatusChange(e.target.value as OrderStatus)}
                  className="input-field"
                >
                  <option value="">Select status...</option>
                  {STATUS_FLOW.map((s) => (
                    <option key={s} value={s} disabled={s === order.status}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              {canCancel && (
                <button
                  type="button"
                  disabled={updating}
                  onClick={() => {
                    if (window.confirm('Cancel this order? Stock will be restored automatically.')) {
                      handleStatusChange('Cancelled');
                    }
                  }}
                  className="btn-secondary w-full border-red-300 text-red-600 hover:bg-red-600 hover:text-white"
                >
                  Cancel Order
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
