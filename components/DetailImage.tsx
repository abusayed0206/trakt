/* eslint-disable @next/next/no-img-element */
'use client';

import { useState } from 'react';

export default function DetailImage({
  sources,
  alt,
  className,
  eager = false,
  placeholder = true,
}: {
  sources: (string | null)[];
  alt: string;
  className: string;
  eager?: boolean;
  placeholder?: boolean;
}) {
  const urls = [...new Set(sources.filter((url): url is string => Boolean(url)))];
  return (
    <ImageWithFallback key={urls.join('|')} urls={urls} alt={alt} className={className} eager={eager} placeholder={placeholder} />
  );
}

function ImageWithFallback({
  urls, alt, className, eager, placeholder,
}: {
  urls: string[];
  alt: string;
  className: string;
  eager: boolean;
  placeholder: boolean;
}) {
  const [attempt, setAttempt] = useState(0);
  const src = urls[attempt];

  if (!src) {
    return placeholder ? (
      <div className={`${className} grid place-items-center text-xs text-zinc-400`} role={alt ? 'img' : undefined} aria-label={alt ? `${alt} unavailable` : undefined}>
        <span aria-hidden="true">No image</span>
      </div>
    ) : null;
  }

  return (
    <img
      key={src}
      src={src}
      alt={alt}
      className={className}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setAttempt(index => index + 1)}
    />
  );
}
