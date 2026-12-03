import { calculateStats } from './statsEngine';
import { generateInsights } from './insights';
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
  const text = items.map((i) => i.text).join(' ');
  expect(text).toContain('Your biggest split with IMDb: **C**');
  expect(text).toContain('One perfect 10 this year: **A**');
  expect(text).toContain('Your oldest pick came out in **1972**');
  expect(text).not.toMatch(/null|tough critic|films/);
});

test('the role explains itself', () => {
  const role = generateCharacterRole(calculateStats(highScorer));
  expect(role.role).toMatch(/^The /);
  expect(role.reason).toBe('Because Drama led your year and you average 8.8/10.');
});
