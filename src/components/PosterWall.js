import React from 'react';
import PosterImage from './PosterImage';
import './PosterWall.css';

const POSTERS = 5;

const Poster = ({ movie, rpdbKey, tmdb }) => (
  <li className="poster">
    <div className="poster-frame">
      <PosterImage id={movie.id} title={movie.title} rpdbKey={rpdbKey} tmdbPoster={tmdb?.poster} />
    </div>
    <p className="poster-title">{movie.title}</p>
    <p className="poster-rating">
      You <strong>{movie.rating}</strong>
      {movie.imdbRating > 0 && <span>, IMDb {movie.imdbRating.toFixed(1)}</span>}
    </p>
  </li>
);

// Why TMDb data is missing, when the user gave a key that did not work.
const MEDIA_NOTES = {
  'invalid-key': 'TMDb rejected your key, so there is no backdrop. Check it under "Keys" at the top.',
  error: 'TMDb did not answer, so there is no backdrop. Posters still come from RPDb.',
};

/**
 * Favourites from statsEngine.rankFavourites: no episodes, ties broken by how
 * far you rated a title above IMDb. No rank numbers: most of a year's
 * favourites share a score, so a 1-to-10 ranking would be invented.
 */
const PosterWall = ({ movies, rpdbKey, media }) => {
  if (!movies?.length) return null;
  const byId = media.status === 'done' ? media.byId : {};
  const note = media.status === 'done' ? MEDIA_NOTES[media.result] : null;
  const shown = movies.slice(0, POSTERS);
  const rest = movies.slice(POSTERS);

  return (
    <section className="poster-wall report-block" aria-labelledby="poster-wall-title">
      <h2 id="poster-wall-title" className="section-title">
        {shown.length === 1 ? 'Your favourite' : 'Your favourites'}
      </h2>
      <p className="block-intro">Your highest scores. Ties go to the titles you rated furthest above IMDb.</p>
      <ol className="poster-grid">
        {shown.map((movie) => (
          <Poster
            // Remount when the source set changes so the fallback step restarts.
            key={`${movie.id}-${byId[movie.id]?.poster ? 't' : 'n'}`}
            movie={movie}
            rpdbKey={rpdbKey}
            tmdb={byId[movie.id]}
          />
        ))}
      </ol>
      {rest.length > 0 && (
        <>
          <h3 className="block-title">Close behind</h3>
          <ol className="score-list">
            {rest.map((m) => (
              <li key={m.id}>
                <span className="score-list-title">{m.title}</span>
                <span className="score-list-you">You {m.rating}</span>
                <span className="score-list-imdb">{m.imdbRating > 0 ? `IMDb ${m.imdbRating.toFixed(1)}` : ''}</span>
              </li>
            ))}
          </ol>
        </>
      )}
      {note && (
        <p className="poster-note" role="status">
          {note}
        </p>
      )}
    </section>
  );
};

export default PosterWall;
