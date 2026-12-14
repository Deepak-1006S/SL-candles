/* eslint-disable no-console */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import Admin from '../models/Admin.js';
import Product from '../models/Product.js';
import SiteSettings from '../models/SiteSettings.js';
import { uniqueSlug } from '../utils/slugify.js';
import { uploadImageBuffer } from '../config/cloudinary.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SEED_IMAGES_DIR = path.join(__dirname, '..', '..', 'public', 'seed-images');

const cloudinaryConfigured = Boolean(
  env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret
);

async function resolveImage(filename) {
  const filePath = path.join(SEED_IMAGES_DIR, filename);
  if (cloudinaryConfigured && fs.existsSync(filePath)) {
    try {
      const buffer = fs.readFileSync(filePath);
      const result = await uploadImageBuffer(buffer, 'sl-handmade-candles/seed');
      return { url: result.url, publicId: result.publicId };
    } catch (err) {
      console.warn(`[seed] Cloudinary upload failed for ${filename}, falling back to local static file:`, err.message);
    }
  }
  return { url: `${env.backendPublicUrl}/static/seed-images/${filename}` };
}

async function seedAdmins() {
  if (env.adminEmails.length === 0) {
    console.warn('[seed] No ADMIN_EMAILS configured — skipping admin creation.');
    return;
  }
  if (!env.initialAdminPassword) {
    console.warn('[seed] INITIAL_ADMIN_PASSWORD is not set — skipping admin creation.');
    return;
  }

  for (const email of env.adminEmails) {
    // eslint-disable-next-line no-await-in-loop
    const existing = await Admin.findOne({ email });
    if (existing) {
      console.log(`[seed] Admin already exists: ${email} (skipped)`);
      // eslint-disable-next-line no-continue
      continue;
    }
    const admin = new Admin({ email, name: '', mustChangePassword: true });
    // eslint-disable-next-line no-await-in-loop
    await admin.setPassword(env.initialAdminPassword);
    // eslint-disable-next-line no-await-in-loop
    await admin.save();
    console.log(`[seed] Created admin account: ${email} (must change password on first login)`);
  }
}

async function seedSettings() {
  const settings = await SiteSettings.getSingleton();
  settings.currency = env.defaults.currency;
  settings.shippingCharge = env.defaults.shippingCharge;
  settings.freeShippingThreshold = env.defaults.freeShippingThreshold;
  settings.codEnabled = true;
  settings.manualPaymentEnabled = false;
  await settings.save();
  console.log('[seed] Site settings ready.');
}

const SAMPLE_PRODUCTS = [
  {
    name: 'Bloom Rose Candle',
    image: 'bloom-rose-candle.jpeg',
    description:
      'A hand-poured rose-shaped candle with delicately sculpted petals. Available in blush pink and soft ivory, it brings a romantic, floral centerpiece to any room while filling the space with a gentle rose fragrance.',
    price: 549,
    category: 'Floral Candles',
    fragrance: 'Rose & Peony',
    waxType: 'Soy Wax',
    sizeLabel: 'Medium',
    weightGrams: 220,
    burnTimeHours: 25,
    stock: 30,
    lowStockThreshold: 5,
    isFeatured: true,
    isBestSeller: true,
  },
  {
    name: 'Bubble Cube Candle',
    image: 'bubble-cube-candle.jpeg',
    description:
      'Our signature bubble-cube candle, hand-poured in smooth ivory soy wax. The playful, tactile bubble texture makes it a modern statement piece for coffee tables, shelves, and gifting.',
    price: 499,
    category: 'Decorative Candles',
    fragrance: 'Vanilla Sandalwood',
    waxType: 'Soy Wax',
    sizeLabel: 'Medium',
    weightGrams: 260,
    burnTimeHours: 30,
    stock: 25,
    lowStockThreshold: 5,
    isFeatured: true,
    isNewArrival: true,
  },
  {
    name: 'Rose Petal Jar Candle',
    image: 'rose-petal-jar-candle.jpeg',
    description:
      'A classic glass jar candle finished with real dried rose petals pressed into the wax surface. Poured in creamy soy wax with a cotton wick for a clean, even burn and a warm floral scent.',
    price: 399,
    category: 'Jar Candles',
    fragrance: 'Rose & Vanilla',
    waxType: 'Soy Wax',
    sizeLabel: 'Small (200g)',
    weightGrams: 200,
    burnTimeHours: 35,
    stock: 40,
    lowStockThreshold: 8,
    isBestSeller: true,
  },
  {
    name: 'Sweetheart Candle Duo',
    image: 'sweetheart-candle.jpeg',
    description:
      'A pair of heart-shaped candles in pink and ivory soy wax, perfect for anniversaries, Valentine’s Day, or as a thoughtful gift set. Each heart burns cleanly with a soft cotton wick.',
    price: 599,
    category: 'Gift Sets',
    fragrance: 'Cherry Blossom',
    waxType: 'Soy Wax',
    sizeLabel: 'Set of 2',
    weightGrams: 300,
    burnTimeHours: 20,
    stock: 5,
    lowStockThreshold: 5,
    isNewArrival: true,
  },
];

async function seedProducts() {
  for (const sample of SAMPLE_PRODUCTS) {
    // eslint-disable-next-line no-await-in-loop
    const existing = await Product.findOne({ name: sample.name });
    if (existing) {
      console.log(`[seed] Product already exists: ${sample.name} (skipped)`);
      // eslint-disable-next-line no-continue
      continue;
    }

    // eslint-disable-next-line no-await-in-loop
    const image = await resolveImage(sample.image);
    // eslint-disable-next-line no-await-in-loop
    const slug = await uniqueSlug(Product, sample.name);

    // eslint-disable-next-line no-await-in-loop
    await Product.create({
      name: sample.name,
      slug,
      description: sample.description,
      price: sample.price,
      category: sample.category,
      fragrance: sample.fragrance,
      waxType: sample.waxType,
      sizeLabel: sample.sizeLabel,
      weightGrams: sample.weightGrams,
      burnTimeHours: sample.burnTimeHours,
      images: [image],
      stock: sample.stock,
      lowStockThreshold: sample.lowStockThreshold,
      isAvailable: true,
      isFeatured: Boolean(sample.isFeatured),
      isBestSeller: Boolean(sample.isBestSeller),
      isNewArrival: Boolean(sample.isNewArrival),
    });
    console.log(`[seed] Created product: ${sample.name}`);
  }
}

async function run() {
  console.log(`[seed] Connecting to MongoDB...`);
  await connectDB();

  if (!cloudinaryConfigured) {
    console.warn(
      '[seed] Cloudinary is not configured — sample product images will be served from this backend\'s /static route instead. Configure Cloudinary and re-run the seed script (or re-upload images from the admin dashboard) before going live.'
    );
  }

  await seedAdmins();
  await seedSettings();
  await seedProducts();

  console.log('[seed] Done.');
  await disconnectDB();
  process.exit(0);
}

run().catch(async (err) => {
  console.error('[seed] Failed:', err);
  await disconnectDB().catch(() => {});
  process.exit(1);
});
