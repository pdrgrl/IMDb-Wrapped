/**
 * Report lifecycle state machine.
 *
 * One reducer owns every state the report can be in. Components read the
 * state; only the reducer changes it. This removes impossible combinations
 * such as "loading with stale stats" or "error with a report still visible".
 *
 *   idle ──LOAD──▶ ready(insights: loading) ──INSIGHTS_DONE──▶ ready(insights: done)
 *     ▲    │                │  ▲
 *     │    └─LOAD_FAILED─▶ error   └─SELECT_YEAR (new requestId, insights: loading)
 *     └──────────── RESET (from any state)
 *
 * Insights are a nested machine inside `ready`:
 *   { status: 'loading', requestId }
 *   { status: 'done', requestId, items, source: 'ai' | 'fallback' }
 *
 * `requestId` makes async results safe: a late INSIGHTS_DONE for an older
 * year is ignored, so fast year switching never shows the wrong insights.
 */

export const initialState = { status: 'idle' };

let nextRequestId = 0;
export const newRequestId = () => {
  nextRequestId += 1;
  return nextRequestId;
};

const loadingInsights = (requestId) => ({ status: 'loading', requestId });

export function wrappedReducer(state, event) {
  switch (event.type) {
    case 'LOAD':
      // event: { data, years, year, stats, requestId }
      return {
        status: 'ready',
        data: event.data,
        years: event.years,
        year: event.year,
        stats: event.stats,
        insights: loadingInsights(event.requestId),
      };

    case 'LOAD_FAILED':
      // event: { message }
      return { status: 'error', message: event.message };

    case 'SELECT_YEAR':
      // event: { year, stats, requestId }
      if (state.status !== 'ready') return state;
      return {
        ...state,
        year: event.year,
        stats: event.stats,
        insights: loadingInsights(event.requestId),
      };

    case 'INSIGHTS_DONE':
      // event: { requestId, items, source }
      if (state.status !== 'ready') return state;
      if (state.insights.requestId !== event.requestId) return state; // stale
      return {
        ...state,
        insights: {
          status: 'done',
          requestId: event.requestId,
          items: event.items,
          source: event.source,
        },
      };

    case 'RESET':
      return initialState;

    default:
      return state;
  }
}
