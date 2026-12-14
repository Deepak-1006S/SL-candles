import { z } from 'zod';

export const updateSettingsSchema = z.object({
  businessName: z.string().trim().min(1).max(200).optional(),
  tagline: z.string().trim().max(300).optional(),
  contactPhone: z.string().trim().max(20).optional(),
  whatsappNumber: z.string().trim().max(20).optional(),
  contactEmail: z.string().trim().email().optional().or(z.literal('')),
  instagramUrl: z.string().trim().max(300).optional().or(z.literal('')),
  businessAddress: z.string().trim().max(500).optional(),
  shippingCharge: z.coerce.number().nonnegative().optional(),
  freeShippingThreshold: z.coerce.number().nonnegative().optional(),
  manualPaymentEnabled: z.coerce.boolean().optional(),
  manualPaymentInstructions: z.string().trim().max(1000).optional(),
  codEnabled: z.coerce.boolean().optional(),
});
