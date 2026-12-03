import { useCallback, useReducer } from 'react';
import { wrappedReducer, initialState, newRequestId } from '../state/wrappedMachine';
import { calculateStats } from '../utils/statsEngine';
import { generateInsights } from '../utils/geminiAPI';
import { extractYearsFromData } from '../utils/csvParser';

/**
 * Side effects for the report machine (see src/state/wrappedMachine.js).
 * Stats are synchronous, so the report renders at once. Insights arrive
 * later and fill in their own section without blocking the page.
 */
export function useWrapped() {
  const [state, dispatch] = useReducer(wrappedReducer, initialState);

  const fetchInsights = useCallback(async (stats, requestId) => {
    try {
      const { items, source } = await generateInsights(stats);
      dispatch({ type: 'INSIGHTS_DONE', requestId, items, source });
    } catch (err) {
      console.warn('Insights unavailable:', err.message);
      dispatch({ type: 'INSIGHTS_DONE', requestId, items: [], source: 'fallback' });
    }
  }, []);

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
        fetchInsights(stats, requestId);
      } catch (err) {
        dispatch({ type: 'LOAD_FAILED', message: err.message });
      }
    },
    [fetchInsights]
  );

  const selectYear = useCallback(
    (year) => {
      if (state.status !== 'ready') return;
      try {
        const stats = calculateStats(state.data.filter((m) => m.ratedYear === year));
        const requestId = newRequestId();
        dispatch({ type: 'SELECT_YEAR', year, stats, requestId });
        fetchInsights(stats, requestId);
      } catch (err) {
        dispatch({ type: 'LOAD_FAILED', message: err.message });
      }
    },
    [state, fetchInsights]
  );

  const reset = useCallback(() => dispatch({ type: 'RESET' }), []);

  return { state, load, selectYear, reset };
}
