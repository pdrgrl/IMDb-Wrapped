import React from 'react';
import GenreChart from './GenreChart';
import RatingChart from './RatingChart';
import './StatsSection.css';

// How you compare with IMDb on the same titles (band set in statsEngine).
const COMPARISON = {
  'in-step': 'In step with IMDb',
  harsher: 'Harsher than IMDb',
  generous: 'More generous than IMDb',
};

// Absolute scoring habit, from your own average (not compared with IMDb).
const SCORER = {
  Generous: 'A high scorer',
  Balanced: 'A mid-range scorer',
  Critical: 'A tough scorer',
};

// IMDb's title types in British English: [one, many].
const TYPE_WORDS = {
  Movie: ['film', 'films'],
  'TV Movie': ['TV film', 'TV films'],
  'TV Series': ['series', 'series'],
  'TV Mini Series': ['mini-series', 'mini-series'],
  'TV Episode': ['episode', 'episodes'],
  'TV Special': ['TV special', 'TV specials'],
  'TV Short': ['short', 'shorts'],
  Short: ['short', 'shorts'],
  Video: ['video', 'videos'],
  'Video Game': ['video game', 'video games'],
};

// "Movie" -> "6 films", "TV Series" -> "1 series".
const typeCount = ({ type, count }) => {
  const [one, many] = TYPE_WORDS[type] || [type.toLowerCase(), `${type.toLowerCase()}s`];
  return `${count} ${count === 1 ? one : many}`;
};

const plural = (n, word) => `${n.toLocaleString('en-GB')} ${n === 1 ? word : `${word}s`}`;

// Median years between release and your rating.
const age = (years) => (years == null ? null : years === 0 ? 'Same year' : `${years} ${years === 1 ? 'year' : 'years'} old`);

/**
 * The details page: four short parts, no card grid.
 *   The numbers -> Genres and scores -> Directors and decades -> Your shows -> Then and now.
 * (Top posters and patterns are their own sections in WrappedReport.)
 */
const StatsSection = ({ stats }) => {
  const gap = Number(stats.ratingDifference);
  const numbers = [
    {
      label: 'Titles rated',
      value: stats.totalMovies,
      note: (stats.contentTypes || []).map(typeCount).join(', '),
    },
    {
      label: 'Your average',
      value: stats.averageRating,
      note: SCORER[stats.ratingTendency] || SCORER.Balanced,
    },
    stats.avgImdbRating && {
      label: 'IMDb average',
      value: stats.avgImdbRating,
      note: `${COMPARISON[stats.imdbComparison]} (${gap > 0 ? '+' : ''}${stats.ratingDifference})`,
      accent: true,
    },
    stats.deepCuts?.count > 0 && {
      label: 'Deep cuts',
      value: `${stats.deepCuts.share}%`,
      note: 'Under 10,000 votes on IMDb',
    },
    stats.hasRuntimeData && {
      label: 'Hours watched',
      value: Math.round(stats.totalHoursWatched),
      note: `About ${(stats.totalHoursWatched / 24).toFixed(1)} days`,
    },
  ].filter(Boolean);

  const directors = (stats.topDirectors || []).slice(0, 5);
  const shows = (stats.topShows || []).slice(0, 5);
  const tn = stats.thenAndNow;
  const decades = (stats.decadeStats || []).slice(0, 5);

  return (
    <>
      <section className="report-block" aria-labelledby="numbers-title">
        <h2 id="numbers-title" className="section-title">
          The numbers
        </h2>
        <dl className="numbers">
          {numbers.map((n) => (
            <div key={n.label} className="number">
              <dt>{n.label}</dt>
              <dd className={`number-value display${n.accent ? ' is-accent' : ''}`}>{n.value}</dd>
              {n.note && <dd className="number-note">{n.note}</dd>}
            </div>
          ))}
        </dl>
      </section>

      <section className="report-block" aria-labelledby="scores-title">
        <h2 id="scores-title" className="section-title">
          Genres and scores
        </h2>
        <div className="report-pair">
          <GenreChart genres={(stats.topGenres || []).slice(0, 6)} />
          <RatingChart distribution={stats.ratingDistribution} />
        </div>
      </section>

      {(directors.length > 0 || decades.length > 0) && (
        <section className="report-block" aria-labelledby="people-title">
          <h2 id="people-title" className="section-title">
            Directors and decades
          </h2>
          <div className="report-pair">
            {directors.length > 0 && (
              <div>
                <h3 className="block-title">Top directors</h3>
                <ol className="ranked">
                  {directors.map((d) => (
                    <li key={d.name}>
                      <span className="ranked-name">{d.name}</span>
                      <span className="ranked-count">{plural(d.count, 'title')}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
            {decades.length > 0 && (
              <div>
                <h3 className="block-title">Release decades</h3>
                <ol className="ranked">
                  {decades.map((d) => (
                    <li key={d.decade}>
                      <span className="ranked-name">{d.decade}s</span>
                      <span className="ranked-count">{plural(d.count, 'title')}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        </section>
      )}

      {shows.length > 0 && (
        <section className="report-block" aria-labelledby="shows-title">
          <h2 id="shows-title" className="section-title">
            Your shows
          </h2>
          <p className="block-intro">Episodes you rated, grouped by show.</p>
          <ol className="ranked shows">
            {shows.map((s) => (
              <li key={s.name}>
                <span className="ranked-name">
                  {s.name}
                  <span className="ranked-sub">
                    Best: {s.best.title} ({s.best.rating})
                  </span>
                </span>
                <span className="ranked-count">
                  {plural(s.episodes, 'episode')}, average {s.average}
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {tn && (
        <section className="report-block" aria-labelledby="then-title">
          <h2 id="then-title" className="section-title">
            Then and now
          </h2>
          <p className="block-intro">
            {stats.year} against {tn.prevYear}, the last earlier year you rated anything.
          </p>
          <table className="compare">
            <thead>
              <tr>
                <td />
                <th scope="col">{tn.prevYear}</th>
                <th scope="col" className="is-now">
                  {stats.year}
                </th>
              </tr>
            </thead>
            <tbody>
              {[
                ['Titles rated', tn.then.count, tn.now.count],
                ['Your average', tn.then.average, tn.now.average],
                ['Top genre', tn.then.topGenre, tn.now.topGenre],
                ['Typical title age', age(tn.then.medianAge), age(tn.now.medianAge)],
              ].map(([label, then, now]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  <td>{then ?? '-'}</td>
                  <td className="is-now">{now ?? '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="block-foot">
            {plural(tn.since.count, 'title')} rated since {tn.since.year}.
            {stats.busiestDay &&
              ` Your busiest day in ${stats.year}: ${stats.busiestDay.label}, ${plural(stats.busiestDay.count, 'title')}.`}
          </p>
        </section>
      )}
    </>
  );
};

export default StatsSection;
