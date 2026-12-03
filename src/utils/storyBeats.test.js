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
  expect(ids).toEqual(['open', 'top', 'genre', 'tens', 'split', 'role', 'share']); // films only: no series beat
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

describe('show and year beats', () => {
  const base = { totalMovies: 3, topGenres: [], hasRuntimeData: false };

  test('a show beat needs 5+ episodes of one show', () => {
    const show = { name: 'The Traitors UK', episodes: 6, average: '8.8', best: { title: 'The Final', rating: 10 } };
    const beats = buildBeats({ titles: [], stats: { ...base, topShows: [show] }, role: null, year: 2026 });
    expect(beats.find((b) => b.id === 'show').headline).toEqual(['You rated ', '6 episodes', ' of The Traitors UK.']);
    const few = buildBeats({ titles: [], stats: { ...base, topShows: [{ ...show, episodes: 4 }] }, role: null, year: 2026 });
    expect(few.find((b) => b.id === 'show')).toBeUndefined();
  });

  test('a year beat needs 10+ titles in the earlier year', () => {
    const tn = {
      prevYear: 2025,
      change: -40,
      then: { count: 20, average: '8.1', topGenre: 'Drama' },
      now: { count: 12, average: '7.4', topGenre: 'Comedy' },
    };
    const beats = buildBeats({ titles: [], stats: { ...base, thenAndNow: tn }, role: null, year: 2026 });
    const beat = beats.find((b) => b.id === 'then');
    expect(beat.headline).toEqual(['', '40% fewer', ' titles than 2025.']);
    expect(beat.body).toBe('Your average went from 8.1 to 7.4. Your top genre moved from Drama to Comedy.');
    const thin = { ...tn, then: { ...tn.then, count: 9 } };
    expect(buildBeats({ titles: [], stats: { ...base, thenAndNow: thin }, role: null, year: 2026 }).find((b) => b.id === 'then')).toBeUndefined();
  });

  test('episodes go to the back of the wall', () => {
    const titles = [
      { id: 'e', title: 'Show: E1', rating: 10, titleType: 'TV Episode' },
      { id: 'm', title: 'Film', rating: 8, titleType: 'Movie' },
    ];
    expect(buildWall(titles).map((t) => t.id)).toContain('m');
    const capped = buildWall([...Array(45)].map((_, i) => ({ id: `e${i}`, rating: 10, titleType: 'TV Episode' })).concat(titles));
    expect(capped.map((t) => t.id)).toContain('m');
  });
});

test('the number one names its kind, and the other kind gets a beat', () => {
  const titles = [
    { id: 'f', title: 'Film', rating: 10, titleType: 'Movie', genres: [] },
    { id: 's', title: 'Series', rating: 9, titleType: 'TV Series', genres: [] },
  ];
  const stats = calculateStats(titles);
  const beats = buildBeats({ titles, stats, role: null, year: 2026 });
  expect(beats.find((b) => b.id === 'top').label).toBe('Your number one film');
  expect(beats.find((b) => b.id === 'other')).toMatchObject({ label: 'Your number one series', focus: 's' });
  expect(beats[0].body).toMatch(/^1 film and 1 series\./);
});
