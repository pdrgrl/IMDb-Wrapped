/**
 * CSV Parser for IMDb ratings export
 * Extracts title, rating, year, genre, and runtime from IMDb CSV
 */

export const parseCSV = (csvText) => {
  const lines = csvText.trim().split('\n');
  const headers = lines[0].split(',').map(h => h.trim());
  const data = [];

  for (let i = 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;

    const values = parseCSVLine(lines[i]);
    const entry = {};

    headers.forEach((header, index) => {
      entry[header.toLowerCase()] = values[index]?.trim() || '';
    });

    if (entry.const) {
      data.push({
        id: entry.const,
        title: entry['title'] || entry['original_title'] || '',
        rating: parseInt(entry['your_rating']) || 0,
        imdbRating: parseFloat(entry['imdb_rating']) || 0,
        year: parseInt(entry['release_date']?.substring(0, 4)) || 0,
        runtimeMins: parseInt(entry['runtime_mins']) || 0,
        genres: entry['genres']?.split(',').map(g => g.trim()) || [],
        directors: entry['directors']?.split(',').map(d => d.trim()) || [],
        url: entry['url'] || '',
        dateRated: entry['date_rated'] || '',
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
    throw new Error('CSV is empty or invalid');
  }

  const hasRequiredFields = data.every(
    entry => entry.title && entry.rating !== undefined
  );

  if (!hasRequiredFields) {
    throw new Error('CSV missing required fields (title, rating)');
  }

  return true;
};
