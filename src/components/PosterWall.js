import React, { useState } from 'react';
import { rpdbPosterUrl } from '../utils/media';
import './PosterWall.css';

/**
 * Poster sources, in order: RPDb (rating poster) -> TMDb poster -> title tile.
 * Each poster tracks its own fallback step, so one broken image never
 * hides the rest.
 */
const Poster = ({ movie, rank, rpdbKey, tmdb }) => {
  const sources = [rpdbPosterUrl(rpdbKey, movie.id), tmdb?.poster].filter(Boolean);
  const [step, setStep] = useState(0);
  const src = sources[step];

  return (
    <li className="poster">
      <span className="poster-rank" aria-hidden="true">
        {rank}
      </span>
      <div className="poster-frame">
        {src ? (
          <img
            src={src}
            alt={`${movie.title} poster`}
            crossOrigin="anonymous"
            decoding="async"
            onError={() => setStep((s) => s + 1)}
          />
        ) : (
          <div className="poster-placeholder">{movie.title}</div>
        )}
      </div>
      <p className="poster-title">{movie.title}</p>
      <p className="poster-rating">
        You: <strong>{movie.rating}</strong>/10
      </p>
    </li>
  );
};

// Why TMDb data is missing, when the user gave a key that did not work.
const MEDIA_NOTES = {
  'invalid-key': 'TMDb rejected your key, so there is no backdrop. Check it under "Your API keys".',
  error: 'TMDb did not answer, so there is no backdrop. Posters still come from RPDb.',
};

const PosterWall = ({ movies, rpdbKey, media }) => {
  if (!movies?.length) return null;
  const byId = media.status === 'done' ? media.byId : {};
  const note = media.status === 'done' ? MEDIA_NOTES[media.result] : null;

  return (
    <section className="poster-wall" aria-labelledby="poster-wall-title">
      <h2 id="poster-wall-title" className="section-title">
        Your top {movies.length === 1 ? 'title' : `${movies.length}`}
      </h2>
      <ol className="poster-grid">
        {movies.map((movie, i) => (
          <Poster
            // Remount when the source set changes so the fallback step restarts.
            key={`${movie.id}-${byId[movie.id]?.poster ? 't' : 'n'}`}
            movie={movie}
            rank={i + 1}
            rpdbKey={rpdbKey}
            tmdb={byId[movie.id]}
          />
        ))}
      </ol>
      {note && (
        <p className="poster-note" role="status">
          {note}
        </p>
      )}
    </section>
  );
};

export default PosterWall;
