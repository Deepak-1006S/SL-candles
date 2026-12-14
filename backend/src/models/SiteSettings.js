import mongoose from 'mongoose';

const { Schema } = mongoose;

// Singleton document — there is always exactly one SiteSettings row.
const siteSettingsSchema = new Schema(
  {
    singleton: { type: String, default: 'main', unique: true },

    businessName: { type: String, default: 'SL Handmade Candles' },
    tagline: { type: String, default: 'Handcrafted candles, made with love.' },

    contactPhone: { type: String, default: '' },
    whatsappNumber: { type: String, default: '' },
    contactEmail: { type: String, default: '' },
    instagramUrl: { type: String, default: '' },
    businessAddress: { type: String, default: '' },

    currency: { type: String, default: 'INR' },
    shippingCharge: { type: Number, default: 49, min: 0 },
    freeShippingThreshold: { type: Number, default: 999, min: 0 },

    manualPaymentEnabled: { type: Boolean, default: false },
    manualPaymentInstructions: { type: String, default: '' }, // e.g. UPI ID, bank details — admin-entered

    codEnabled: { type: Boolean, default: true },
  },
  { timestamps: true }
);

siteSettingsSchema.statics.getSingleton = async function getSingleton() {
  try {
    return await this.findOneAndUpdate(
      { singleton: 'main' },
      { $setOnInsert: { singleton: 'main' } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
  } catch (err) {
    if (err?.code !== 11000) throw err;
    return this.findOne({ singleton: 'main' });
  }
};

export default mongoose.model('SiteSettings', siteSettingsSchema);
