import { buildBeats, buildWall, beatSpotIds, WALL_CAP } from './storyBeats';
import { calculateStats } from './statsEngine';
import { generateCharacterRole } from './characterRoles';

const row = (id, title, rating, imdbRating, genres = ['Drama']) => ({
  id, title, rating, imdbRating, genres, ratedYear: 2026, releaseYear: 1990, directors: [],
});

const titles = [
  row('tt1', 'Alpha', 10, 9.3),
  row('tt2', 'Beta', 10, 9.2),
  row('tt3', 'Gamma', 6, 8.9, ['Crime']),
  row('tt4', 'Delta', 9, 8.8),
];

const make = (list, insights = { status: 'loading' }) => {
  const stats = calculateStats(list);
  return buildBeats({ titles: list, stats, role: generateCharacterRole(stats), year: 2026, insights });
};

test('a full year gets every beat, opening first and share last', () => {
  const ids = make(titles).map((b) => b.id);
  expect(ids).toEqual(['open', 'top', 'genre', 'tens', 'split', 'role', 'share']);
});

test('the split beat spotlights the title with the biggest gap', () => {
  const split = make(titles).find((b) => b.id === 'split');
  expect(split.focus).toBe('tt3');
  expect(split.headline.join('')).toBe('Gamma: you 6, the crowd 8.9.');
});

test('beats with missing data are skipped', () => {
  const ids = make([row('tt9', 'Solo', 8, 0)]).map((b) => b.id);
  expect(ids).not.toContain('genre');
  expect(ids).not.toContain('tens');
  expect(ids).not.toContain('split');
  expect(ids[0]).toBe('open');
  expect(ids[ids.length - 1]).toBe('share');
});

test('an AI insight adds a beat; a fallback does not', () => {
  const ai = { status: 'done', source: 'ai', items: [{ headline: 'Big pattern', detail: 'Here is why.' }] };
  const beat = make(titles, ai).find((b) => b.id === 'insight');
  expect(beat.headline[1]).toBe('Big pattern');
  expect(beat.body).toBe('Here is why.');
  expect(make(titles, { ...ai, source: 'fallback' }).some((b) => b.id === 'insight')).toBe(false);
});

test('the wall is capped and always keeps spotlighted titles', () => {
  const many = Array.from({ length: 60 }, (_, i) => row(`tt${100 + i}`, `T${i}`, 9, 8));
  many.push(row('ttlow', 'Low', 1, 9));
  const wall = buildWall(many, ['ttlow']);
  expect(wall).toHaveLength(WALL_CAP);
  expect(wall.some((t) => t.id === 'ttlow')).toBe(true);
  expect(beatSpotIds(make(titles))).toContain('tt1');
});
