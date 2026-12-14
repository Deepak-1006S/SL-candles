import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency } from '../utils/format';
import EmptyState from '../components/EmptyState';
import LazyImage from '../components/LazyImage';
import Seo from '../components/Seo';

export default function Cart() {
  const { items, removeItem, updateQuantity, subtotal } = useCart();
  const { settings } = useSettings();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const shipping = subtotal >= settings.freeShippingThreshold || subtotal === 0 ? 0 : settings.shippingCharge;
  const total = subtotal + shipping;

  const handleQuantityChange = (productId: string, quantity: number) => {
    const result = updateQuantity(productId, quantity);
    if (!result.ok && result.message) {
      showToast(result.message, 'error');
    }
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20">
        <Seo title="Your Cart" />
        <EmptyState
          icon={ShoppingBag}
          title="Your cart is empty"
          description="Looks like you haven't added any candles yet."
          action={
            <Link to="/shop" className="btn-primary">
              Shop Candles
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Seo title="Your Cart" />
      <h1 className="section-heading mb-8">Your Cart</h1>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {items.map((item) => (
            <div key={item.productId} className="card flex gap-4 p-4">
              <Link to={`/product/${item.slug}`} className="h-24 w-24 flex-shrink-0 overflow-hidden rounded-lg bg-beige-100 sm:h-28 sm:w-28">
                <LazyImage src={item.image} alt={item.name} className="h-full w-full object-cover" />
              </Link>
              <div className="flex flex-1 flex-col justify-between">
                <div className="flex items-start justify-between gap-2">
                  <Link to={`/product/${item.slug}`} className="font-display text-lg font-semibold text-brown-800 hover:text-gold-600">
                    {item.name}
                  </Link>
                  <button
                    type="button"
                    onClick={() => removeItem(item.productId)}
                    className="flex-shrink-0 text-brown-400 hover:text-red-600"
                    aria-label={`Remove ${item.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center rounded-full border border-beige-300">
                    <button
                      type="button"
                      onClick={() => handleQuantityChange(item.productId, item.quantity - 1)}
                      disabled={item.quantity <= 1}
                      className="flex h-9 w-9 items-center justify-center text-brown-700 hover:text-gold-600 disabled:opacity-40"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => handleQuantityChange(item.productId, item.quantity + 1)}
                      disabled={item.quantity >= item.stock}
                      className="flex h-9 w-9 items-center justify-center text-brown-700 hover:text-gold-600 disabled:opacity-40"
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <span className="font-semibold text-brown-800">
                    {formatCurrency(item.price * item.quantity, settings.currency)}
                  </span>
                </div>
                {item.quantity >= item.stock && (
                  <p className="text-xs text-gold-600">Maximum available stock reached.</p>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="card h-fit p-6">
          <h2 className="mb-4 font-display text-xl font-semibold text-brown-800">Order Summary</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-brown-600">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal, settings.currency)}</span>
            </div>
            <div className="flex justify-between text-brown-600">
              <span>Shipping</span>
              <span>{shipping === 0 ? 'Free' : formatCurrency(shipping, settings.currency)}</span>
            </div>
            {shipping > 0 && (
              <p className="text-xs text-gold-600">
                Add {formatCurrency(settings.freeShippingThreshold - subtotal, settings.currency)} more for free
                shipping.
              </p>
            )}
            <div className="mt-3 flex justify-between border-t border-beige-200 pt-3 text-base font-semibold text-brown-800">
              <span>Total</span>
              <span>{formatCurrency(total, settings.currency)}</span>
            </div>
          </div>
          <button type="button" onClick={() => navigate('/checkout')} className="btn-primary mt-6 w-full">
            Proceed to Checkout
          </button>
          <Link to="/shop" className="mt-3 block text-center text-sm text-brown-500 hover:text-gold-600">
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
