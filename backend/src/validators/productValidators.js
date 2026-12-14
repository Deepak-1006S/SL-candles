import { z } from 'zod';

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

const WAX_TYPES = [
  'Soy Wax',
  'Beeswax',
  'Paraffin Wax',
  'Coconut Wax',
  'Soy-Coconut Blend',
  'Other',
];

const booleanFromInput = z.union([
  z.boolean(),
  z.enum(['true', 'false']).transform((value) => value === 'true'),
]);

export const createProductSchema = z.object({
  name: z.string().trim().min(2).max(200),
  description: z.string().trim().min(10).max(5000),
  price: z.coerce.number().positive(),
  compareAtPrice: z.coerce.number().positive().nullable().optional(),
  category: z.enum(CATEGORIES),
  fragrance: z.string().trim().max(200).optional().default(''),
  waxType: z.enum(WAX_TYPES).optional().default('Soy Wax'),
  sizeLabel: z.string().trim().max(100).optional().default(''),
  weightGrams: z.coerce.number().nonnegative().optional(),
  burnTimeHours: z.coerce.number().nonnegative().optional(),
  stock: z.coerce.number().int().nonnegative(),
  lowStockThreshold: z.coerce.number().int().nonnegative().optional().default(5),
  isAvailable: booleanFromInput.optional().default(true),
  isFeatured: booleanFromInput.optional().default(false),
  isBestSeller: booleanFromInput.optional().default(false),
  isNewArrival: booleanFromInput.optional().default(false),
  tags: z
    .union([z.array(z.string()), z.string()])
    .optional()
    .transform((val) => {
      if (!val) return [];
      if (Array.isArray(val)) return val;
      return val
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
    }),
});

export const updateProductSchema = createProductSchema.partial();

export const stockAdjustmentSchema = z.object({
  quantityChange: z.coerce.number().int().refine((v) => v !== 0, 'quantityChange cannot be zero.'),
  reason: z.string().trim().max(300).optional().default(''),
});

export const productQuerySchema = z.object({
  search: z.string().trim().optional(),
  category: z.string().trim().optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
  sort: z
    .enum(['newest', 'price_asc', 'price_desc', 'name_asc', 'best_selling'])
    .optional()
    .default('newest'),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(12),
  featured: booleanFromInput.optional(),
  bestSeller: booleanFromInput.optional(),
  newArrival: booleanFromInput.optional(),
});
