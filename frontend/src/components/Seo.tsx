import { useEffect } from 'react';

interface SeoProps {
  title: string;
  description?: string;
  image?: string;
}

/**
 * Lightweight, dependency-free SEO helper that updates the document title
 * and meta description/Open Graph tags per page (no react-helmet needed
 * for a project this size).
 */
export default function Seo({ title, description, image }: SeoProps) {
  useEffect(() => {
    const fullTitle = `${title} | SL Handmade Candles`;
    document.title = fullTitle;

    const setMeta = (selector: string, attr: string, value: string) => {
      let el = document.querySelector(selector) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement('meta');
        const [, attrName, attrValue] = selector.match(/\[(.+?)="(.+?)"\]/) || [];
        if (attrName && attrValue) el.setAttribute(attrName, attrValue);
        document.head.appendChild(el);
      }
      el.setAttribute(attr, value);
    };

    if (description) {
      setMeta('meta[name="description"]', 'content', description);
      setMeta('meta[property="og:description"]', 'content', description);
    }
    setMeta('meta[property="og:title"]', 'content', fullTitle);
    if (image) {
      setMeta('meta[property="og:image"]', 'content', image);
    }
  }, [title, description, image]);

  return null;
}
