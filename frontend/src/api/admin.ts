import { api, buildQueryString } from './client';
import type {
  AdminProfile,
  DashboardOverview,
  InventoryTransaction,
  Order,
  OrderStatus,
  PaginationInfo,
  Product,
  SiteSettings,
} from '../types';
import type { ProductQuery } from './products';

// ---------- Auth ----------

export function adminLogin(email: string, password: string) {
  return api.post<{ admin: AdminProfile }>('/auth/login', { email, password });
}

export function adminLogout() {
  return api.post<{ success: boolean }>('/auth/logout');
}

export function adminMe() {
  return api.get<{ admin: AdminProfile }>('/auth/me');
}

export function adminChangePassword(currentPassword: string, newPassword: string) {
  return api.post<{ success: boolean }>('/auth/change-password', { currentPassword, newPassword });
}

// ---------- Dashboard ----------

export function fetchDashboardOverview() {
  return api.get<DashboardOverview>('/admin/dashboard/overview');
}

// ---------- Products ----------

export function adminFetchProducts(query: ProductQuery = {}) {
  return api.get<{ items: Product[]; pagination: PaginationInfo }>(
    `/admin/products${buildQueryString(query as Record<string, string | number | boolean | undefined>)}`
  );
}

export function adminFetchProduct(id: string) {
  return api.get<{ product: Product }>(`/admin/products/${id}`);
}

export interface ProductFormValues {
  name: string;
  description: string;
  price: number;
  compareAtPrice?: number | null;
  category: string;
  fragrance?: string;
  waxType?: string;
  sizeLabel?: string;
  weightGrams?: number;
  burnTimeHours?: number;
  stock: number;
  lowStockThreshold?: number;
  isAvailable?: boolean;
  isFeatured?: boolean;
  isBestSeller?: boolean;
  isNewArrival?: boolean;
  tags?: string[];
}

export function adminCreateProduct(values: ProductFormValues) {
  return api.post<{ product: Product }>('/admin/products', values);
}

export function adminUpdateProduct(id: string, values: Partial<ProductFormValues>) {
  return api.patch<{ product: Product }>(`/admin/products/${id}`, values);
}

export function adminDeleteProduct(id: string) {
  return api.delete<{ success: boolean }>(`/admin/products/${id}`);
}

export function adminUploadProductImages(id: string, files: File[]) {
  const formData = new FormData();
  files.forEach((file) => formData.append('images', file));
  return api.postForm<{ product: Product }>(`/admin/products/${id}/images`, formData);
}

export function adminDeleteProductImage(id: string, imageId: string) {
  return api.delete<{ product: Product }>(`/admin/products/${id}/images/${imageId}`);
}

export function adminAdjustStock(id: string, quantityChange: number, reason?: string) {
  return api.post<{ product: Product }>(`/admin/products/${id}/stock`, { quantityChange, reason });
}

export function adminFetchStockHistory(id: string) {
  return api.get<{ transactions: InventoryTransaction[] }>(`/admin/products/${id}/stock-history`);
}

export function adminFetchLowStockProducts() {
  return api.get<{ products: Product[] }>('/admin/products/low-stock');
}

// ---------- Orders ----------

export interface AdminOrderQuery {
  search?: string;
  status?: OrderStatus;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

export function adminFetchOrders(query: AdminOrderQuery = {}) {
  return api.get<{ items: Order[]; pagination: PaginationInfo }>(
    `/admin/orders${buildQueryString(query as Record<string, string | number | boolean | undefined>)}`
  );
}

export function adminFetchOrder(id: string) {
  return api.get<{ order: Order }>(`/admin/orders/${id}`);
}

export function adminUpdateOrderStatus(id: string, status: OrderStatus, note?: string) {
  return api.patch<{ order: Order }>(`/admin/orders/${id}/status`, { status, note });
}

// ---------- Settings ----------

export function adminFetchSettings() {
  return api.get<{ settings: SiteSettings }>('/admin/settings');
}

export function adminUpdateSettings(values: Partial<SiteSettings>) {
  return api.patch<{ settings: SiteSettings }>('/admin/settings', values);
}
