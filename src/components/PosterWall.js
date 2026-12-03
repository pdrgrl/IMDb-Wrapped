import React from 'react';
import PosterImage from './PosterImage';
import './PosterWall.css';

const POSTERS = 5;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// "2026-08-03" -> "3 Aug".
const ratedOn = (date) => {
  const m = /^\d{4}-(\d{2})-(\d{2})/.exec(date || '');
  return m ? `${parseInt(m[2], 10)} ${MONTHS[parseInt(m[1], 10) - 1]}` : '';
};

const imdb = (n) => (n > 0 ? `IMDb ${n.toFixed(1)}` : '');

const Poster = ({ title, rpdbKey, tmdb }) => (
  <li className="poster">
    <div className="poster-frame">
      <PosterImage id={title.id} title={title.title} rpdbKey={rpdbKey} tmdbPoster={tmdb?.poster} />
    </div>
    <p className="poster-title">{title.title}</p>
    {/* IMDb's score is on the RPDb poster itself; only yours goes here. */}
    <p className="poster-rating">
      You <strong>{title.rating}</strong>
      {title.dateRated && <span className="poster-date">, rated {ratedOn(title.dateRated)}</span>}
    </p>
  </li>
);

// One kind (films or series): five posters, then the rest as a list.
const Group = ({ heading, titles, rpdbKey, byId }) => {
  if (!titles.length) return null;
  const shown = titles.slice(0, POSTERS);
  const rest = titles.slice(POSTERS);
  return (
    <div className="favourites-group">
      <h3 className="favourites-heading">{heading}</h3>
      <ol className="poster-grid">
        {shown.map((t) => (
          <Poster
            // Remount when the source set changes so the fallback step restarts.
            key={`${t.id}-${byId[t.id]?.poster ? 't' : 'n'}`}
            title={t}
            rpdbKey={rpdbKey}
            tmdb={byId[t.id]}
          />
        ))}
      </ol>
      {rest.length > 0 && (
        <ol className="score-list" aria-label={`More ${heading.toLowerCase()}`}>
          {rest.map((t) => (
            <li key={t.id}>
              <span className="score-list-title">{t.title}</span>
              <span className="score-list-you">You {t.rating}</span>
              <span className="score-list-imdb">{imdb(t.imdbRating)}</span>
              <span className="score-list-date">{ratedOn(t.dateRated)}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
};

// Why TMDb data is missing, when the user gave a key that did not work.
const MEDIA_NOTES = {
  'invalid-key': 'TMDb rejected your key, so there is no backdrop. Check it under "Keys" at the top.',
  error: 'TMDb did not answer, so there is no backdrop. Posters still come from RPDb.',
};

/**
 * Favourites from statsEngine.favouritesOf: your 10 highest-scored films and
 * 10 series (no episodes), shown newest rated first. No rank numbers: most
 * favourites share a score.
 */
const PosterWall = ({ favourites, rpdbKey, media }) => {
  const films = favourites?.films || [];
  const series = favourites?.series || [];
  if (!films.length && !series.length) return null;
  const byId = media.status === 'done' ? media.byId : {};
  const note = media.status === 'done' ? MEDIA_NOTES[media.result] : null;

  return (
    <section className="poster-wall report-block" aria-labelledby="poster-wall-title">
      <h2 id="poster-wall-title" className="section-title">
        Your favourites
      </h2>
      <p className="block-intro">Your highest scores this year, newest first.</p>
      <Group heading="Films" titles={films} rpdbKey={rpdbKey} byId={byId} />
      <Group heading="Series" titles={series} rpdbKey={rpdbKey} byId={byId} />
      {note && (
        <p className="poster-note" role="status">
          {note}
        </p>
      )}
    </section>
  );
};

export default PosterWall;
