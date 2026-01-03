/**
 * Statistics Engine for IMDb data
 * Calculates all wrapped statistics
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

  // Year stats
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
  const avgRuntime = hasRuntimeData
    ? (moviesWithRuntime.reduce((sum, m) => sum + m.runtimeMins, 0) / moviesWithRuntime.length).toFixed(0)
    : null;

  // Content type breakdown (Movies vs TV Series vs TV Episodes)
  const typeMap = {};
  data.forEach(movie => {
    const type = movie.titleType || 'Movie';
    typeMap[type] = (typeMap[type] || 0) + 1;
  });

  const contentTypes = Object.entries(typeMap)
    .sort((a, b) => b[1] - a[1])
    .map(([type, count]) => ({ type, count }));

  return {
    totalMovies,
    averageRating,
    highestRated,
    lowestRated,
    topGenres,
    ratingDistribution,
    yearStats,
    topDirectors,
    averageRuntime: avgRuntime, // null if no runtime data
    hasRuntimeData,
    contentTypes,
  };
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
  contentTypes: [],
});
