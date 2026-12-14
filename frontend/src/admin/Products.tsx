import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Edit, Package, Plus, Search, Trash2 } from 'lucide-react';
import { adminDeleteProduct, adminFetchProducts } from '../api/admin';
import type { Product } from '../types';
import { useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency } from '../utils/format';
import { ApiError } from '../api/client';
import LazyImage from '../components/LazyImage';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';

export default function AdminProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const { settings } = useSettings();
  const { showToast } = useToast();

  const loadProducts = () => {
    setLoading(true);
    adminFetchProducts({ search: search || undefined, limit: 100 })
      .then((res) => setProducts(res.items))
      .catch(() => showToast('Failed to load products.', 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const timeout = setTimeout(loadProducts, 300);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const handleDelete = async (product: Product) => {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return;
    setDeletingId(product._id);
    try {
      await adminDeleteProduct(product._id);
      setProducts((prev) => prev.filter((p) => p._id !== product._id));
      showToast('Product deleted.', 'success');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to delete product.', 'error');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="font-display text-2xl font-semibold text-brown-800 sm:text-3xl">Products</h1>
        <Link to="/admin/products/new" className="btn-primary">
          <Plus className="h-4 w-4" /> Add New Candle
        </Link>
      </div>

      <div className="mb-4">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brown-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products..."
            className="input-field pl-9"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex min-h-[30vh] items-center justify-center">
          <Spinner className="h-8 w-8" />
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No products yet"
          description="Add your first candle to start selling."
          action={
            <Link to="/admin/products/new" className="btn-primary">
              <Plus className="h-4 w-4" /> Add New Candle
            </Link>
          }
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-beige-200 text-left text-xs uppercase tracking-wider text-brown-500">
                  <th className="px-5 py-3 font-medium">Product</th>
                  <th className="px-5 py-3 font-medium">Category</th>
                  <th className="px-5 py-3 font-medium">Price</th>
                  <th className="px-5 py-3 font-medium">Stock</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-beige-200">
                {products.map((product) => (
                  <tr key={product._id} className="hover:bg-cream-50">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-12 flex-shrink-0 overflow-hidden rounded-lg bg-beige-100">
                          <LazyImage src={product.images[0]?.url} alt={product.name} className="h-full w-full object-cover" />
                        </div>
                        <div>
                          <p className="font-medium text-brown-800">{product.name}</p>
                          <div className="flex gap-1.5">
                            {product.isFeatured && (
                              <span className="rounded bg-gold-100 px-1.5 py-0.5 text-[10px] font-medium text-gold-700">
                                Featured
                              </span>
                            )}
                            {product.isBestSeller && (
                              <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-medium text-blue-700">
                                Best Seller
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-brown-600">{product.category}</td>
                    <td className="px-5 py-3 font-medium text-brown-800">
                      {formatCurrency(product.price, settings.currency)}
                    </td>
                    <td className="px-5 py-3">
                      <span className={`font-medium ${product.stock <= product.lowStockThreshold ? 'text-orange-600' : 'text-brown-700'}`}>
                        {product.stock}
                      </span>
                      {product.stock <= product.lowStockThreshold && product.stock > 0 && (
                        <AlertTriangle className="ml-1 inline h-3.5 w-3.5 text-orange-500" />
                      )}
                    </td>
                    <td className="px-5 py-3">
                      {product.isAvailable && product.stock > 0 ? (
                        <span className="rounded-full bg-green-100 px-2.5 py-1 text-xs font-medium text-green-700">
                          In Stock
                        </span>
                      ) : (
                        <span className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-medium text-red-700">
                          {!product.isAvailable ? 'Hidden' : 'Out of Stock'}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-2">
                        <Link
                          to={`/admin/products/${product._id}/edit`}
                          className="rounded-lg p-2 text-brown-600 hover:bg-beige-100"
                          aria-label={`Edit ${product.name}`}
                        >
                          <Edit className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(product)}
                          disabled={deletingId === product._id}
                          className="rounded-lg p-2 text-red-500 hover:bg-red-50 disabled:opacity-50"
                          aria-label={`Delete ${product.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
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
