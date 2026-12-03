import React, { useState } from 'react';
import { rpdbPosterUrl } from '../utils/media';

/**
 * One poster with a fallback chain: RPDb (rating poster) -> TMDb poster ->
 * a title tile. Each poster tracks its own step, so one broken image never
 * hides the rest. Parents pass a `key` that changes with the sources, so the
 * step restarts when TMDb data arrives.
 */
const PosterImage = ({ id, title, rpdbKey, tmdbPoster, className = '', alt, onLoad }) => {
  const sources = [rpdbPosterUrl(rpdbKey, id), tmdbPoster].filter(Boolean);
  const [step, setStep] = useState(0);
  const src = sources[step];

  if (!src) {
    return (
      <div className={`poster-tile ${className}`} role={alt === '' ? undefined : 'img'} aria-label={alt === '' ? undefined : title}>
        <span>{title}</span>
      </div>
    );
  }

  return (
    <img
      className={className}
      src={src}
      alt={alt ?? `${title} poster`}
      crossOrigin="anonymous"
      decoding="async"
      draggable="false"
      onLoad={onLoad}
      onError={() => setStep((s) => s + 1)}
    />
  );
};

export default PosterImage;
