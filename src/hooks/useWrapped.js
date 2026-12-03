import { useCallback, useEffect, useReducer } from 'react';
import { wrappedReducer, initialState, newRequestId } from '../state/wrappedMachine';
import { calculateStats } from '../utils/statsEngine';
import { generateInsights } from '../utils/insights';
import { fetchMedia } from '../utils/media';
import { extractYearsFromData } from '../utils/csvParser';
import { buildWall } from '../utils/storyBeats';

/**
 * Side effects for the report machine (see src/state/wrappedMachine.js).
 * Stats are synchronous, so the report renders at once. Insights and media
 * arrive later and fill in their own sections without blocking the page.
 * `keys` comes from useKeys: { ai: { provider, key, model }, tmdb, rpdb }.
 *
 * Parsed ratings are kept in sessionStorage, so a refresh or a mobile tab
 * reload restores the report. They stay in this tab and are cleared on reset.
 */
const SESSION_KEY = 'imdb-wrapped:ratings';

const saveRatings = (data) => {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(data));
  } catch {
    // Storage full or blocked: the report still works, it just won't survive a reload.
  }
};

const readRatings = () => {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    const data = raw ? JSON.parse(raw) : null;
    return Array.isArray(data) && data.length > 0 ? data : null;
  } catch {
    return null;
  }
};

const clearRatings = () => {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
};

export function useWrapped(keys) {
  const [state, dispatch] = useReducer(wrappedReducer, initialState);

  const startAsync = useCallback(
    (stats, requestId, titles) => {
      generateInsights(stats, keys.ai, titles).then(({ items, source, reason }) =>
        dispatch({ type: 'INSIGHTS_DONE', requestId, items, source, reason })
      );
      // Every title the Story wall can show, plus the report's top row.
      const split = titles.find((t) => t.title === stats.biggestDisagreement?.title);
      const ids = buildWall(titles, [split?.id]).map((t) => t.id);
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
        const titles = data.filter((m) => m.ratedYear === year);
        const stats = calculateStats(titles, { all: data, year });
        const requestId = newRequestId();
        dispatch({ type: 'LOAD', data, years, year, stats, requestId });
        saveRatings(data);
        startAsync(stats, requestId, titles);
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
        const titles = state.data.filter((m) => m.ratedYear === year);
        const stats = calculateStats(titles, { all: state.data, year });
        const requestId = newRequestId();
        dispatch({ type: 'SELECT_YEAR', year, stats, requestId });
        startAsync(stats, requestId, titles);
      } catch (err) {
        dispatch({ type: 'LOAD_FAILED', message: err.message });
      }
    },
    [state, startAsync]
  );

  // Re-run insights and posters for the current year, e.g. after new keys.
  const rerun = useCallback(() => {
    if (state.status === 'ready') selectYear(state.year);
  }, [state, selectYear]);

  const reset = useCallback(() => {
    clearRatings();
    dispatch({ type: 'RESET' });
  }, []);

  // Restore the last report of this tab once, on first render.
  useEffect(() => {
    const saved = readRatings();
    if (saved) load(saved);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { state, load, selectYear, rerun, reset };
}
