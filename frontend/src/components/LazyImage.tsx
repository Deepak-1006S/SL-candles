import { useState } from 'react';

interface LazyImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackClassName?: string;
}

const PLACEHOLDER_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><rect width="400" height="400" fill="#f3ead8"/><g transform="translate(200,200)" fill="none" stroke="#c9a24b" stroke-width="2"><circle r="40"/><line x1="0" y1="-55" x2="0" y2="-70"/></g></svg>`
  );

/**
 * Image with native lazy loading and a graceful fallback if the URL is
 * broken or fails to load, so the UI never shows a broken-image icon.
 */
export default function LazyImage({ src, alt, className = '', fallbackClassName = '' }: LazyImageProps) {
  const [errored, setErrored] = useState(false);

  return (
    <img
      src={errored || !src ? PLACEHOLDER_SVG : src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setErrored(true)}
      className={errored || !src ? `${className} ${fallbackClassName} object-contain p-8 opacity-60` : className}
    />
  );
}
