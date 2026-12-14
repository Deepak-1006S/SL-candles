import { Link } from 'react-router-dom';
import type { Product } from '../types';
import { useSettings } from '../context/SettingsContext';
import { formatCurrency } from '../utils/format';
import LazyImage from './LazyImage';

export default function ProductCard({ product }: { product: Product }) {
  const { settings } = useSettings();
  const inStock = product.isAvailable && product.stock > 0;
  const lowStock = inStock && product.stock <= product.lowStockThreshold;

  return (
    <Link
      to={`/product/${product.slug}`}
      className="group card overflow-hidden transition-transform duration-300 hover:-translate-y-1 hover:shadow-soft"
    >
      <div className="relative aspect-square overflow-hidden bg-beige-100">
        <LazyImage
          src={product.images[0]?.url}
          alt={product.name}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {!inStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-brown-900/40">
            <span className="rounded-full bg-white px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-brown-800">
              Out of Stock
            </span>
          </div>
        )}
        {inStock && lowStock && (
          <span className="absolute left-3 top-3 rounded-full bg-gold-500 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-white">
            Only {product.stock} left
          </span>
        )}
        {product.isNewArrival && inStock && !lowStock && (
          <span className="absolute left-3 top-3 rounded-full bg-brown-800 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-white">
            New
          </span>
        )}
      </div>
      <div className="p-4">
        <p className="mb-1 text-xs uppercase tracking-wider text-brown-500">{product.category}</p>
        <h3 className="mb-1.5 font-display text-lg font-semibold leading-snug text-brown-800 line-clamp-1">
          {product.name}
        </h3>
        <div className="flex items-center gap-2">
          <span className="text-base font-semibold text-brown-800">
            {formatCurrency(product.price, settings.currency)}
          </span>
          {product.compareAtPrice && product.compareAtPrice > product.price && (
            <span className="text-sm text-brown-400 line-through">
              {formatCurrency(product.compareAtPrice, settings.currency)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
