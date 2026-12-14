import { api, buildQueryString } from './client';
import type { PaginationInfo, Product } from '../types';

export interface ProductQuery {
  search?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'name_asc' | 'best_selling';
  page?: number;
  limit?: number;
  featured?: boolean;
  bestSeller?: boolean;
  newArrival?: boolean;
}

export function fetchProducts(query: ProductQuery = {}) {
  return api.get<{ items: Product[]; pagination: PaginationInfo }>(
    `/products${buildQueryString(query as Record<string, string | number | boolean | undefined>)}`
  );
}

export function fetchProductBySlug(slug: string) {
  return api.get<{ product: Product; related: Product[] }>(`/products/${slug}`);
}

export function fetchCategories() {
  return api.get<{ categories: string[] }>('/products/categories');
}
