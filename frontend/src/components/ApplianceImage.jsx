import { useState } from 'react';

const fallback = `${import.meta.env.BASE_URL}categories/refrigerators.webp`;
// A real local image fallback, followed by a bundled SVG if that asset also fails.
export default function ApplianceImage({ src, alt, className = '', ...props }) {
  const [failedSource, setFailedSource] = useState(null);
  const [fallbackFailed, setFallbackFailed] = useState(false);
  const isFallback = !src || failedSource === src;
  return <img {...props} className={className} alt={isFallback ? `${alt} — illustrative appliance image` : alt}
    src={isFallback ? (fallbackFailed ? `${import.meta.env.BASE_URL}appliance-fallback.svg` : fallback) : src}
    loading="lazy" decoding="async" onError={() => {
      if (!isFallback) setFailedSource(src);
      else setFallbackFailed(true);
    }} />;
}
