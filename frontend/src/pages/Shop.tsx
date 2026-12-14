import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, X } from 'lucide-react';
import { fetchCategories, fetchProducts } from '../api/products';
import type { Product } from '../types';
import ProductCard from '../components/ProductCard';
import ProductGridSkeleton from '../components/ProductGridSkeleton';
import EmptyState from '../components/EmptyState';
import Seo from '../components/Seo';

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'name_asc', label: 'Name: A to Z' },
  { value: 'best_selling', label: 'Best Selling' },
];

export default function Shop() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const sort = searchParams.get('sort') || 'newest';
  const page = Number(searchParams.get('page')) || 1;
  const bestSeller = searchParams.get('bestSeller') === 'true';
  const newArrival = searchParams.get('newArrival') === 'true';

  useEffect(() => {
    fetchCategories()
      .then((res) => setCategories(res.categories))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchProducts({
      search: search || undefined,
      category: category || undefined,
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      sort: sort as any,
      page,
      limit: 12,
      bestSeller: bestSeller || undefined,
      newArrival: newArrival || undefined,
    })
      .then((res) => {
        if (!active) return;
        setProducts(res.items);
        setTotalPages(res.pagination.totalPages);
      })
      .catch(() => {
        if (active) setProducts([]);
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [search, category, minPrice, maxPrice, sort, page, bestSeller, newArrival]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete('page');
    setSearchParams(next);
  };

  const clearFilters = () => {
    setSearchParams({});
  };

  const hasActiveFilters = Boolean(category || minPrice || maxPrice || bestSeller || newArrival);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Seo title="Shop All Candles" description="Browse our full collection of handmade candles." />

      <div className="mb-8">
        <h1 className="section-heading">
          {search ? `Results for "${search}"` : 'Shop All Candles'}
        </h1>
        <p className="mt-1 text-sm text-brown-500">
          {loading ? 'Loading...' : `${products.length} product${products.length !== 1 ? 's' : ''} shown`}
        </p>
      </div>

      <div className="flex flex-col gap-8 lg:flex-row">
        {/* Filters sidebar */}
        <aside className="lg:w-64 lg:flex-shrink-0">
          <button
            type="button"
            onClick={() => setFiltersOpen((o) => !o)}
            className="btn-secondary mb-4 w-full lg:hidden"
          >
            <Filter className="h-4 w-4" /> {filtersOpen ? 'Hide Filters' : 'Show Filters'}
          </button>

          <div className={`${filtersOpen ? 'block' : 'hidden'} space-y-6 lg:block`}>
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-brown-800">Category</h3>
                {hasActiveFilters && (
                  <button type="button" onClick={clearFilters} className="flex items-center gap-1 text-xs text-gold-600 hover:underline">
                    <X className="h-3 w-3" /> Clear
                  </button>
                )}
              </div>
              <div className="space-y-2">
                <label className="flex cursor-pointer items-center gap-2 text-sm text-brown-600">
                  <input
                    type="radio"
                    name="category"
                    checked={!category}
                    onChange={() => updateParam('category', '')}
                    className="accent-gold-500"
                  />
                  All Categories
                </label>
                {categories.map((cat) => (
                  <label key={cat} className="flex cursor-pointer items-center gap-2 text-sm text-brown-600">
                    <input
                      type="radio"
                      name="category"
                      checked={category === cat}
                      onChange={() => updateParam('category', cat)}
                      className="accent-gold-500"
                    />
                    {cat}
                  </label>
                ))}
              </div>
            </div>

            <div>
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-brown-800">Price Range</h3>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  placeholder="Min"
                  value={minPrice}
                  onChange={(e) => updateParam('minPrice', e.target.value)}
                  className="input-field"
                />
                <span className="text-brown-400">-</span>
                <input
                  type="number"
                  min={0}
                  placeholder="Max"
                  value={maxPrice}
                  onChange={(e) => updateParam('maxPrice', e.target.value)}
                  className="input-field"
                />
              </div>
            </div>

            <div>
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-brown-800">Quick Filters</h3>
              <div className="space-y-2">
                <label className="flex cursor-pointer items-center gap-2 text-sm text-brown-600">
                  <input
                    type="checkbox"
                    checked={bestSeller}
                    onChange={(e) => updateParam('bestSeller', e.target.checked ? 'true' : '')}
                    className="accent-gold-500"
                  />
                  Best Sellers
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-sm text-brown-600">
                  <input
                    type="checkbox"
                    checked={newArrival}
                    onChange={(e) => updateParam('newArrival', e.target.checked ? 'true' : '')}
                    className="accent-gold-500"
                  />
                  New Arrivals
                </label>
              </div>
            </div>
          </div>
        </aside>

        {/* Product grid */}
        <div className="flex-1">
          <div className="mb-6 flex justify-end">
            <select
              value={sort}
              onChange={(e) => updateParam('sort', e.target.value)}
              className="input-field w-auto"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  Sort: {opt.label}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <ProductGridSkeleton count={9} />
          ) : products.length === 0 ? (
            <EmptyState
              title="No candles found"
              description="Try adjusting your filters or search term."
              action={
                <button type="button" onClick={clearFilters} className="btn-secondary">
                  Clear Filters
                </button>
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6">
                {products.map((p) => (
                  <ProductCard key={p._id} product={p} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-2">
                  {Array.from({ length: totalPages }).map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => updateParam('page', String(i + 1))}
                      className={`h-9 w-9 rounded-full text-sm font-medium transition-colors ${
                        page === i + 1
                          ? 'bg-brown-800 text-white'
                          : 'bg-beige-100 text-brown-700 hover:bg-beige-200'
                      }`}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
