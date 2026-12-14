export interface ProductImage {
  url: string;
  publicId?: string;
  _id?: string;
}

export type ProductCategory =
  | 'Jar Candles'
  | 'Pillar Candles'
  | 'Floral Candles'
  | 'Decorative Candles'
  | 'Scented Candles'
  | 'Gift Sets'
  | 'Seasonal'
  | 'Other';

export interface Product {
  _id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  compareAtPrice?: number | null;
  category: ProductCategory;
  fragrance?: string;
  waxType?: string;
  sizeLabel?: string;
  weightGrams?: number;
  burnTimeHours?: number;
  images: ProductImage[];
  stock: number;
  lowStockThreshold: number;
  isAvailable: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  inStock?: boolean;
  isLowStock?: boolean;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Address {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
}

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export interface OrderItem {
  product: string;
  nameSnapshot: string;
  priceSnapshot: number;
  imageSnapshot: string;
  quantity: number;
  lineTotal: number;
}

export interface StatusHistoryEntry {
  status: OrderStatus;
  changedAt: string;
  note?: string;
}

export interface Order {
  _id: string;
  orderNumber: string;
  customer: {
    name: string;
    phone: string;
    email?: string;
    address: Address;
  };
  items: OrderItem[];
  subtotal: number;
  shippingCharge: number;
  total: number;
  paymentMethod: 'Cash on Delivery' | 'Manual Payment';
  paymentStatus: 'Not Paid' | 'Awaiting Verification' | 'Paid';
  status: OrderStatus;
  statusHistory: StatusHistoryEntry[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SiteSettings {
  businessName: string;
  tagline: string;
  contactPhone: string;
  whatsappNumber: string;
  contactEmail: string;
  instagramUrl: string;
  businessAddress: string;
  currency: string;
  shippingCharge: number;
  freeShippingThreshold: number;
  manualPaymentEnabled: boolean;
  manualPaymentInstructions: string;
  codEnabled: boolean;
}

export interface CartItem {
  productId: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
  stock: number;
  slug: string;
}

export interface AdminProfile {
  id: string;
  email: string;
  name?: string;
  mustChangePassword: boolean;
  lastLoginAt?: string;
}

export interface InventoryTransaction {
  _id: string;
  product: string;
  type: 'restock' | 'manual_adjustment' | 'order_deduction' | 'order_restoration';
  quantityChange: number;
  stockAfter: number;
  order?: { orderNumber: string } | null;
  admin?: { email: string; name?: string } | null;
  reason?: string;
  createdAt: string;
}

export interface DashboardOverview {
  totalRevenue: number;
  totalOrders: number;
  pendingOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  totalProducts: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  recentOrders: Order[];
  salesByDay: { _id: string; revenue: number; orders: number }[];
}
