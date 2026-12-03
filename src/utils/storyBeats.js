import { groupOf } from './titleTypes';

/**
 * Story mode beats (src/components/story/StoryView.js).
 *
 * Pure: takes the year's titles and stats, returns the wall and the beats.
 * A beat is skipped when its data is missing, so short or sparse years
 * still read as a complete story.
 *
 * Beat: { id, label, headline: [text, emphasis, text], body, spot: [ids], focus: id|null }
 *   spot  = titles lit on the wall (empty = whole wall lit)
 *   focus = the title the wall centres and zooms on (null = no zoom)
 */

export const WALL_CAP = 40;

// Stable pseudo-random order, so the wall looks like a mosaic, not a ranking,
// and stays the same between renders.
const hash = (text) => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

/**
 * Up to WALL_CAP titles. Titles that a beat spotlights are always included;
 * the rest are the highest rated.
 */
export const buildWall = (titles, mustInclude = []) => {
  const must = new Set(mustInclude.filter(Boolean));
  // Episodes go last: they would fill the wall with stills of one show.
  const ep = (t) => (t.titleType === 'TV Episode' ? 1 : 0);
  const ranked = [...titles].sort(
    (a, b) => ep(a) - ep(b) || b.rating - a.rating || (b.numVotes || 0) - (a.numVotes || 0)
  );
  const picked = [...ranked.filter((t) => must.has(t.id)), ...ranked.filter((t) => !must.has(t.id))].slice(0, WALL_CAP);
  return picked.sort((a, b) => hash(a.id) - hash(b.id));
};

export const buildBeats = ({ titles, stats, role, year, insights }) => {
  const n = titles.length;
  const top = stats.topRatedMovies?.[0] || stats.highestRated || null;
  const topKind = top ? groupOf(top.titleType) : null;
  // Best of the other main group (series when #1 is a film, and back).
  const other = top
    ? (stats.topRatedMovies || []).find((m) => {
        const k = groupOf(m.titleType).key;
        return k !== topKind.key && (k === 'films' || k === 'series');
      })
    : null;
  const genre = stats.topGenres?.[0] || null;
  const tens = titles.filter((t) => t.rating === 10);
  const split = stats.biggestDisagreement;
  const splitTitle = split && Math.abs(split.gap) >= 1 ? titles.find((t) => t.title === split.title) : null;
  const show = stats.topShows?.[0]?.episodes >= 5 ? stats.topShows[0] : null;
  const tn = stats.thenAndNow?.then.count >= 10 ? stats.thenAndNow : null;
  const aiInsight = insights?.status === 'done' && insights.source === 'ai' ? insights.items?.[0] : null;

  const beats = [];

  beats.push({
    id: 'open',
    label: `Your ${year} on IMDb`,
    headline: ['', `${n} ${n === 1 ? 'title' : 'titles'}`, ' rated.'],
    body: [
      // The mix only when there is more than one kind.
      stats.typeMix?.includes(' and ') ? `${stats.typeMix}.` : '',
      stats.hasRuntimeData ? `About ${stats.totalHoursWatched} hours of watching.` : '',
      'Here is how your year looked.',
    ]
      .filter(Boolean)
      .join(' '),
    spot: [],
    focus: null,
  });

  if (top) {
    const topId = top.id || titles.find((t) => t.title === top.title)?.id;
    beats.push({
      id: 'top',
      label: `Your number one ${topKind.one}`,
      headline: ['', top.title, ''],
      body: top.imdbRating
        ? `You gave it ${top.rating}. The IMDb crowd gives it ${top.imdbRating}.`
        : `You gave it ${top.rating}.`,
      spot: [topId],
      focus: topId,
    });
  }

  if (other) {
    const otherKind = groupOf(other.titleType);
    beats.push({
      id: 'other',
      label: `Your number one ${otherKind.one}`,
      headline: ['', other.title, ''],
      body: other.imdbRating
        ? `You gave it ${other.rating}. The IMDb crowd gives it ${other.imdbRating}.`
        : `You gave it ${other.rating}.`,
      spot: [other.id],
      focus: other.id,
    });
  }

  if (genre && n > 1) {
    const ids = titles.filter((t) => t.genres?.includes(genre.name)).map((t) => t.id);
    beats.push({
      id: 'genre',
      label: 'Your top genre',
      headline: ['', genre.name, ' led your year.'],
      body: `${genre.count} of your ${n} titles.`,
      spot: ids,
      focus: null,
    });
  }

  if (tens.length >= 2) {
    beats.push({
      id: 'tens',
      label: 'Perfect scores',
      headline: ['', `${tens.length} perfect 10s`, '.'],
      body: tens
        .slice(0, 3)
        .map((t) => t.title)
        .join(', ') + (tens.length > 3 ? ` and ${tens.length - 3} more.` : '.'),
      spot: tens.map((t) => t.id),
      focus: null,
    });
  }

  if (show) {
    beats.push({
      id: 'show',
      label: 'Your most-rated show',
      headline: ['You rated ', `${show.episodes} episodes`, ` of ${show.name}.`],
      body: `Your average across them: ${show.average}. Your best: ${show.best.title} (${show.best.rating}).`,
      spot: [],
      focus: null,
    });
  }

  if (splitTitle) {
    beats.push({
      id: 'split',
      label: 'Your biggest split with IMDb',
      headline: [`${splitTitle.title}: `, `you ${split.rating}`, `, the crowd ${split.imdbRating}.`],
      body: 'Of everything you rated this year, this is where you and IMDb disagreed most.',
      spot: [splitTitle.id],
      focus: splitTitle.id,
    });
  }

  if (aiInsight) {
    beats.push({
      id: 'insight',
      label: 'A pattern the AI found',
      headline: ['', aiInsight.headline, ''],
      body: aiInsight.detail,
      spot: [],
      focus: null,
    });
  }

  if (tn) {
    const { change, prevYear, then, now } = tn;
    const avg =
      then.average === now.average
        ? `Your average held at ${now.average}.`
        : `Your average went from ${then.average} to ${now.average}.`;
    const genre = then.topGenre && now.topGenre && then.topGenre !== now.topGenre
      ? ` Your top genre moved from ${then.topGenre} to ${now.topGenre}.`
      : '';
    beats.push({
      id: 'then',
      label: `${year} against ${prevYear}`,
      headline:
        change === 0
          ? ['', 'As many titles', ` as ${prevYear}.`]
          : ['', `${Math.abs(change)}% ${change > 0 ? 'more' : 'fewer'}`, ` titles than ${prevYear}.`],
      body: avg + genre,
      spot: [],
      focus: null,
    });
  }

  if (role) {
    beats.push({
      id: 'role',
      label: 'Your role this year',
      headline: ["You're ", role.role.replace(/^The /, 'the '), '.'],
      body: `${role.description} ${role.reason}`,
      spot: [],
      focus: null,
    });
  }

  beats.push({
    id: 'share',
    label: `Your ${year}, wrapped`,
    headline: ['', 'Save your card', ' and share it.'],
    body: 'Pick a story or feed size below. The card is made in your browser.',
    spot: [],
    focus: null,
  });

  return beats;
};

export const beatSpotIds = (beats) => beats.flatMap((b) => [...b.spot, b.focus]).filter(Boolean);
