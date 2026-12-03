import { useCallback, useReducer } from 'react';
import { wrappedReducer, initialState, newRequestId } from '../state/wrappedMachine';
import { calculateStats } from '../utils/statsEngine';
import { generateInsights } from '../utils/insights';
import { fetchMedia } from '../utils/media';
import { extractYearsFromData } from '../utils/csvParser';

/**
 * Side effects for the report machine (see src/state/wrappedMachine.js).
 * Stats are synchronous, so the report renders at once. Insights and media
 * arrive later and fill in their own sections without blocking the page.
 * `keys` comes from useKeys: { ai: { provider, key, model }, tmdb, rpdb }.
 */
export function useWrapped(keys) {
  const [state, dispatch] = useReducer(wrappedReducer, initialState);

  const startAsync = useCallback(
    (stats, requestId) => {
      generateInsights(stats, keys.ai).then(({ items, source, reason }) =>
        dispatch({ type: 'INSIGHTS_DONE', requestId, items, source, reason })
      );
      const ids = (stats.topRatedMovies || []).map((m) => m.id);
      fetchMedia(ids, keys.tmdb).then(({ status, byId }) =>
        dispatch({ type: 'MEDIA_DONE', requestId, result: status, byId })
      );
    },
    [keys]
  );

  const load = useCallback(
    (data) => {
      try {
        const years = extractYearsFromData(data);
        const year = years[0];
        if (year === undefined) {
          dispatch({
            type: 'LOAD_FAILED',
            message: 'No rating dates found in this CSV. Export your ratings again from IMDb and upload the new file.',
          });
          return;
        }
        const stats = calculateStats(data.filter((m) => m.ratedYear === year));
        const requestId = newRequestId();
        dispatch({ type: 'LOAD', data, years, year, stats, requestId });
        startAsync(stats, requestId);
      } catch (err) {
        dispatch({ type: 'LOAD_FAILED', message: err.message });
      }
    },
    [startAsync]
  );

  const selectYear = useCallback(
    (year) => {
      if (state.status !== 'ready') return;
      try {
        const stats = calculateStats(state.data.filter((m) => m.ratedYear === year));
        const requestId = newRequestId();
        dispatch({ type: 'SELECT_YEAR', year, stats, requestId });
        startAsync(stats, requestId);
      } catch (err) {
        dispatch({ type: 'LOAD_FAILED', message: err.message });
      }
    },
    [state, startAsync]
  );

  const reset = useCallback(() => dispatch({ type: 'RESET' }), []);

  return { state, load, selectYear, reset };
}
