/**
 * CSV Parser for IMDb ratings export
 * Extracts title, rating, year, genre, and runtime from IMDb CSV
 * Handles various column name formats from IMDb
 * Supports Movies, TV Series, TV Episodes, and other content types
 */

import Papa from 'papaparse';

// Map of possible IMDb column names to standardized names.
// Headers are compared with every non-alphanumeric character removed,
// so "Runtime (mins)", "runtime_mins" and "Runtime Mins" all match.
const COLUMN_ALIASES = {
  const: ['const', 'id', 'tconst'],
  title: ['title', 'primary_title'],
  original_title: ['original_title'],
  rating: ['your_rating'],
  imdb_rating: ['imdb_rating', 'rating'],
  release_year: ['year', 'start_year'],
  release_date: ['release_date'],
  runtime: ['runtime_mins', 'runtime_minutes', 'runtime'],
  genres: ['genres', 'genre'],
  directors: ['directors', 'director'],
  num_votes: ['num_votes', 'votes'],
  url: ['url', 'link'],
  date_rated: ['date_rated', 'date'],
  title_type: ['title_type', 'type'],
};

const normalize = (text) => text.toLowerCase().replace(/[^a-z0-9]/g, '');

const ALIAS_LOOKUP = Object.fromEntries(
  Object.entries(COLUMN_ALIASES).flatMap(([field, aliases]) => aliases.map((a) => [normalize(a), field]))
);

// Map header to standardized field name. Unknown headers keep a snake_case name.
const mapHeader = (header) =>
  ALIAS_LOOKUP[normalize(header)] || header.toLowerCase().trim().replace(/[\s-]+/g, '_');

// First 4-digit year in a date string (handles YYYY-MM-DD and DD/MM/YYYY).
const extractYearFromDate = (dateStr) => {
  const match = dateStr?.match(/(\d{4})/);
  return match ? parseInt(match[1], 10) : null;
};

const splitList = (value) =>
  (value || '')
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);

export const parseCSV = (csvText) => {
  // Strip a UTF-8 byte-order mark: it would hide the first header ("Const").
  const text = csvText.replace(/^\uFEFF/, '');
  const { data: rows } = Papa.parse(text, { skipEmptyLines: 'greedy' });
  if (rows.length < 2) return []; // No data rows

  const fields = rows[0].map(mapHeader);
  const data = [];

  for (const values of rows.slice(1)) {
    const entry = {};
    fields.forEach((field, index) => {
      const value = (values[index] || '').trim();
      // When two headers map to one field, keep the first non-empty value.
      if (!entry[field]) entry[field] = value;
    });

    // Require const/id to identify a valid record
    if (!entry.const || !(entry.title || entry.original_title)) continue;

    const ratedYear = extractYearFromDate(entry.date_rated);
    const releaseYear =
      parseInt(entry.release_year, 10) || extractYearFromDate(entry.release_date) || 0;

    data.push({
      id: entry.const,
      title: entry.title || entry.original_title,
      rating: parseInt(entry.rating, 10) || 0,
      imdbRating: parseFloat(entry.imdb_rating) || 0,
      year: ratedYear || releaseYear || 0, // year used for grouping (rated year first)
      ratedYear, // year the user rated it
      releaseYear, // year the title came out
      runtimeMins: parseInt(entry.runtime, 10) || 0,
      numVotes: parseInt(entry.num_votes, 10) || 0,
      genres: splitList(entry.genres),
      directors: splitList(entry.directors),
      titleType: entry.title_type || 'Movie', // Movie, TV Series, TV Episode, etc.
      url: entry.url || '',
      dateRated: entry.date_rated || '',
    });
  }

  return data;
};

export const validateCSV = (data) => {
  if (!Array.isArray(data) || data.length === 0) {
    throw new Error('CSV is empty or invalid. Make sure you exported from https://www.imdb.com/list/ratings/');
  }

  const hasRequiredFields = data.every(
    entry => entry.title && entry.rating !== undefined && entry.rating !== 0
  );

  if (!hasRequiredFields) {
    throw new Error(
      'CSV missing required fields or no ratings found. Make sure you have rated movies/shows in your list.'
    );
  }

  return true;
};

// Extract all unique years from rated data
export const extractYearsFromData = (data) => {
  const currentYear = new Date().getFullYear();
  const years = new Set();

  data.forEach(item => {
    if (item.ratedYear && item.ratedYear <= currentYear) {
      years.add(item.ratedYear);
    }
  });

  return Array.from(years)
    .sort((a, b) => b - a) // Sort descending (most recent first)
    .filter(year => year > 0);
};
