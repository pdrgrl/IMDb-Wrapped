/**
 * CSV Parser for IMDb ratings export
 * Extracts title, rating, year, genre, and runtime from IMDb CSV
 * Handles various column name formats from IMDb
 */

// Map of possible IMDb column names to standardized names
const COLUMN_ALIASES = {
  'const': ['const', 'id', 'tconst'],
  'title': ['title', 'original_title', 'primary_title'],
  'rating': ['your_rating', 'your rating', 'yourrating'],
  'imdb_rating': ['imdb_rating', 'imdb rating', 'imdbrating', 'rating'],
  'year': ['release_date', 'release date', 'year', 'startYear'],
  'runtime': ['runtime_mins', 'runtime mins', 'runtime minutes', 'runtimemins', 'runtimeminutes'],
  'genres': ['genres', 'genre'],
  'directors': ['directors', 'director'],
  'url': ['url', 'link'],
  'date_rated': ['date_rated', 'date rated', 'date', 'daterayed']
};

// Find matching column alias
const findColumnAlias = (header, aliases) => {
  const normalized = header.toLowerCase().replace(/[\s_-]/g, '');
  for (const alias of aliases) {
    const normalizedAlias = alias.toLowerCase().replace(/[\s_-]/g, '');
    if (normalized === normalizedAlias) {
      return alias;
    }
  }
  return null;
};

// Map header to standardized field name
const mapHeader = (header) => {
  const lowerHeader = header.toLowerCase();
  
  for (const [standardField, aliases] of Object.entries(COLUMN_ALIASES)) {
    if (findColumnAlias(header, aliases)) {
      return standardField;
    }
  }
  
  return lowerHeader.replace(/[\s-]/g, '_');
};

export const parseCSV = (csvText) => {
  const lines = csvText.trim().split('\n');
  if (lines.length < 2) {
    return []; // No data rows
  }

  const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
  const mappedHeaders = headers.map(mapHeader);
  const data = [];

  for (let i = 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;

    const values = parseCSVLine(lines[i]);
    const entry = {};

    mappedHeaders.forEach((header, index) => {
      entry[header] = values[index]?.trim().replace(/^"|"$/g, '') || '';
    });

    // Require const/id to identify valid record
    if (entry.const) {
      data.push({
        id: entry.const,
        title: entry.title || '',
        rating: parseInt(entry.rating) || 0,
        imdbRating: parseFloat(entry.imdb_rating) || 0,
        year: parseInt(entry.year?.substring(0, 4)) || 0,
        runtimeMins: parseInt(entry.runtime) || 0,
        genres: entry.genres
          ?.split(',')
          .map(g => g.trim())
          .filter(g => g) || [],
        directors: entry.directors
          ?.split(',')
          .map(d => d.trim())
          .filter(d => d) || [],
        url: entry.url || '',
        dateRated: entry.date_rated || '',
      });
    }
  }

  return data;
};

// Helper function to parse CSV with quoted values
const parseCSVLine = (line) => {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    const nextChar = line[i + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }

  result.push(current);
  return result;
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
      'CSV missing required fields or no ratings found. Make sure you have rated movies in your list.'
    );
  }

  return true;
};
