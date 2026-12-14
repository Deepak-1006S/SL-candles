import { Router } from 'express';
import Product from '../models/Product.js';

const router = Router();

/**
 * Dynamically generated sitemap, including every available product.
 * SITE_URL should be set to the public frontend domain in production
 * (falls back to CLIENT_URL from env if not explicitly provided).
 */
router.get('/sitemap.xml', async (req, res, next) => {
  try {
    const siteUrl = (process.env.SITE_URL || req.app.get('clientUrlForSeo') || '').replace(/\/$/, '');
    const products = await Product.find({ isAvailable: true }).select('slug updatedAt').lean();

    const staticPages = ['', '/shop', '/about', '/track-order'];

    const urls = [
      ...staticPages.map((p) => `${siteUrl}${p}`),
      ...products.map((p) => `${siteUrl}/product/${p.slug}`),
    ];

    const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map((u) => `  <url><loc>${u}</loc></url>`)
      .join('\n')}\n</urlset>`;

    res.set('Content-Type', 'application/xml');
    res.send(body);
  } catch (err) {
    next(err);
  }
});

router.get('/robots.txt', (req, res) => {
  const siteUrl = (process.env.SITE_URL || '').replace(/\/$/, '');
  res.type('text/plain').send(
    `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /admin/\n\nSitemap: ${siteUrl}/sitemap.xml\n`
  );
});

export default router;
