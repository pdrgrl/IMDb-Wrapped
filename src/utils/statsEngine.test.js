import { showNameOf, rollUpShows, rankFavourites, favouriteGroups, deepCuts, busiestDay, compareYears } from './statsEngine';
import { typeMix } from './titleTypes';

const t = (title, extra = {}) => ({
  id: title,
  title,
  rating: 9,
  imdbRating: 8,
  titleType: 'Movie',
  ratedYear: 2026,
  releaseYear: 2020,
  genres: ['Drama'],
  dateRated: '2026-05-01',
  numVotes: 50000,
  ...extra,
});
const ep = (title, rating = 9, extra = {}) => t(title, { titleType: 'TV Episode', rating, ...extra });

test('an episode belongs to the longest matching series in the export', () => {
  const series = ['Star Wars', 'Star Wars: Andor'];
  expect(showNameOf('Star Wars: Andor: One Way Out', series)).toBe('Star Wars: Andor');
  expect(showNameOf('Stranger Things: Chapter Eight: The Rightside Up', [])).toBe('Stranger Things');
  expect(showNameOf('The Traitors UK: Episode #4.6', [])).toBe('The Traitors UK');
  expect(showNameOf('Untitled', [])).toBeNull();
});

test('shows need 2+ episodes, and never pull in films or series rows', () => {
  const shows = rollUpShows([
    ep('The Traitors UK: Episode #4.5', 9),
    ep('The Traitors UK: Episode #4.6', 10),
    ep('The Traitors UK: The Final', 8),
    ep('Young Sherlock: Pilot', 9),
    t('Star Wars: Episode IV - A New Hope'),
    t('The Traitors UK', { titleType: 'TV Series' }),
  ]);
  expect(shows).toEqual([
    {
      name: 'The Traitors UK',
      episodes: 3,
      average: '9.0',
      best: { title: 'Episode #4.6', rating: 10 },
      ids: ['The Traitors UK: Episode #4.5', 'The Traitors UK: Episode #4.6', 'The Traitors UK: The Final'],
    },
  ]);
});

test('favourites leave out episodes; score ties go to the newest rated', () => {
  const ranked = rankFavourites([
    t('Older', { rating: 9, dateRated: '2026-02-01' }),
    ep('Show: Episode 1', 10),
    t('Newer', { rating: 9, dateRated: '2026-09-01' }),
    t('Perfect', { rating: 10, dateRated: '2026-01-01' }),
    t('Too low', { rating: 7 }),
  ]).map((m) => m.title);
  expect(ranked).toEqual(['Perfect', 'Newer', 'Older']);
});

test('one favourites row per type group with 5+ ratings, by score then newest rated', () => {
  const films = ['A', 'B', 'C', 'D'].map((x, i) => t(`Film ${x}`, { rating: 8 + (i % 3), dateRated: `2026-0${i + 1}-01` }));
  const tvFilm = t('TV Film', { titleType: 'TV Movie', rating: 6 });
  const series = [t('Series', { titleType: 'TV Series', rating: 9 }), t('Mini', { titleType: 'TV Mini Series', rating: 10 })];
  const eps = [1, 2, 3, 4, 5].map((n) => ep(`Show: E${n}`, 9, { dateRated: `2026-05-0${n}` }));
  const groups = favouriteGroups([...films, tvFilm, ...series, ...eps]);
  expect(groups.map((g) => [g.key, g.count])).toEqual([
    ['films', 5],
    ['episodes', 5],
  ]);
  // scores: A 8, B 9, C 10, D 8; D was rated after A
  expect(groups[0].titles.map((m) => m.title)).toEqual(['Film C', 'Film B', 'Film D', 'Film A']);
  expect(groups[1].titles[0].title).toBe('Show: E5');
});

test('type mix reads in British English', () => {
  expect(typeMix([t('A'), t('B'), t('S', { titleType: 'TV Mini Series' }), ep('X: 1')])).toBe('2 films, 1 series and 1 episode');
  expect(typeMix([t('A')])).toBe('1 film');
});

test('deep cuts count titles under 10,000 votes, episodes excluded', () => {
  const cuts = deepCuts([
    t('Big', { numVotes: 2000000 }),
    t('Small', { numVotes: 900 }),
    t('Mid', { numVotes: 40000 }),
    t('Tiny', { numVotes: 120 }),
    ep('Show: E1', 9, { numVotes: 10 }),
  ]);
  expect(cuts).toEqual({ share: 50, count: 2, mostObscure: { title: 'Tiny', votes: 120 } });
  expect(deepCuts([t('A'), t('B')])).toBeNull();
});

test('busiest day needs 2+ titles on one date', () => {
  expect(busiestDay([t('A', { dateRated: '2026-08-03' }), t('B', { dateRated: '2026-08-03' }), t('C')])).toEqual({
    date: '2026-08-03',
    label: '3 Aug',
    count: 2,
  });
  expect(busiestDay([t('A'), t('B', { dateRated: '2026-01-02' })])).toBeNull();
});

test('years compare with the closest earlier year', () => {
  const all = [
    t('A', { ratedYear: 2026, rating: 8, releaseYear: 2026 }),
    t('B', { ratedYear: 2026, rating: 6, releaseYear: 2016, genres: ['Comedy'] }),
    t('C', { ratedYear: 2026, rating: 7, releaseYear: 2024, genres: ['Comedy'] }),
    t('D', { ratedYear: 2024, rating: 9, releaseYear: 1990 }),
    t('E', { ratedYear: 2024, rating: 9, releaseYear: 2000 }),
    t('F', { ratedYear: 2019, rating: 5 }),
  ];
  expect(compareYears(all, 2026)).toEqual({
    prevYear: 2024,
    now: { count: 3, average: '7.0', topGenre: 'Comedy', medianAge: 2 },
    then: { count: 2, average: '9.0', topGenre: 'Drama', medianAge: 29 },
    change: 50,
    since: { year: 2019, count: 6 },
  });
  expect(compareYears(all, 2019)).toBeNull();
});
