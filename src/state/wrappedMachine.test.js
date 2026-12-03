import { wrappedReducer, initialState } from './wrappedMachine';

const stats = { totalMovies: 3 };
const loaded = wrappedReducer(initialState, {
  type: 'LOAD', data: [{}], years: [2026, 2025], year: 2026, stats, requestId: 1,
});

test('LOAD goes from idle to ready with insights loading', () => {
  expect(loaded.status).toBe('ready');
  expect(loaded.year).toBe(2026);
  expect(loaded.insights).toEqual({ status: 'loading', requestId: 1 });
});

test('INSIGHTS_DONE fills insights for the current request', () => {
  const s = wrappedReducer(loaded, { type: 'INSIGHTS_DONE', requestId: 1, items: ['a'], source: 'ai' });
  expect(s.insights).toEqual({ status: 'done', requestId: 1, items: ['a'], source: 'ai' });
});

test('a late INSIGHTS_DONE from an older year is ignored', () => {
  const switched = wrappedReducer(loaded, { type: 'SELECT_YEAR', year: 2025, stats, requestId: 2 });
  const late = wrappedReducer(switched, { type: 'INSIGHTS_DONE', requestId: 1, items: ['old'], source: 'ai' });
  expect(late).toBe(switched);
  expect(late.insights.status).toBe('loading');
});

test('LOAD_FAILED drops any report, RESET returns to idle', () => {
  const failed = wrappedReducer(loaded, { type: 'LOAD_FAILED', message: 'bad csv' });
  expect(failed).toEqual({ status: 'error', message: 'bad csv' });
  expect(wrappedReducer(failed, { type: 'RESET' })).toBe(initialState);
});

test('SELECT_YEAR and INSIGHTS_DONE do nothing outside ready', () => {
  expect(wrappedReducer(initialState, { type: 'SELECT_YEAR', year: 2025, stats, requestId: 3 })).toBe(initialState);
  expect(wrappedReducer(initialState, { type: 'INSIGHTS_DONE', requestId: 3, items: [], source: 'ai' })).toBe(initialState);
});
