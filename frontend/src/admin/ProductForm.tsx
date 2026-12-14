import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Loader2, Plus, Trash2, Upload } from 'lucide-react';
import {
  adminAdjustStock,
  adminCreateProduct,
  adminDeleteProductImage,
  adminFetchProduct,
  adminFetchStockHistory,
  adminUpdateProduct,
  adminUploadProductImages,
  type ProductFormValues,
} from '../api/admin';
import type { InventoryTransaction, Product } from '../types';
import { useToast } from '../context/ToastContext';
import { ApiError } from '../api/client';
import { formatDateTime } from '../utils/format';
import LazyImage from '../components/LazyImage';
import Spinner from '../components/Spinner';

const CATEGORIES = [
  'Jar Candles',
  'Pillar Candles',
  'Floral Candles',
  'Decorative Candles',
  'Scented Candles',
  'Gift Sets',
  'Seasonal',
  'Other',
];

const WAX_TYPES = ['Soy Wax', 'Beeswax', 'Paraffin Wax', 'Coconut Wax', 'Soy-Coconut Blend', 'Other'];
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const EMPTY_FORM: ProductFormValues = {
  name: '',
  description: '',
  price: 0,
  compareAtPrice: null,
  category: 'Jar Candles',
  fragrance: '',
  waxType: 'Soy Wax',
  sizeLabel: '',
  weightGrams: undefined,
  burnTimeHours: undefined,
  stock: 0,
  lowStockThreshold: 5,
  isAvailable: true,
  isFeatured: false,
  isBestSeller: false,
  isNewArrival: false,
  tags: [],
};

