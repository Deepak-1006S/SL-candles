/* eslint-disable no-console */
// Runs after `vite build` to generate dist/sitemap.xml and dist/robots.txt
// using the live product catalog, so the sitemap always reflects what's
// actually in the store at deploy time.
//
// Uses VITE_SITE_URL (the public frontend domain) and VITE_API_URL (the
// backend API) from the build environment. If either is missing, falls
// back to placeholder values and static pages only, rather than failing
// the whole build.

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, '..', 'dist');

const siteUrl = (process.env.VITE_SITE_URL || 'https://www.slhandmadecandles.com').replace(/\/$/, '');
const apiUrl = (process.env.VITE_API_URL || '').replace(/\/$/, '');

const STATIC_PAGES = ['', '/shop', '/about', '/track-order'];

async function fetchAllProductSlugs() {
  if (!apiUrl) return [];
  try {
    const res = await fetch(`${apiUrl}/products?limit=100`);
    if (!res.ok) return [];
    const data = await res.json();
    return (data.items || []).map((p) => p.slug);
  } catch (err) {
    console.warn('[seo] Could not fetch products for sitemap (this is fine for a local build):', err.message);
    return [];
  }
}

async function main() {
  if (!fs.existsSync(distDir)) {
    console.warn('[seo] dist/ not found — skipping sitemap generation (did `vite build` run?).');
    return;
  }

  const slugs = await fetchAllProductSlugs();

  const urls = [
    ...STATIC_PAGES.map((p) => `${siteUrl}${p}`),
    ...slugs.map((slug) => `${siteUrl}/product/${slug}`),
  ];

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${u}</loc></url>`)
    .join('\n')}\n</urlset>\n`;

  fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemap);

  const robots = `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /admin/\n\nSitemap: ${siteUrl}/sitemap.xml\n`;
  fs.writeFileSync(path.join(distDir, 'robots.txt'), robots);

  console.log(`[seo] Generated sitemap.xml with ${urls.length} URL(s) and robots.txt.`);
}

main();
