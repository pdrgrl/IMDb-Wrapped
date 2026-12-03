import { calculateStats } from './statsEngine';
import { generateInsights, parseInsights, createPrompt } from './insights';
import { generateCharacterRole } from './characterRoles';

const row = (title, rating, imdbRating, releaseYear, extra = {}) => ({
  id: title,
  title,
  rating,
  imdbRating,
  releaseYear,
  year: 2026,
  ratedYear: 2026,
  runtimeMins: 0,
  genres: ['Drama'],
  directors: ['A. Director'],
  titleType: 'Movie',
  ...extra,
});

// High scorer who sits 0.2 below IMDb: "in step", never "tough critic".
const highScorer = [row('A', 10, 9.3, 1994), row('B', 9, 9.2, 1972), row('C', 7, 8.7, 1999), row('D', 9, 8.8, 1994)];

test('a gap under 0.3 points is "in step" with IMDb', () => {
  const stats = calculateStats(highScorer);
  expect(stats.ratingDifference).toBe('-0.2');
  expect(stats.imdbComparison).toBe('in-step');
});

test('larger gaps are harsher or generous', () => {
  expect(calculateStats([row('X', 5, 8, 2000)]).imdbComparison).toBe('harsher');
  expect(calculateStats([row('Y', 9, 6, 2000)]).imdbComparison).toBe('generous');
});

test('fallback insights state new facts, with no padding or "null"', async () => {
  const { items, source, reason } = await generateInsights(calculateStats(highScorer), null);
  expect(source).toBe('fallback');
  expect(reason).toBe('no-key');
  expect(items).toEqual([
    { headline: 'Your biggest split with IMDb: C', detail: 'You gave it 7. The IMDb crowd gives it 8.7.' },
    { headline: 'One perfect 10 this year', detail: 'A.' },
    { headline: 'Your most repeated pairing: A. Director and Drama', detail: '4 of your titles this year.' },
  ]);
  expect(JSON.stringify(items)).not.toMatch(/null|tough critic|films|\*/);
});

test('AI answers parse from JSON, with fences and stray markdown removed', () => {
  const answer = [
    'Sure!',
    '```json',
    '{"insights":[{"headline":"**Late** bloomer","detail":"You rated *C* lowest 🎬."},{"headline":"","detail":"x"}]}',
    '```',
  ].join('\n');
  expect(parseInsights(answer)).toEqual([{ headline: 'Late bloomer', detail: 'You rated C lowest.' }]);
  expect(parseInsights('1. not json')).toEqual([]);
});

test('the prompt carries one row per title and the rules', () => {
  const prompt = createPrompt(calculateStats(highScorer), highScorer.map((t) => ({ ...t, dateRated: '2026-03-01' })));
  expect(prompt).toContain('03 | C | 1999 | Movie | Drama | A. Director | 7 | 8.7 | -1.7');
  expect(prompt).toContain('"insights"');
  expect(prompt).toMatch(/No markdown, no emoji/);
});

test('the role explains itself', () => {
  const role = generateCharacterRole(calculateStats(highScorer));
  expect(role.role).toMatch(/^The /);
  expect(role.reason).toBe('Because Drama led your year and you average 8.8/10.');
});
