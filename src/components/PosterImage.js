import React, { useState } from 'react';
import { rpdbPosterUrl } from '../utils/media';

/**
 * One poster with a fallback chain, then a title tile.
 *   prefer="rpdb" (default): RPDb rating poster -> TMDb poster. For the report.
 *   prefer="tmdb": clean TMDb art -> RPDb. For the Story wall and share card,
 *   where RPDb's ratings banner fights the artwork.
 * pending: TMDb data is still loading; show an empty tile instead of flashing
 * the fallback first.
 * Each poster tracks its own step, so one broken image never hides the rest.
 * Parents pass a `key` that changes with the sources, so the step restarts
 * when TMDb data arrives.
 */
const PosterImage = ({ id, title, rpdbKey, tmdbPoster, prefer = 'rpdb', pending = false, className = '', alt, onLoad }) => {
  const rpdb = rpdbPosterUrl(rpdbKey, id);
  const sources = (prefer === 'tmdb' ? [tmdbPoster, rpdb] : [rpdb, tmdbPoster]).filter(Boolean);
  const [step, setStep] = useState(0);
  const src = sources[step];

  if (pending) return <div className={`poster-tile is-pending ${className}`} aria-hidden="true" />;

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
