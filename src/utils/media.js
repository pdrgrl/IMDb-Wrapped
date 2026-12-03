/**
 * Visual metadata for the report. Both services take user-supplied keys.
 * - RPDb: poster images with a ratings banner, as plain image URLs (no fetch
 *   needed). Used where ratings add meaning (the report's top row) and as the
 *   fallback when there is no TMDb key.
 * - TMDb v3: poster and backdrop paths, found by IMDb id.
 * Only the IMDb ids of the shown titles leave the browser.
 */

export const RPDB_FREE_KEY = 't0-free-rpdb';
export const TMDB_ATTRIBUTION = 'This product uses the TMDB API but is not endorsed or certified by TMDB.';

const TMDB_IMG = 'https://image.tmdb.org/t/p';
// Matches the Story wall cap (utils/storyBeats.js WALL_CAP).
const MAX_TITLES = 40;

export const rpdbPosterUrl = (key, imdbId) =>
  key && imdbId
    ? `https://api.ratingposterdb.com/${encodeURIComponent(key.trim())}/imdb/poster-default/${imdbId}.jpg?fallback=true`
    : null;

// A v4 "API Read Access Token" is a JWT (starts with "eyJ") and goes in the
// Authorization header. A v3 API key goes in the query string.
const tmdbRequest = (path, key) => {
  const k = key.trim();
  const isToken = k.startsWith('eyJ');
  const url = `https://api.themoviedb.org/3${path}${isToken ? '' : `&api_key=${encodeURIComponent(k)}`}`;
  return fetch(url, isToken ? { headers: { Authorization: `Bearer ${k}` } } : undefined);
};

/**
 * Returns { status: 'off' | 'ok' | 'invalid-key' | 'error', byId }.
 * byId: { [imdbId]: { poster, backdrop } } with full image URLs.
 * Never throws.
 */
export const fetchMedia = async (imdbIds, tmdbKey) => {
  if (!tmdbKey?.trim()) return { status: 'off', byId: {} };
  const ids = [...new Set(imdbIds.filter(Boolean))].slice(0, MAX_TITLES);

  try {
    const results = await Promise.all(
      ids.map(async (id) => {
        const res = await tmdbRequest(`/find/${id}?external_source=imdb_id`, tmdbKey);
        if (res.status === 401) throw Object.assign(new Error('TMDb rejected the key'), { invalidKey: true });
        if (!res.ok) return [id, null];
        const json = await res.json();
        const hit = json.movie_results?.[0] || json.tv_results?.[0] || json.tv_episode_results?.[0];
        if (!hit) return [id, null];
        return [
          id,
          {
            poster: hit.poster_path ? `${TMDB_IMG}/w342${hit.poster_path}` : null,
            backdrop: hit.backdrop_path ? `${TMDB_IMG}/w1280${hit.backdrop_path}` : null,
          },
        ];
      })
    );
    return { status: 'ok', byId: Object.fromEntries(results.filter(([, v]) => v)) };
  } catch (err) {
    console.warn('TMDb lookup failed:', err.message);
    return { status: err.invalidKey ? 'invalid-key' : 'error', byId: {} };
  }
};
