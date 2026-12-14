import mongoose from 'mongoose';

const { Schema } = mongoose;

/**
 * Lightweight customer record. Customers do not register or log in —
 * checkout is guest-only — but we keep a record per phone number so the
 * admin dashboard can show repeat-customer history and order tracking
 * can verify a phone number against an order.
 */
const customerSchema = new Schema(
  {
    phone: { type: String, required: true, unique: true, trim: true, index: true },
    name: { type: String, trim: true, default: '' },
    email: { type: String, trim: true, lowercase: true, default: '' },
    addresses: {
      type: [
        {
          line1: String,
          line2: String,
          city: String,
          state: String,
          pincode: String,
        },
      ],
      default: [],
    },
    totalOrders: { type: Number, default: 0 },
    totalSpent: { type: Number, default: 0 },
    lastOrderAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export default mongoose.model('Customer', customerSchema);
