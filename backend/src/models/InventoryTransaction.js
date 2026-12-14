import mongoose from 'mongoose';

const { Schema } = mongoose;

const inventoryTransactionSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    type: {
      type: String,
      enum: ['restock', 'manual_adjustment', 'order_deduction', 'order_restoration'],
      required: true,
    },
    quantityChange: { type: Number, required: true }, // positive = added, negative = removed
    stockAfter: { type: Number, required: true, min: 0 },
    order: { type: Schema.Types.ObjectId, ref: 'Order', default: null },
    admin: { type: Schema.Types.ObjectId, ref: 'Admin', default: null },
    reason: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

inventoryTransactionSchema.index({ createdAt: -1 });

export default mongoose.model('InventoryTransaction', inventoryTransactionSchema);
