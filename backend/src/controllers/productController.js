import Product from '../models/Product.js';
import InventoryTransaction from '../models/InventoryTransaction.js';
import { uniqueSlug } from '../utils/slugify.js';
import { uploadImageBuffer, deleteImage } from '../config/cloudinary.js';
import { ApiError } from '../middleware/errorHandler.js';

const SORT_MAP = {
  newest: { createdAt: -1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  name_asc: { name: 1 },
  best_selling: { isBestSeller: -1, createdAt: -1 },
};

function buildPublicFilter(query) {
  const filter = {
    isAvailable: true,
    'images.0': { $exists: true },
  };
  if (query.search) {
    filter.$text = { $search: query.search };
  }
  if (query.category) {
    filter.category = query.category;
  }
  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    filter.price = {};
    if (query.minPrice !== undefined) filter.price.$gte = query.minPrice;
    if (query.maxPrice !== undefined) filter.price.$lte = query.maxPrice;
  }
  if (query.featured) filter.isFeatured = true;
  if (query.bestSeller) filter.isBestSeller = true;
  if (query.newArrival) filter.isNewArrival = true;
  return filter;
}

// ---------- Public ----------

export async function listProducts(req, res, next) {
  try {
    const q = req.query;
    const filter = buildPublicFilter(q);
    const sort = SORT_MAP[q.sort] || SORT_MAP.newest;
    const skip = (q.page - 1) * q.limit;

    const [items, total] = await Promise.all([
      Product.find(filter).sort(sort).skip(skip).limit(q.limit),
      Product.countDocuments(filter),
    ]);

    res.json({
      items,
      pagination: {
        page: q.page,
        limit: q.limit,
        total,
        totalPages: Math.ceil(total / q.limit) || 1,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getProductBySlug(req, res, next) {
  try {
    const product = await Product.findOne({
      slug: req.params.slug,
      isAvailable: true,
      'images.0': { $exists: true },
    });
    if (!product) throw new ApiError(404, 'Product not found.');

    const related = await Product.find({
      category: product.category,
      _id: { $ne: product._id },
      isAvailable: true,
      'images.0': { $exists: true },
    })
      .limit(4)
      .sort({ createdAt: -1 });

    res.json({ product, related });
  } catch (err) {
    next(err);
  }
}

export async function listCategories(req, res, next) {
  try {
    const categories = await Product.distinct('category', {
      isAvailable: true,
      'images.0': { $exists: true },
    });
    res.json({ categories });
  } catch (err) {
    next(err);
  }
}

// ---------- Admin ----------

export async function adminListProducts(req, res, next) {
  try {
    const q = req.query;
    const filter = buildPublicFilter(q);
    const sort = SORT_MAP[q.sort] || SORT_MAP.newest;
    const skip = (q.page - 1) * q.limit;

    const [items, total] = await Promise.all([
      Product.find(filter).sort(sort).skip(skip).limit(q.limit),
      Product.countDocuments(filter),
    ]);

    res.json({
      items,
      pagination: {
        page: q.page,
        limit: q.limit,
        total,
        totalPages: Math.ceil(total / q.limit) || 1,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function adminGetProduct(req, res, next) {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) throw new ApiError(404, 'Product not found.');
    res.json({ product });
  } catch (err) {
    next(err);
  }
}

export async function createProduct(req, res, next) {
  try {
    const data = req.body;
    const slug = await uniqueSlug(Product, data.name);

    const product = await Product.create({
      ...data,
      slug,
      images: [], // images are added via the dedicated upload endpoint
    });

    if (product.stock > 0) {
      await InventoryTransaction.create({
        product: product._id,
        type: 'manual_adjustment',
        quantityChange: product.stock,
        stockAfter: product.stock,
        admin: req.admin._id,
        reason: 'Initial stock on product creation',
      });
    }

    res.status(201).json({ product });
  } catch (err) {
    if (err.code === 11000) {
      return next(new ApiError(409, 'A product with a similar name already exists.'));
    }
    next(err);
  }
}

export async function updateProduct(req, res, next) {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) throw new ApiError(404, 'Product not found.');

    const data = req.body;

    // Stock changes here are tracked separately via the stock-adjustment
    // endpoint so there's a clean audit trail; direct edits to `stock`
    // through the general update endpoint are recorded as manual adjustments.
    if (data.stock !== undefined && data.stock !== product.stock) {
      const delta = data.stock - product.stock;
      await InventoryTransaction.create({
        product: product._id,
        type: 'manual_adjustment',
        quantityChange: delta,
        stockAfter: data.stock,
        admin: req.admin._id,
        reason: 'Stock corrected via product edit',
      });
    }

    if (data.name && data.name !== product.name) {
      data.slug = await uniqueSlug(Product, data.name);
    }

    Object.assign(product, data);
    await product.save();

    res.json({ product });
  } catch (err) {
    next(err);
  }
}

export async function deleteProduct(req, res, next) {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) throw new ApiError(404, 'Product not found.');

    await Promise.all(product.images.map((img) => deleteImage(img.publicId)));
    await product.deleteOne();

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}

export async function uploadProductImages(req, res, next) {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) throw new ApiError(404, 'Product not found.');

    const files = req.files || [];
    if (files.length === 0) throw new ApiError(400, 'No image files were provided.');

    const uploaded = await Promise.all(files.map((f) => uploadImageBuffer(f.buffer)));
    product.images.push(...uploaded.map((u) => ({ url: u.url, publicId: u.publicId })));
    await product.save();

    res.json({ product });
  } catch (err) {
    next(err);
  }
}

export async function deleteProductImage(req, res, next) {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) throw new ApiError(404, 'Product not found.');

    const image = product.images.id(req.params.imageId);
    if (!image) throw new ApiError(404, 'Product image not found.');

    product.images.pull(image._id);
    await product.save();

    if (image?.publicId) await deleteImage(image.publicId);

    res.json({ product });
  } catch (err) {
    next(err);
  }
}

export async function adjustStock(req, res, next) {
  try {
    const { quantityChange, reason } = req.body;
    const product = await Product.findById(req.params.id);
    if (!product) throw new ApiError(404, 'Product not found.');

    const newStock = product.stock + quantityChange;
    if (newStock < 0) {
      throw new ApiError(400, `Cannot reduce stock below zero (current stock: ${product.stock}).`);
    }

    product.stock = newStock;
    await product.save();

    await InventoryTransaction.create({
      product: product._id,
      type: 'manual_adjustment',
      quantityChange,
      stockAfter: newStock,
      admin: req.admin._id,
      reason: reason || (quantityChange > 0 ? 'Stock added' : 'Stock reduced'),
    });

    res.json({ product });
  } catch (err) {
    next(err);
  }
}

export async function getStockHistory(req, res, next) {
  try {
    const transactions = await InventoryTransaction.find({ product: req.params.id })
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('admin', 'email name')
      .populate('order', 'orderNumber');
    res.json({ transactions });
  } catch (err) {
    next(err);
  }
}

export async function getLowStockProducts(req, res, next) {
  try {
    const products = await Product.find({
      $expr: { $lte: ['$stock', '$lowStockThreshold'] },
    }).sort({ stock: 1 });
    res.json({ products });
  } catch (err) {
    next(err);
  }
}
