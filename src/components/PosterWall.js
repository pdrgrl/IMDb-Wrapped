import React from 'react';
import PosterImage from './PosterImage';
import './PosterWall.css';

const Poster = ({ movie, rank, rpdbKey, tmdb }) => (
  <li className="poster">
    <span className="poster-rank" aria-hidden="true">
      {rank}
    </span>
    <div className="poster-frame">
      <PosterImage id={movie.id} title={movie.title} rpdbKey={rpdbKey} tmdbPoster={tmdb?.poster} />
    </div>
    <p className="poster-title">{movie.title}</p>
    <p className="poster-rating">
      You: <strong>{movie.rating}</strong>/10
    </p>
  </li>
);

// Why TMDb data is missing, when the user gave a key that did not work.
const MEDIA_NOTES = {
  'invalid-key': 'TMDb rejected your key, so there is no backdrop. Check it under "Keys" at the top.',
  error: 'TMDb did not answer, so there is no backdrop. Posters still come from RPDb.',
};

const PosterWall = ({ movies, rpdbKey, media }) => {
  if (!movies?.length) return null;
  const byId = media.status === 'done' ? media.byId : {};
  const note = media.status === 'done' ? MEDIA_NOTES[media.result] : null;

  return (
    <section className="poster-wall report-block" aria-labelledby="poster-wall-title">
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
