import { TYPE_GROUPS, groupOf, typeMix } from './titleTypes';

/**
 * Statistics Engine for IMDb data
 * Calculates comprehensive wrapped statistics with advanced analytics
 */

const isEpisode = (m) => m.titleType === 'TV Episode';
const SERIES_TYPES = new Set(['TV Series', 'TV Mini Series']);

/**
 * The show an episode belongs to. The export has no parent id, so:
 * 1. the longest series title in the export that prefixes "<series>: ";
 * 2. otherwise the text before the first ": ".
 * Only call this on "TV Episode" rows.
 */
export const showNameOf = (episodeTitle, seriesTitles = []) => {
  const match = seriesTitles
    .filter((s) => episodeTitle.startsWith(`${s}: `))
    .sort((a, b) => b.length - a.length)[0];
  if (match) return match;
  const cut = episodeTitle.indexOf(': ');
  return cut > 0 ? episodeTitle.slice(0, cut) : null;
};

/** Shows with 2+ rated episodes: most episodes first, then your average. */
export const rollUpShows = (titles, allTitles = titles) => {
  const series = [...new Set(allTitles.filter((m) => SERIES_TYPES.has(m.titleType)).map((m) => m.title))];
  const shows = {};
  titles.filter(isEpisode).forEach((ep) => {
    const name = showNameOf(ep.title, series);
    if (!name) return;
    (shows[name] = shows[name] || []).push(ep);
  });
  return Object.entries(shows)
    .filter(([, eps]) => eps.length >= 2)
    .map(([name, eps]) => {
      const best = [...eps].sort((a, b) => b.rating - a.rating || (b.imdbRating || 0) - (a.imdbRating || 0))[0];
      return {
        name,
        episodes: eps.length,
        average: (eps.reduce((sum, e) => sum + e.rating, 0) / eps.length).toFixed(1),
        best: { title: best.title.slice(name.length).replace(/^:\s*/, '') || best.title, rating: best.rating },
        ids: eps.map((e) => e.id),
      };
    })
    .sort((a, b) => b.episodes - a.episodes || b.average - a.average);
};

/**
 * Favourites, best first. Episodes are left out (they would crowd out whole
 * shows and films). Ties on your score go to the one you rated most recently.
 */
export const rankFavourites = (titles) =>
  titles
    .filter((m) => kindOf(m) && m.rating >= 8)
    .sort((a, b) => b.rating - a.rating || (b.dateRated || '').localeCompare(a.dateRated || ''));

// "film" or "series"; null for episodes and anything that is neither (games, podcasts).
const NOT_SCREEN = new Set(['Video Game', 'Podcast Series', 'Podcast Episode']);
export const kindOf = (m) => {
  if (isEpisode(m) || NOT_SCREEN.has(m.titleType)) return null;
  return SERIES_TYPES.has(m.titleType) ? 'series' : 'film';
};

// A group of title types gets its own favourites row from this many ratings.
export const MIN_GROUP = 5;

/**
 * Favourites per type group (films, series, episodes, shorts...): only groups
 * with MIN_GROUP+ ratings this year. In each, up to 10 titles scored 8+,
 * picked by score (ties to the newest rated) and shown newest rated first.
 */
export const favouriteGroups = (titles) =>
  TYPE_GROUPS.map((g) => {
    const inGroup = titles.filter((m) => groupOf(m.titleType) === g);
    const picked = inGroup
      .filter((m) => m.rating >= 8)
      .sort((a, b) => b.rating - a.rating || (b.dateRated || '').localeCompare(a.dateRated || ''))
      .slice(0, 10)
      .sort((a, b) => (b.dateRated || '').localeCompare(a.dateRated || ''));
    return { key: g.key, label: g.label, count: inGroup.length, titles: picked };
  }).filter((g) => g.count >= MIN_GROUP && g.titles.length > 0);

const favouriteCard = (m) => ({
  id: m.id,
  title: m.title,
  rating: m.rating,
  imdbRating: m.imdbRating,
  titleType: m.titleType || 'Movie',
  dateRated: m.dateRated || '',
});

