/**
 * Report lifecycle state machine.
 *
 * One reducer owns every state the report can be in. Components read the
 * state; only the reducer changes it. This removes impossible combinations
 * such as "loading with stale stats" or "error with a report still visible".
 *
 *   idle ──LOAD──▶ ready ──SELECT_YEAR──▶ ready (new requestId)
 *     │              │
 *     └─LOAD_FAILED─▶ error        RESET (from any state) ──▶ idle
 *
 * `ready` holds two nested async machines. Each starts at 'loading':
 *   insights: { status: 'loading' }
 *           | { status: 'done', items, source: 'ai' | 'fallback', reason? }
 *   media:    { status: 'loading' }
 *           | { status: 'done', result: 'off' | 'ok' | 'invalid-key' | 'error', byId }
 *
 * `requestId` makes async results safe: a late INSIGHTS_DONE or MEDIA_DONE
 * for an older year is ignored, so fast year switching never mixes years.
 */

export const initialState = { status: 'idle' };

let nextRequestId = 0;
export const newRequestId = () => {
  nextRequestId += 1;
  return nextRequestId;
};

const LOADING = { status: 'loading' };

export const isReportComplete = (state) =>
  state.status === 'ready' && state.insights.status === 'done' && state.media.status === 'done';

const isCurrent = (state, event) => state.status === 'ready' && state.requestId === event.requestId;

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
        requestId: event.requestId,
        insights: LOADING,
        media: LOADING,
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
        requestId: event.requestId,
        insights: LOADING,
        media: LOADING,
      };

    case 'INSIGHTS_DONE':
      // event: { requestId, items, source, reason? }
      if (!isCurrent(state, event)) return state;
      return {
        ...state,
        insights: { status: 'done', items: event.items, source: event.source, reason: event.reason },
      };

    case 'MEDIA_DONE':
      // event: { requestId, result, byId }
      if (!isCurrent(state, event)) return state;
      return { ...state, media: { status: 'done', result: event.result, byId: event.byId } };

    case 'RESET':
      return initialState;

    default:
      return state;
  }
}
