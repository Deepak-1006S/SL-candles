import mongoose from 'mongoose';

const { Schema } = mongoose;

const imageSchema = new Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String }, // Cloudinary public id, for deletion
  }
);

const productSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 200 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    price: { type: Number, required: true, min: 0 },
    compareAtPrice: { type: Number, min: 0, default: null }, // optional "strike-through" price
    category: {
      type: String,
      required: true,
      trim: true,
      enum: [
        'Jar Candles',
        'Pillar Candles',
        'Floral Candles',
        'Decorative Candles',
        'Scented Candles',
        'Gift Sets',
        'Seasonal',
        'Other',
      ],
    },
    fragrance: { type: String, trim: true, maxlength: 200 },
    waxType: {
      type: String,
      trim: true,
      enum: ['Soy Wax', 'Beeswax', 'Paraffin Wax', 'Coconut Wax', 'Soy-Coconut Blend', 'Other'],
      default: 'Soy Wax',
    },
    sizeLabel: { type: String, trim: true, maxlength: 100 }, // e.g. "Medium"
    weightGrams: { type: Number, min: 0 },
    burnTimeHours: { type: Number, min: 0 },
    images: {
      type: [imageSchema],
      default: [],
    },
    stock: { type: Number, required: true, min: 0, default: 0 },
    lowStockThreshold: { type: Number, min: 0, default: 5 },
    isAvailable: { type: Boolean, default: true }, // manual on/off switch by admin
    isFeatured: { type: Boolean, default: false },
    isBestSeller: { type: Boolean, default: false },
    isNewArrival: { type: Boolean, default: false },
    ratingAverage: { type: Number, min: 0, max: 5, default: 0 },
    ratingCount: { type: Number, min: 0, default: 0 },
    tags: { type: [String], default: [] },
    seo: {
      metaTitle: { type: String, trim: true, maxlength: 200 },
      metaDescription: { type: String, trim: true, maxlength: 300 },
    },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', description: 'text', fragrance: 'text', tags: 'text' });
productSchema.index({ category: 1 });
productSchema.index({ price: 1 });
productSchema.index({ isFeatured: 1 });
productSchema.index({ isBestSeller: 1 });
productSchema.index({ isNewArrival: 1 });

// A product is "in stock" only when available AND stock > 0
productSchema.virtual('inStock').get(function inStock() {
  return this.isAvailable && this.images.length > 0 && this.stock > 0;
});

productSchema.virtual('isLowStock').get(function isLowStock() {
  return this.stock > 0 && this.stock <= this.lowStockThreshold;
});

productSchema.set('toJSON', { virtuals: true });
productSchema.set('toObject', { virtuals: true });

export default mongoose.model('Product', productSchema);