const DEEP_CUT_VOTES = 10000;

/** Share of non-episode titles with under 10,000 IMDb votes. */
export const deepCuts = (titles) => {
  const voted = titles.filter((m) => !isEpisode(m) && m.numVotes > 0);
  if (voted.length < 3) return null;
  const deep = voted.filter((m) => m.numVotes < DEEP_CUT_VOTES);
  const mostObscure = [...voted].sort((a, b) => a.numVotes - b.numVotes)[0];
  return { share: Math.round((deep.length / voted.length) * 100), count: deep.length, mostObscure: { title: mostObscure.title, votes: mostObscure.numVotes } };
};

const median = (nums) => {
  if (!nums.length) return null;
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** The day you rated the most titles (2+), as "3 Aug". */
export const busiestDay = (titles) => {
  const days = {};
  titles.forEach((m) => {
    const d = (m.dateRated || '').slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(d)) days[d] = (days[d] || 0) + 1;
  });
  const [date, count] = Object.entries(days).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0] || [];
  if (!date || count < 2) return null;
  return { date, label: `${parseInt(date.slice(8, 10), 10)} ${MONTHS[parseInt(date.slice(5, 7), 10) - 1]}`, count };
};

const yearSummary = (titles) => {
  const genres = {};
  titles.forEach((m) => (m.genres || []).forEach((g) => (genres[g] = (genres[g] || 0) + 1)));
  return {
    count: titles.length,
    average: titles.length ? (titles.reduce((sum, m) => sum + (m.rating || 0), 0) / titles.length).toFixed(1) : null,
    topGenre: Object.entries(genres).sort((a, b) => b[1] - a[1])[0]?.[0] || null,
    // How old titles were when you rated them (rated year minus release year).
    medianAge: median(titles.filter((m) => m.releaseYear > 0 && m.ratedYear >= m.releaseYear).map((m) => m.ratedYear - m.releaseYear)),
  };
};

/**
 * This year against the closest earlier year with ratings, plus all-time
 * totals. Null when the export holds only one year.
 */
export const compareYears = (all, year) => {
  if (!all?.length || !year) return null;
  const earlier = [...new Set(all.map((m) => m.ratedYear).filter((y) => y && y < year))].sort((a, b) => b - a);
  const firstYear = Math.min(...all.map((m) => m.ratedYear).filter(Boolean));
  const upToNow = all.filter((m) => m.ratedYear && m.ratedYear <= year);
  if (!earlier.length) return null;
  const prevYear = earlier[0];
  const now = yearSummary(all.filter((m) => m.ratedYear === year));
  const then = yearSummary(all.filter((m) => m.ratedYear === prevYear));
  return {
    prevYear,
    now,
    then,
    change: then.count ? Math.round(((now.count - then.count) / then.count) * 100) : null,
    since: { year: firstYear, count: upToNow.length },
  };
};

/**
 * @param data   the selected year's titles
 * @param context optional { all, year }: the whole export, for the year-over-year block
 */
