import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Banknote, Loader2, Wallet } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import { createOrder } from '../api/orders';
import { ApiError } from '../api/client';
import { formatCurrency } from '../utils/format';
import Seo from '../components/Seo';

interface FormState {
  name: string;
  phone: string;
  email: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  pincode: string;
}

const INITIAL_FORM: FormState = {
  name: '',
  phone: '',
  email: '',
  line1: '',
  line2: '',
  city: '',
  state: '',
  pincode: '',
};

export default function Checkout() {
  const { items, subtotal, clearCart } = useCart();
  const { settings } = useSettings();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [paymentMethod, setPaymentMethod] = useState<'Cash on Delivery' | 'Manual Payment'>(
    settings.codEnabled ? 'Cash on Delivery' : 'Manual Payment'
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  if (items.length === 0) {
    return <Navigate to="/cart" replace />;
  }

  const shipping = subtotal >= settings.freeShippingThreshold ? 0 : settings.shippingCharge;
  const total = subtotal + shipping;

  const handleChange = (field: keyof FormState, value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!form.name.trim()) newErrors.name = 'Name is required.';
    if (!/^[6-9]\d{9}$/.test(form.phone.trim())) newErrors.phone = 'Enter a valid 10-digit mobile number.';
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email.trim())) newErrors.email = 'Enter a valid email address.';
    if (!form.line1.trim()) newErrors.line1 = 'Address is required.';
    if (!form.city.trim()) newErrors.city = 'City is required.';
    if (!form.state.trim()) newErrors.state = 'State is required.';
    if (!/^\d{6}$/.test(form.pincode.trim())) newErrors.pincode = 'Enter a valid 6-digit pincode.';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const res = await createOrder({
        customer: {
          name: form.name.trim(),
          phone: form.phone.trim(),
          email: form.email.trim() || undefined,
          address: {
            line1: form.line1.trim(),
            line2: form.line2.trim() || undefined,
            city: form.city.trim(),
            state: form.state.trim(),
            pincode: form.pincode.trim(),
          },
        },
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        paymentMethod,
      });

      clearCart();
      navigate(`/order-confirmation/${res.order.orderNumber}`, {
        state: { phone: form.phone.trim(), order: res.order },
      });
    } catch (err) {
      if (err instanceof ApiError) {
        showToast(err.message, 'error');
      } else {
        showToast('Something went wrong placing your order. Please try again.', 'error');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Seo title="Checkout" />
      <h1 className="section-heading mb-8">Checkout</h1>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-10 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="card p-6">
            <h2 className="mb-4 font-display text-lg font-semibold text-brown-800">Contact Details</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="label-field">Full Name *</label>
                <input
                  value={form.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  className="input-field"
                  placeholder="Your full name"
                />
                {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
              </div>
              <div>
                <label className="label-field">Phone Number *</label>
                <input
                  value={form.phone}
                  onChange={(e) => handleChange('phone', e.target.value.replace(/\D/g, '').slice(0, 10))}
                  className="input-field"
                  placeholder="10-digit mobile number"
                  inputMode="numeric"
                />
                {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone}</p>}
              </div>
              <div className="sm:col-span-2">
                <label className="label-field">Email (optional)</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => handleChange('email', e.target.value)}
                  className="input-field"
                  placeholder="you@example.com"
                />
                {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
              </div>
            </div>
          </div>

          <div className="card p-6">
            <h2 className="mb-4 font-display text-lg font-semibold text-brown-800">Delivery Address</h2>
            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className="label-field">Address Line 1 *</label>
                <input
                  value={form.line1}
                  onChange={(e) => handleChange('line1', e.target.value)}
                  className="input-field"
                  placeholder="House no., street, area"
                />
                {errors.line1 && <p className="mt-1 text-xs text-red-600">{errors.line1}</p>}
              </div>
              <div>
                <label className="label-field">Address Line 2 (optional)</label>
                <input
                  value={form.line2}
                  onChange={(e) => handleChange('line2', e.target.value)}
                  className="input-field"
                  placeholder="Landmark, apartment, etc."
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="label-field">City *</label>
                  <input
                    value={form.city}
                    onChange={(e) => handleChange('city', e.target.value)}
                    className="input-field"
                  />
                  {errors.city && <p className="mt-1 text-xs text-red-600">{errors.city}</p>}
                </div>
                <div>
                  <label className="label-field">State *</label>
                  <input
                    value={form.state}
                    onChange={(e) => handleChange('state', e.target.value)}
                    className="input-field"
                  />
                  {errors.state && <p className="mt-1 text-xs text-red-600">{errors.state}</p>}
                </div>
                <div>
                  <label className="label-field">Pincode *</label>
                  <input
                    value={form.pincode}
                    onChange={(e) => handleChange('pincode', e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="input-field"
                    inputMode="numeric"
                  />
                  {errors.pincode && <p className="mt-1 text-xs text-red-600">{errors.pincode}</p>}
                </div>
              </div>
            </div>
          </div>

          <div className="card p-6">
            <h2 className="mb-4 font-display text-lg font-semibold text-brown-800">Payment Method</h2>
            <div className="space-y-3">
              {settings.codEnabled && (
                <label
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 transition-colors ${
                    paymentMethod === 'Cash on Delivery' ? 'border-gold-500 bg-cream-100' : 'border-beige-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'Cash on Delivery'}
                    onChange={() => setPaymentMethod('Cash on Delivery')}
                    className="accent-gold-500"
                  />
                  <Banknote className="h-5 w-5 text-gold-600" />
                  <div>
                    <p className="text-sm font-medium text-brown-800">Cash on Delivery</p>
                    <p className="text-xs text-brown-500">Pay with cash when your order arrives</p>
                  </div>
                </label>
              )}
              {settings.manualPaymentEnabled && (
                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 transition-colors ${
                    paymentMethod === 'Manual Payment' ? 'border-gold-500 bg-cream-100' : 'border-beige-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'Manual Payment'}
                    onChange={() => setPaymentMethod('Manual Payment')}
                    className="mt-1 accent-gold-500"
                  />
                  <Wallet className="mt-0.5 h-5 w-5 flex-shrink-0 text-gold-600" />
                  <div>
                    <p className="text-sm font-medium text-brown-800">Manual Payment (UPI / Bank Transfer)</p>
                    {settings.manualPaymentInstructions && (
                      <p className="mt-1 whitespace-pre-line text-xs text-brown-500">
                        {settings.manualPaymentInstructions}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-brown-500">
                      We&apos;ll confirm your payment manually after you place the order.
                    </p>
                  </div>
                </label>
              )}
              {!settings.codEnabled && !settings.manualPaymentEnabled && (
                <p className="text-sm text-red-600">
                  No payment methods are currently available. Please contact us directly to place an order.
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="card h-fit p-6">
          <h2 className="mb-4 font-display text-lg font-semibold text-brown-800">Order Summary</h2>
          <ul className="mb-4 max-h-64 space-y-3 overflow-y-auto pr-1">
            {items.map((item) => (
              <li key={item.productId} className="flex justify-between gap-2 text-sm">
                <span className="text-brown-600">
                  {item.name} <span className="text-brown-400">&times;{item.quantity}</span>
                </span>
                <span className="font-medium text-brown-800">
                  {formatCurrency(item.price * item.quantity, settings.currency)}
                </span>
              </li>
            ))}
          </ul>
          <div className="space-y-2 border-t border-beige-200 pt-3 text-sm">
            <div className="flex justify-between text-brown-600">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal, settings.currency)}</span>
            </div>
            <div className="flex justify-between text-brown-600">
              <span>Shipping</span>
              <span>{shipping === 0 ? 'Free' : formatCurrency(shipping, settings.currency)}</span>
            </div>
            <div className="flex justify-between border-t border-beige-200 pt-3 text-base font-semibold text-brown-800">
              <span>Total</span>
              <span>{formatCurrency(total, settings.currency)}</span>
            </div>
          </div>
          <button
            type="submit"
            disabled={submitting || (!settings.codEnabled && !settings.manualPaymentEnabled)}
            className="btn-primary mt-6 w-full"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Placing Order...
              </>
            ) : (
              'Place Order'
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
