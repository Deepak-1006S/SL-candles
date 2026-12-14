import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Order, { ORDER_STATUSES } from '../models/Order.js';
import Customer from '../models/Customer.js';
import InventoryTransaction from '../models/InventoryTransaction.js';
import SiteSettings from '../models/SiteSettings.js';
import { generateOrderNumber } from '../utils/orderNumber.js';
import { ApiError } from '../middleware/errorHandler.js';

/**
 * Creates an order.
 *
 * Correctness guarantees:
 *  - Prices and totals are computed from the database, never trusted from
 *    the client.
 *  - Stock is deducted with an atomic, conditional update
 *    (`stock: { $gte: quantity }`) inside a MongoDB transaction, so two
 *    simultaneous checkouts can never oversell the same unit. If any item
 *    in the cart can't be fulfilled, the whole transaction aborts and
 *    nothing is deducted.
 */
export async function createOrder(req, res, next) {
  const session = await mongoose.startSession();
  try {
    const { customer, items, paymentMethod, notes } = req.body;
    const settings = await SiteSettings.getSingleton();

    if (paymentMethod === 'Cash on Delivery' && !settings.codEnabled) {
      throw new ApiError(400, 'Cash on Delivery is currently unavailable. Please choose another payment method.');
    }
    if (paymentMethod === 'Manual Payment' && !settings.manualPaymentEnabled) {
      throw new ApiError(400, 'Manual payment is currently unavailable. Please choose another payment method.');
    }

    let savedOrder;

    await session.withTransaction(async () => {
      const orderItems = [];
      const stockAfterByProduct = [];
      let subtotal = 0;

      for (const item of items) {
        // eslint-disable-next-line no-await-in-loop
        const product = await Product.findOneAndUpdate(
          {
            _id: item.productId,
            isAvailable: true,
            'images.0': { $exists: true },
            stock: { $gte: item.quantity },
          },
          { $inc: { stock: -item.quantity } },
          { new: true, session }
        );

        if (!product) {
          // eslint-disable-next-line no-await-in-loop
          const existing = await Product.findById(item.productId).session(session);
          if (!existing) {
            throw new ApiError(400, 'One of the items in your cart no longer exists.');
          }
          if (!existing.isAvailable || existing.images.length === 0) {
            throw new ApiError(409, `"${existing.name}" is not currently available for purchase.`);
          }
          throw new ApiError(
            409,
            `Only ${existing.stock} unit(s) of "${existing.name}" are available. Please update your cart.`
          );
        }

        const lineTotal = product.price * item.quantity;
        subtotal += lineTotal;

        orderItems.push({
          product: product._id,
          nameSnapshot: product.name,
          priceSnapshot: product.price,
          imageSnapshot: product.images[0]?.url || '',
          quantity: item.quantity,
          lineTotal,
        });

        stockAfterByProduct.push({ product: product._id, quantity: item.quantity, stockAfter: product.stock });
      }

      const shippingCharge = subtotal >= settings.freeShippingThreshold ? 0 : settings.shippingCharge;
      const total = subtotal + shippingCharge;
      const orderNumber = generateOrderNumber();

      const [order] = await Order.create(
        [
          {
            orderNumber,
            customer: {
              name: customer.name,
              phone: customer.phone,
              email: customer.email || '',
              address: customer.address,
            },
            items: orderItems,
            subtotal,
            shippingCharge,
            total,
            paymentMethod,
            notes,
            stockDeducted: true,
            status: 'Pending',
            statusHistory: [{ status: 'Pending', changedAt: new Date() }],
          },
        ],
        { session }
      );

      await InventoryTransaction.create(
        stockAfterByProduct.map((p) => ({
          product: p.product,
          type: 'order_deduction',
          quantityChange: -p.quantity,
          stockAfter: p.stockAfter,
          order: order._id,
          reason: `Order ${order.orderNumber} placed`,
        })),
        { session }
      );

      await Customer.findOneAndUpdate(
        { phone: customer.phone },
        {
          $set: { name: customer.name, email: customer.email || '', lastOrderAt: new Date() },
          $push: { addresses: customer.address },
          $inc: { totalOrders: 1, totalSpent: total },
        },
        { upsert: true, session }
      );

      savedOrder = order;
    });

    res.status(201).json({ order: savedOrder });
  } catch (err) {
    next(err);
  } finally {
    session.endSession();
  }
}

