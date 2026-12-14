import { z } from 'zod';
import { ORDER_STATUSES } from '../models/Order.js';

const addressSchema = z.object({
  line1: z.string().trim().min(3, 'Address line 1 is required.').max(200),
  line2: z.string().trim().max(200).optional().default(''),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  pincode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter a valid 6-digit pincode.'),
});

export const createOrderSchema = z.object({
  customer: z.object({
    name: z.string().trim().min(2, 'Name is required.').max(150),
    phone: z
      .string()
      .trim()
      .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number.'),
    email: z.string().trim().toLowerCase().email().optional().or(z.literal('')),
    address: addressSchema,
  }),
  items: z
    .array(
      z.object({
        productId: z.string().trim().min(1),
        quantity: z.coerce.number().int().positive(),
      })
    )
    .min(1, 'Cart cannot be empty.'),
  paymentMethod: z.enum(['Cash on Delivery', 'Manual Payment']),
  notes: z.string().trim().max(500).optional().default(''),
});

export const trackOrderSchema = z.object({
  orderNumber: z.string().trim().min(1, 'Order ID is required.'),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Enter the 10-digit phone number used for the order.'),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
  note: z.string().trim().max(300).optional().default(''),
});

export const orderQuerySchema = z.object({
  search: z.string().trim().optional(),
  status: z.enum(ORDER_STATUSES).optional(),
  from: z.string().trim().optional(),
  to: z.string().trim().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});
