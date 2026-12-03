/**
 * Statistics Engine for IMDb data
 * Calculates comprehensive wrapped statistics with advanced analytics
 */

export const calculateStats = (data) => {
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

  // Top rated movies
  const topRatedMovies = [...data]
    .filter(m => m.rating >= 8)
    .sort((a, b) => b.rating - a.rating)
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
    totalMovies,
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
