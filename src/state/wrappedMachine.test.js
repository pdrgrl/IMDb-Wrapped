import { wrappedReducer, initialState, isReportComplete } from './wrappedMachine';

const stats = { totalMovies: 3 };
const loaded = wrappedReducer(initialState, {
  type: 'LOAD', data: [{}], years: [2026, 2025], year: 2026, stats, requestId: 1,
});

test('LOAD goes from idle to ready with insights and media loading', () => {
  expect(loaded.status).toBe('ready');
  expect(loaded.year).toBe(2026);
  expect(loaded.requestId).toBe(1);
  expect(loaded.insights).toEqual({ status: 'loading' });
  expect(loaded.media).toEqual({ status: 'loading' });
  expect(isReportComplete(loaded)).toBe(false);
});

test('INSIGHTS_DONE and MEDIA_DONE complete the report', () => {
  let s = wrappedReducer(loaded, { type: 'INSIGHTS_DONE', requestId: 1, items: ['a'], source: 'ai' });
  expect(s.insights).toEqual({ status: 'done', items: ['a'], source: 'ai', reason: undefined });
  expect(isReportComplete(s)).toBe(false);
  s = wrappedReducer(s, { type: 'MEDIA_DONE', requestId: 1, result: 'ok', byId: { tt1: {} } });
  expect(s.media).toEqual({ status: 'done', result: 'ok', byId: { tt1: {} } });
  expect(isReportComplete(s)).toBe(true);
});

test('late results from an older year are ignored', () => {
  const switched = wrappedReducer(loaded, { type: 'SELECT_YEAR', year: 2025, stats, requestId: 2 });
  const lateInsights = wrappedReducer(switched, { type: 'INSIGHTS_DONE', requestId: 1, items: ['old'], source: 'ai' });
  const lateMedia = wrappedReducer(switched, { type: 'MEDIA_DONE', requestId: 1, result: 'ok', byId: {} });
  expect(lateInsights).toBe(switched);
  expect(lateMedia).toBe(switched);
});

test('LOAD_FAILED drops any report, RESET returns to idle', () => {
  const failed = wrappedReducer(loaded, { type: 'LOAD_FAILED', message: 'bad csv' });
  expect(failed).toEqual({ status: 'error', message: 'bad csv' });
  expect(wrappedReducer(failed, { type: 'RESET' })).toBe(initialState);
});

test('async events do nothing outside ready', () => {
  expect(wrappedReducer(initialState, { type: 'SELECT_YEAR', year: 2025, stats, requestId: 3 })).toBe(initialState);
  expect(wrappedReducer(initialState, { type: 'INSIGHTS_DONE', requestId: 3, items: [], source: 'ai' })).toBe(initialState);
  expect(wrappedReducer(initialState, { type: 'MEDIA_DONE', requestId: 3, result: 'off', byId: {} })).toBe(initialState);
});
