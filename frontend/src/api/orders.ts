import { api } from './client';
import type { Address, Order } from '../types';

export interface CreateOrderPayload {
  customer: {
    name: string;
    phone: string;
    email?: string;
    address: Address;
  };
  items: { productId: string; quantity: number }[];
  paymentMethod: 'Cash on Delivery' | 'Manual Payment';
  notes?: string;
}

export function createOrder(payload: CreateOrderPayload) {
  return api.post<{ order: Order }>('/orders', payload);
}

export function trackOrder(orderNumber: string, phone: string) {
  return api.post<{ order: Order }>('/orders/track', { orderNumber, phone });
}