export const calculateStats = (data, context = {}) => {
  if (!data || data.length === 0) {
    return getDefaultStats();
  }

  const totalMovies = data.length;
  const totalRating = data.reduce((sum, m) => sum + (m.rating || 0), 0);
  const averageRating = (totalRating / totalMovies).toFixed(1);
  const highestRated = [...data].sort((a, b) => (b.rating || 0) - (a.rating || 0))[0];
  const lowestRated = [...data]
    .filter(m => m.rating && m.rating > 0)
    .sort((a, b) => a.rating - b.rating)[0];

  // IMDB Rating Analysis (Your Rating vs IMDb Average)
  const imdbRated = data.filter(m => m.imdbRating > 0);
  const avgImdbRating = (imdbRated.reduce((sum, m) => sum + m.imdbRating, 0) / imdbRated.length).toFixed(1);
  const ratingDifference = (averageRating - avgImdbRating).toFixed(1);
  const harsherThanAverage = ratingDifference < 0;

  // Genre stats
  const genreMap = {};
  data.forEach(movie => {
    if (movie.genres && Array.isArray(movie.genres)) {
      movie.genres.forEach(genre => {
        genreMap[genre] = (genreMap[genre] || 0) + 1;
      });
    }
  });

  const topGenres = Object.entries(genreMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([genre, count]) => ({ name: genre, count }));

  // Rating distribution
  const ratingDistribution = {};
  for (let i = 1; i <= 10; i++) {
    ratingDistribution[i] = data.filter(m => m.rating === i).length;
  }

  // Decade analysis (Release Date)
  const decadeMap = {};
  data.forEach(movie => {
    // Decades come from the release year, never the year the user rated it.
    const released = movie.releaseYear;
    if (released) {
      const decade = Math.floor(released / 10) * 10;
      decadeMap[decade] = (decadeMap[decade] || 0) + 1;
    }
  });

  const decadeStats = Object.entries(decadeMap)
    .sort((a, b) => b[1] - a[1] || b[0] - a[0])
    .map(([decade, count]) => ({ decade: parseInt(decade), count }));

  // Year stats (when you watched - Date Rated)
  const yearMap = {};
  data.forEach(movie => {
    if (movie.year) {
      yearMap[movie.year] = (yearMap[movie.year] || 0) + 1;
    }
  });

  const yearStats = Object.entries(yearMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([year, count]) => ({ year: parseInt(year), count }));

  // Director stats
  const directorMap = {};
  data.forEach(movie => {
    if (movie.directors && Array.isArray(movie.directors)) {
      movie.directors.forEach(director => {
        directorMap[director] = (directorMap[director] || 0) + 1;
      });
    }
  });

  const topDirectors = Object.entries(directorMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([director, count]) => ({ name: director, count }));

  // Runtime stats - only count movies with valid runtime values
  const moviesWithRuntime = data.filter(m => m.runtimeMins && m.runtimeMins > 0);
  const hasRuntimeData = moviesWithRuntime.length > 0;
  const averageRuntime = hasRuntimeData
    ? (moviesWithRuntime.reduce((sum, m) => sum + m.runtimeMins, 0) / moviesWithRuntime.length).toFixed(0)
    : null;
  const totalHoursWatched = hasRuntimeData
    ? (moviesWithRuntime.reduce((sum, m) => sum + m.runtimeMins, 0) / 60).toFixed(1)
    : null;

  // Content type breakdown
  const typeMap = {};
  data.forEach(movie => {
    const type = movie.titleType || 'Movie';
    typeMap[type] = (typeMap[type] || 0) + 1;
  });

  const contentTypes = Object.entries(typeMap)
    .sort((a, b) => b[1] - a[1])
    .map(([type, count]) => ({ type, count }));

  // Most voted movies (popularity analysis)
  const mostVoted = [...data]
    .filter(m => m.numVotes)
    .sort((a, b) => parseInt(b.numVotes) - parseInt(a.numVotes))
    .slice(0, 5)
    .map(m => ({ 
      id: m.id,
      title: m.title,
      votes: parseInt(m.numVotes), 
      yourRating: m.rating,
      titleType: m.titleType || 'Movie'
    }));

  // Favourites (no episodes), best first; see rankFavourites.
  const topRatedMovies = rankFavourites(data)
    .slice(0, 10)
    .map(m => ({ 
      id: m.id,
      title: m.title,
      rating: m.rating, 
      imdbRating: m.imdbRating,
      titleType: m.titleType || 'Movie'
    }));

  // Rating patterns
  const ratedMoviesCount = data.filter(m => m.rating > 0).length;
  const mostCommonRating = getMostCommonRating(data);
  const ratingTendency = averageRating >= 7 ? 'Generous' : averageRating >= 5 ? 'Balanced' : 'Critical';

  // Director + Genre combo analysis
  const directorGenreMap = {};
  data.forEach(movie => {
    if (movie.directors && movie.genres) {
      movie.directors.forEach(director => {
        movie.genres.forEach(genre => {
          const key = `${director}|${genre}`;
          directorGenreMap[key] = (directorGenreMap[key] || 0) + 1;
        });
      });
    }
  });

  const favoriteGenreDirectorPair = Object.entries(directorGenreMap).length > 0
    ? Object.entries(directorGenreMap)
        .sort((a, b) => b[1] - a[1])
        [0]
    : null;

  // How you compare with IMDb on the same titles. Gaps under 0.3 points
  // are within noise, so they read as "in step".
  const diff = parseFloat(ratingDifference) || 0;
  const imdbComparison = Math.abs(diff) < 0.3 ? 'in-step' : diff < 0 ? 'harsher' : 'generous';

  // Facts for insights that appear nowhere else in the report.
  const biggestDisagreement =
    imdbComparisonRows(data).sort((a, b) => Math.abs(b.gap) - Math.abs(a.gap))[0] || null;
  const perfectTens = data.filter(m => m.rating === 10).map(m => m.title);
  const oldestTitle = data
    .filter(m => m.releaseYear > 0)
    .sort((a, b) => a.releaseYear - b.releaseYear)
    .map(m => ({ title: m.title, releaseYear: m.releaseYear }))[0] || null;

  return {
    year: context.year ?? null,
    totalMovies,
    topShows: rollUpShows(data, context.all || data),
    typeMix: typeMix(data),
    favouriteGroups: favouriteGroups(data).map((g) => ({ ...g, titles: g.titles.map(favouriteCard) })),
    deepCuts: deepCuts(data),
    busiestDay: busiestDay(data),
    thenAndNow: compareYears(context.all, context.year),
    imdbComparison,
    biggestDisagreement,
    perfectTens,
    oldestTitle,
    averageRating,
    highestRated,
    lowestRated,
    topGenres,
    ratingDistribution,
    yearStats,
    topDirectors,
    averageRuntime,
    hasRuntimeData,
    totalHoursWatched,
    contentTypes,
    // New advanced stats
    avgImdbRating,
    ratingDifference,
    harsherThanAverage,
    decadeStats,
    mostVoted,
    topRatedMovies,
    ratingTendency,
    mostCommonRating,
    ratedMoviesCount,
    favoriteGenreDirectorPair,
  };
};