export async function trackOrder(req, res, next) {
  try {
    const { orderNumber, phone } = req.body;
    const order = await Order.findOne({
      orderNumber: orderNumber.trim().toUpperCase(),
      'customer.phone': phone,
    });

    if (!order) {
      throw new ApiError(404, 'No order found with that Order ID and phone number. Please check and try again.');
    }

    res.json({ order });
  } catch (err) {
    next(err);
  }
}

export async function getOrderByNumberPublic(req, res, next) {
  // Used right after checkout, where we already know the order number from
  // the just-created order — still require the phone to avoid IDOR.
  return trackOrder(req, res, next);
}

// ---------- Admin ----------

export async function adminListOrders(req, res, next) {
  try {
    const q = req.query;
    const filter = {};

    if (q.status) filter.status = q.status;
    if (q.search) {
      const regex = new RegExp(q.search.trim(), 'i');
      filter.$or = [
        { orderNumber: regex },
        { 'customer.name': regex },
        { 'customer.phone': regex },
        { 'customer.email': regex },
      ];
    }
    if (q.from || q.to) {
      filter.createdAt = {};
      if (q.from) filter.createdAt.$gte = new Date(q.from);
      if (q.to) filter.createdAt.$lte = new Date(`${q.to}T23:59:59.999Z`);
    }

    const skip = (q.page - 1) * q.limit;
    const [items, total] = await Promise.all([
      Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(q.limit),
      Order.countDocuments(filter),
    ]);

    res.json({
      items,
      pagination: { page: q.page, limit: q.limit, total, totalPages: Math.ceil(total / q.limit) || 1 },
    });
  } catch (err) {
    next(err);
  }
}

export async function adminGetOrder(req, res, next) {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) throw new ApiError(404, 'Order not found.');
    res.json({ order });
  } catch (err) {
    next(err);
  }
}

const NON_CANCELLABLE_STATUSES = ['Delivered', 'Cancelled'];

/**
 * Updates order status. If moving to "Cancelled", restores stock for every
 * item — guarded by `stockRestored` so repeated requests (double-click,
 * retry) can never restore stock twice.
 */
export async function updateOrderStatus(req, res, next) {
  const session = await mongoose.startSession();
  try {
    const { status, note } = req.body;
    let result;

    await session.withTransaction(async () => {
      const order = await Order.findById(req.params.id).session(session);
      if (!order) throw new ApiError(404, 'Order not found.');

      if (status === 'Cancelled') {
        if (NON_CANCELLABLE_STATUSES.includes(order.status)) {
          throw new ApiError(400, `An order that is already ${order.status} cannot be cancelled.`);
        }

        if (order.stockDeducted && !order.stockRestored) {
          const restorations = [];
          for (const item of order.items) {
            // eslint-disable-next-line no-await-in-loop
            const product = await Product.findOneAndUpdate(
              { _id: item.product },
              { $inc: { stock: item.quantity } },
              { new: true, session }
            );
            if (product) {
              restorations.push({
                product: product._id,
                type: 'order_restoration',
                quantityChange: item.quantity,
                stockAfter: product.stock,
                order: order._id,
                reason: `Order ${order.orderNumber} cancelled`,
              });
            }
          }
          if (restorations.length) {
            await InventoryTransaction.create(restorations, { session });
          }
          order.stockRestored = true;
        }
      } else if (order.status === 'Cancelled') {
        throw new ApiError(400, 'A cancelled order cannot be moved to another status.');
      }

      order.pushStatus(status, note);
      await order.save({ session });
      result = order;
    });

    res.json({ order: result });
  } catch (err) {
    next(err);
  } finally {
    session.endSession();
  }
}

export async function listOrderStatuses(req, res) {
  res.json({ statuses: ORDER_STATUSES });
}
