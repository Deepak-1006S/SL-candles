import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Truck, Undo2 } from 'lucide-react';
import { fetchProductBySlug } from '../api/products';
import type { Product } from '../types';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency } from '../utils/format';
import ProductCard from '../components/ProductCard';
import LazyImage from '../components/LazyImage';
import Seo from '../components/Seo';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';

export default function ProductDetail() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const { addItem } = useCart();
  const { settings } = useSettings();
  const { showToast } = useToast();

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    setNotFound(false);
    fetchProductBySlug(slug)
      .then((res) => {
        if (!active) return;
        setProduct(res.product);
        setRelated(res.related);
        setActiveImage(0);
        setQuantity(1);
      })
      .catch(() => {
        if (active) setNotFound(true);
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20">
        <EmptyState
          title="Product not found"
          description="This candle may have been removed or the link is incorrect."
          action={
            <button type="button" onClick={() => navigate('/shop')} className="btn-primary">
              Browse All Candles
            </button>
          }
        />
      </div>
    );
  }

  const inStock = product.isAvailable && product.stock > 0;

  const handleAddToCart = () => {
    const result = addItem({
      productId: product._id,
      name: product.name,
      price: product.price,
      image: product.images[0]?.url || '',
      quantity,
      stock: product.stock,
      slug: product.slug,
    });
    if (result.ok) {
      showToast(`${product.name} added to cart.`, 'success');
    } else {
      showToast(result.message || 'Could not add to cart.', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Seo title={product.name} description={product.description.slice(0, 150)} image={product.images[0]?.url} />

      <nav className="mb-6 text-sm text-brown-500">
        <Link to="/" className="hover:text-gold-600">
          Home
        </Link>{' '}
        /{' '}
        <Link to="/shop" className="hover:text-gold-600">
          Shop
        </Link>{' '}
        / <span className="text-brown-700">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        {/* Images */}
        <div>
          <div className="aspect-square overflow-hidden rounded-xl2 bg-beige-100">
            <LazyImage
              src={product.images[activeImage]?.url}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          </div>
          {product.images.length > 1 && (
            <div className="mt-4 flex gap-3">
              {product.images.map((img, i) => (
                <button
                  key={img._id || i}
                  type="button"
                  onClick={() => setActiveImage(i)}
                  className={`h-20 w-20 overflow-hidden rounded-lg border-2 transition-colors ${
                    activeImage === i ? 'border-gold-500' : 'border-transparent'
                  }`}
                >
                  <LazyImage src={img.url} alt={`${product.name} ${i + 1}`} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div>
          <p className="mb-2 text-xs uppercase tracking-wider text-gold-600">{product.category}</p>
          <h1 className="font-display text-3xl font-semibold text-brown-800 sm:text-4xl">{product.name}</h1>

          <div className="mt-4 flex items-center gap-3">
            <span className="text-2xl font-semibold text-brown-800">
              {formatCurrency(product.price, settings.currency)}
            </span>
            {product.compareAtPrice && product.compareAtPrice > product.price && (
              <span className="text-lg text-brown-400 line-through">
                {formatCurrency(product.compareAtPrice, settings.currency)}
              </span>
            )}
          </div>

          <p className="mt-5 leading-relaxed text-brown-600">{product.description}</p>

          <dl className="mt-6 grid grid-cols-2 gap-4 border-y border-beige-200 py-5 text-sm">
            {product.fragrance && (
              <div>
                <dt className="text-brown-500">Fragrance</dt>
                <dd className="font-medium text-brown-800">{product.fragrance}</dd>
              </div>
            )}
            {product.waxType && (
              <div>
                <dt className="text-brown-500">Wax Type</dt>
                <dd className="font-medium text-brown-800">{product.waxType}</dd>
              </div>
            )}
            {product.sizeLabel && (
              <div>
                <dt className="text-brown-500">Size</dt>
                <dd className="font-medium text-brown-800">{product.sizeLabel}</dd>
              </div>
            )}
            {product.weightGrams ? (
              <div>
                <dt className="text-brown-500">Weight</dt>
                <dd className="font-medium text-brown-800">{product.weightGrams}g</dd>
              </div>
            ) : null}
            {product.burnTimeHours ? (
              <div>
                <dt className="text-brown-500">Burn Time</dt>
                <dd className="font-medium text-brown-800">~{product.burnTimeHours} hours</dd>
              </div>
            ) : null}
            <div>
              <dt className="text-brown-500">Availability</dt>
              <dd className={`font-medium ${inStock ? 'text-green-700' : 'text-red-600'}`}>
                {inStock ? `In Stock (${product.stock} left)` : 'Out of Stock'}
              </dd>
            </div>
          </dl>

          {inStock ? (
            <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="flex items-center rounded-full border border-beige-300">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="flex h-11 w-11 items-center justify-center text-brown-700 hover:text-gold-600"
                  aria-label="Decrease quantity"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-10 text-center font-medium">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  className="flex h-11 w-11 items-center justify-center text-brown-700 hover:text-gold-600"
                  aria-label="Increase quantity"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <button type="button" onClick={handleAddToCart} className="btn-primary flex-1">
                <ShoppingBag className="h-4 w-4" /> Add to Cart
              </button>
            </div>
          ) : (
            <div className="mt-6 rounded-xl border border-beige-300 bg-beige-100 px-4 py-3 text-sm text-brown-600">
              This candle is currently out of stock. Check back soon!
            </div>
          )}

          <div className="mt-6 flex flex-col gap-3 text-sm text-brown-500 sm:flex-row sm:gap-6">
            <div className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-gold-500" /> Free shipping over{' '}
              {formatCurrency(settings.freeShippingThreshold, settings.currency)}
            </div>
            <div className="flex items-center gap-2">
              <Undo2 className="h-4 w-4 text-gold-500" /> Handmade with care
            </div>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="section-heading mb-6">You May Also Like</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