// Titles with both ratings, and how far apart you and IMDb are.
const imdbComparisonRows = (data) =>
  data
    .filter(m => m.rating > 0 && m.imdbRating > 0)
    .map(m => ({ title: m.title, rating: m.rating, imdbRating: m.imdbRating, gap: m.rating - m.imdbRating }));

const getMostCommonRating = (data) => {
  const ratingCounts = {};
  data.forEach(m => {
    if (m.rating > 0) {
      ratingCounts[m.rating] = (ratingCounts[m.rating] || 0) + 1;
    }
  });

  let maxCount = 0;
  let mostCommon = 0;
  for (const [rating, count] of Object.entries(ratingCounts)) {
    if (count > maxCount) {
      maxCount = count;
      mostCommon = parseInt(rating);
    }
  }
  return mostCommon;
};

const getDefaultStats = () => ({
  totalMovies: 0,
  topShows: [],
  favouriteGroups: [],
  typeMix: '',
  deepCuts: null,
  busiestDay: null,
  thenAndNow: null,
  averageRating: 0,
  highestRated: null,
  lowestRated: null,
  topGenres: [],
  ratingDistribution: {},
  yearStats: [],
  topDirectors: [],
  averageRuntime: null,
  hasRuntimeData: false,
  totalHoursWatched: null,
  contentTypes: [],
  avgImdbRating: 0,
  ratingDifference: 0,
  harsherThanAverage: false,
  decadeStats: [],
  mostVoted: [],
  topRatedMovies: [],
  ratingTendency: 'Balanced',
  imdbComparison: 'in-step',
  biggestDisagreement: null,
  perfectTens: [],
  oldestTitle: null,
  mostCommonRating: 0,
  ratedMoviesCount: 0,
  favoriteGenreDirectorPair: null,
});