export default function ProductForm() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [form, setForm] = useState<ProductFormValues>(EMPTY_FORM);
  const [product, setProduct] = useState<Product | null>(null);
  const [tagsInput, setTagsInput] = useState('');
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [stockDelta, setStockDelta] = useState('');
  const [stockReason, setStockReason] = useState('');
  const [adjustingStock, setAdjustingStock] = useState(false);
  const [history, setHistory] = useState<InventoryTransaction[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isEdit || !id) return;
    setLoading(true);
    adminFetchProduct(id)
      .then((res) => {
        const found = res.product;
        setProduct(found);
        setForm({
          name: found.name,
          description: found.description,
          price: found.price,
          compareAtPrice: found.compareAtPrice ?? null,
          category: found.category,
          fragrance: found.fragrance || '',
          waxType: found.waxType || 'Soy Wax',
          sizeLabel: found.sizeLabel || '',
          weightGrams: found.weightGrams,
          burnTimeHours: found.burnTimeHours,
          stock: found.stock,
          lowStockThreshold: found.lowStockThreshold,
          isAvailable: found.isAvailable,
          isFeatured: found.isFeatured,
          isBestSeller: found.isBestSeller,
          isNewArrival: found.isNewArrival,
          tags: found.tags,
        });
        setTagsInput(found.tags.join(', '));
      })
      .catch(() => {
        showToast('Product not found.', 'error');
        navigate('/admin/products');
      })
      .finally(() => setLoading(false));

    adminFetchStockHistory(id)
      .then((res) => setHistory(res.transactions))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleChange = <K extends keyof ProductFormValues>(key: K, value: ProductFormValues[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload: ProductFormValues = {
      ...form,
      tags: tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    };

    try {
      if (isEdit && id) {
        await adminUpdateProduct(id, payload);
        showToast('Product updated.', 'success');
      } else {
        const res = await adminCreateProduct(payload);
        showToast('Product created. Now add some images!', 'success');
        navigate(`/admin/products/${res.product._id}/edit`, { replace: true });
        return;
      }
      navigate('/admin/products');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to save product.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !id) return;
    const selectedFiles = Array.from(files);
    if (selectedFiles.length > 6) {
      showToast('You can upload up to 6 images at a time.', 'error');
      e.target.value = '';
      return;
    }
    const invalidType = selectedFiles.find((file) => !ALLOWED_IMAGE_TYPES.includes(file.type));
    if (invalidType) {
      showToast('Only JPEG, PNG, WEBP or AVIF images are allowed.', 'error');
      e.target.value = '';
      return;
    }
    const oversizedFile = selectedFiles.find((file) => file.size > MAX_IMAGE_SIZE);
    if (oversizedFile) {
      showToast('Each image must be 5 MB or smaller.', 'error');
      e.target.value = '';
      return;
    }
    setUploading(true);
    try {
      const res = await adminUploadProductImages(id, selectedFiles);
      setProduct(res.product);
      showToast('Images uploaded.', 'success');
    } catch (err) {
      showToast(
        err instanceof ApiError
          ? err.message
          : 'Failed to upload images. Make sure Cloudinary credentials are configured on the backend.',
        'error'
      );
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeleteImage = async (imageId: string) => {
    if (!id) return;
    try {
      const res = await adminDeleteProductImage(id, imageId);
      setProduct(res.product);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to delete image.', 'error');
    }
  };

  const handleStockAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !stockDelta) return;
    const delta = Number(stockDelta);
    if (!delta) return;
    setAdjustingStock(true);
    try {
      const res = await adminAdjustStock(id, delta, stockReason);
      setProduct(res.product);
      setForm((f) => ({ ...f, stock: res.product.stock }));
      showToast('Stock updated.', 'success');
      setStockDelta('');
      setStockReason('');
      const historyRes = await adminFetchStockHistory(id);
      setHistory(historyRes.transactions);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to adjust stock.', 'error');
    } finally {
      setAdjustingStock(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-6 font-display text-2xl font-semibold text-brown-800 sm:text-3xl">
        {isEdit ? 'Edit Candle' : 'Add New Candle'}
      </h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card space-y-4 p-6">
          <h2 className="font-display text-lg font-semibold text-brown-800">Basic Details</h2>
          <div>
            <label className="label-field">Name *</label>
            <input
              required
              value={form.name}
              onChange={(e) => handleChange('name', e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-field">Description *</label>
            <textarea
              required
              rows={4}
              value={form.description}
              onChange={(e) => handleChange('description', e.target.value)}
              className="input-field"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label-field">Category *</label>
              <select
                value={form.category}
                onChange={(e) => handleChange('category', e.target.value)}
                className="input-field"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-field">Wax Type</label>
              <select
                value={form.waxType}
                onChange={(e) => handleChange('waxType', e.target.value)}
                className="input-field"
              >
                {WAX_TYPES.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <label className="label-field">Price (₹) *</label>
              <input
                required
                type="number"
                min={0}
                value={form.price}
                onChange={(e) => handleChange('price', Number(e.target.value))}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">Compare at Price</label>
              <input
                type="number"
                min={0}
                value={form.compareAtPrice ?? ''}
                onChange={(e) => handleChange('compareAtPrice', e.target.value ? Number(e.target.value) : null)}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">Weight (g)</label>
              <input
                type="number"
                min={0}
                value={form.weightGrams ?? ''}
                onChange={(e) => handleChange('weightGrams', e.target.value ? Number(e.target.value) : undefined)}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">Burn Time (hrs)</label>
              <input
                type="number"
                min={0}
                value={form.burnTimeHours ?? ''}
                onChange={(e) => handleChange('burnTimeHours', e.target.value ? Number(e.target.value) : undefined)}
                className="input-field"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label-field">Fragrance</label>
              <input
                value={form.fragrance}
                onChange={(e) => handleChange('fragrance', e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">Size Label</label>
              <input
                value={form.sizeLabel}
                onChange={(e) => handleChange('sizeLabel', e.target.value)}
                className="input-field"
                placeholder="e.g. Medium, Set of 2"
              />
            </div>
          </div>
          <div>
            <label className="label-field">Tags (comma-separated)</label>
            <input value={tagsInput} onChange={(e) => setTagsInput(e.target.value)} className="input-field" />
          </div>
        </div>

        {!isEdit && (
          <div className="card space-y-4 p-6">
            <h2 className="font-display text-lg font-semibold text-brown-800">Initial Stock</h2>
            <div>
              <label className="label-field">Stock Quantity *</label>
              <input
                required
                type="number"
                min={0}
                value={form.stock}
                onChange={(e) => handleChange('stock', Number(e.target.value))}
                className="input-field max-w-xs"
              />
            </div>
          </div>
        )}

        <div className="card space-y-3 p-6">
          <h2 className="font-display text-lg font-semibold text-brown-800">Visibility</h2>
          <label className="flex items-center gap-2 text-sm text-brown-700">
            <input
              type="checkbox"
              checked={form.isAvailable}
              onChange={(e) => handleChange('isAvailable', e.target.checked)}
              className="accent-gold-500"
            />
            Available for purchase
          </label>
          <label className="flex items-center gap-2 text-sm text-brown-700">
            <input
              type="checkbox"
              checked={form.isFeatured}
              onChange={(e) => handleChange('isFeatured', e.target.checked)}
              className="accent-gold-500"
            />
            Featured on homepage
          </label>
          <label className="flex items-center gap-2 text-sm text-brown-700">
            <input
              type="checkbox"
              checked={form.isBestSeller}
              onChange={(e) => handleChange('isBestSeller', e.target.checked)}
              className="accent-gold-500"
            />
            Mark as Best Seller
          </label>
          <label className="flex items-center gap-2 text-sm text-brown-700">
            <input
              type="checkbox"
              checked={form.isNewArrival}
              onChange={(e) => handleChange('isNewArrival', e.target.checked)}
              className="accent-gold-500"
            />
            Mark as New Arrival
          </label>
          <div>
            <label className="label-field">Low Stock Threshold</label>
            <input
              type="number"
              min={0}
              value={form.lowStockThreshold}
              onChange={(e) => handleChange('lowStockThreshold', Number(e.target.value))}
              className="input-field max-w-xs"
            />
          </div>
        </div>

        <div className="flex gap-3">
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {isEdit ? 'Save Changes' : 'Create Product'}
          </button>
          <button type="button" onClick={() => navigate('/admin/products')} className="btn-secondary">
            Cancel
          </button>
        </div>
      </form>

      {isEdit && product && (
        <>
          <div className="card mt-8 space-y-4 p-6">
            <h2 className="font-display text-lg font-semibold text-brown-800">Product Images</h2>
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {product.images.map((img) => (
                <div key={img._id} className="group relative aspect-square overflow-hidden rounded-lg bg-beige-100">
                  <LazyImage src={img.url} alt={product.name} className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => img._id && handleDeleteImage(img._id)}
                    className="absolute right-1 top-1 rounded-full bg-white/90 p-1.5 text-red-600 opacity-0 transition-opacity group-hover:opacity-100"
                    aria-label="Delete image"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-beige-300 text-brown-400 hover:border-gold-400 hover:text-gold-600">
                {uploading ? <Loader2 className="h-6 w-6 animate-spin" /> : <Upload className="h-6 w-6" />}
                <span className="text-xs">Upload</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  multiple
                  className="hidden"
                  onChange={handleImageUpload}
                  disabled={uploading}
                />
              </label>
            </div>
            <p className="text-xs text-brown-500">
              Upload up to 6 JPEG, PNG, WEBP or AVIF images (5 MB each). Images are stored in Cloudinary.
            </p>
          </div>

          <div className="card mt-8 space-y-4 p-6">
            <h2 className="font-display text-lg font-semibold text-brown-800">Inventory Management</h2>
            <p className="text-sm text-brown-600">
              Current stock: <span className="font-semibold text-brown-800">{product.stock}</span>
            </p>
            <form onSubmit={handleStockAdjust} className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label className="label-field">Adjust Stock (use negative to reduce)</label>
                <input
                  type="number"
                  value={stockDelta}
                  onChange={(e) => setStockDelta(e.target.value)}
                  className="input-field"
                  placeholder="e.g. 10 or -5"
                />
              </div>
              <div className="flex-1">
                <label className="label-field">Reason (optional)</label>
                <input
                  value={stockReason}
                  onChange={(e) => setStockReason(e.target.value)}
                  className="input-field"
                  placeholder="e.g. New batch arrived"
                />
              </div>
              <button type="submit" disabled={adjustingStock || !stockDelta} className="btn-primary">
                <Plus className="h-4 w-4" /> Apply
              </button>
            </form>

            {history.length > 0 && (
              <div className="mt-4 border-t border-beige-200 pt-4">
                <h3 className="mb-2 text-sm font-semibold text-brown-700">Stock History</h3>
                <ul className="max-h-60 space-y-2 overflow-y-auto text-sm">
                  {history.map((tx) => (
                    <li key={tx._id} className="flex items-center justify-between border-b border-beige-100 pb-2">
                      <div>
                        <span className={tx.quantityChange > 0 ? 'text-green-600' : 'text-red-600'}>
                          {tx.quantityChange > 0 ? '+' : ''}
                          {tx.quantityChange}
                        </span>
                        <span className="ml-2 text-brown-500">
                          {tx.reason || tx.type.replace('_', ' ')}
                        </span>
                      </div>
                      <span className="text-xs text-brown-400">{formatDateTime(tx.createdAt)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
