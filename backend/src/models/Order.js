import mongoose from 'mongoose';

const { Schema } = mongoose;

export const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

const orderItemSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    // Snapshots taken at order time so historical orders stay correct
    // even if the product is edited or deleted later.
    nameSnapshot: { type: String, required: true },
    priceSnapshot: { type: Number, required: true, min: 0 },
    imageSnapshot: { type: String, default: '' },
    quantity: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const statusHistorySchema = new Schema(
  {
    status: { type: String, enum: ORDER_STATUSES, required: true },
    changedAt: { type: Date, default: Date.now },
    note: { type: String, default: '' },
  },
  { _id: false }
);

const orderSchema = new Schema(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },

    customer: {
      name: { type: String, required: true, trim: true },
      phone: { type: String, required: true, trim: true, index: true },
      email: { type: String, trim: true, lowercase: true },
      address: {
        line1: { type: String, required: true, trim: true },
        line2: { type: String, trim: true, default: '' },
        city: { type: String, required: true, trim: true },
        state: { type: String, required: true, trim: true },
        pincode: { type: String, required: true, trim: true },
      },
    },

    items: {
      type: [orderItemSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'An order must contain at least one item.',
      },
    },

    subtotal: { type: Number, required: true, min: 0 },
    shippingCharge: { type: Number, required: true, min: 0, default: 0 },
    total: { type: Number, required: true, min: 0 },

    paymentMethod: {
      type: String,
      enum: ['Cash on Delivery', 'Manual Payment'],
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ['Not Paid', 'Awaiting Verification', 'Paid'],
      default: 'Not Paid',
    },

    status: { type: String, enum: ORDER_STATUSES, default: 'Pending', index: true },
    statusHistory: { type: [statusHistorySchema], default: () => [] },

    // Idempotency guards — prevent duplicate stock deductions/restorations
    // even if an API call is retried or an admin double-clicks.
    stockDeducted: { type: Boolean, default: false },
    stockRestored: { type: Boolean, default: false },

    notes: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

orderSchema.index({ createdAt: -1 });
orderSchema.index({ 'customer.phone': 1, orderNumber: 1 });

orderSchema.methods.pushStatus = function pushStatus(status, note = '') {
  this.status = status;
  this.statusHistory.push({ status, changedAt: new Date(), note });
};

export default mongoose.model('Order', orderSchema);
