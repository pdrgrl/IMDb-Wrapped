import { parseCSV, extractYearsFromData } from './csvParser';
import { calculateStats } from './statsEngine';

// Header row exactly as IMDb's ratings export writes it.
const HEADER =
  'Const,Your Rating,Date Rated,Title,Original Title,URL,Title Type,IMDb Rating,Runtime (mins),Year,Genres,Num Votes,Release Date,Directors';

const csv = (...rows) => [HEADER, ...rows].join('\r\n');

const AMELIE =
  'tt0211915,9,2026-02-01,Amélie,"Le fabuleux destin d\'Amélie Poulain",https://www.imdb.com/title/tt0211915/,Movie,8.3,122,2001,"Comedy, Romance",800000,2001-04-25,Jean-Pierre Jeunet';
const BREAKING_BAD =
  'tt0903747,10,2025-08-11,Breaking Bad,Breaking Bad,https://www.imdb.com/title/tt0903747/,TV Series,9.5,49,2008,"Crime, Drama, Thriller",2200000,2008-01-20,';

test('reads the real IMDb header, including "Runtime (mins)" and "Num Votes"', () => {
  const [row] = parseCSV(csv(AMELIE));
  expect(row.runtimeMins).toBe(122);
  expect(row.numVotes).toBe(800000);
  expect(row.rating).toBe(9);
  expect(row.imdbRating).toBe(8.3);
  expect(row.genres).toEqual(['Comedy', 'Romance']);
});

test('keeps the English title, not the original title', () => {
  const [row] = parseCSV(csv(AMELIE));
  expect(row.title).toBe('Amélie');
});

test('separates rated year from release year', () => {
  const [row] = parseCSV(csv(AMELIE));
  expect(row.ratedYear).toBe(2026);
  expect(row.releaseYear).toBe(2001);
});

test('ignores a UTF-8 byte-order mark and CRLF line endings', () => {
  const rows = parseCSV('﻿' + csv(AMELIE, BREAKING_BAD));
  expect(rows.map((r) => r.id)).toEqual(['tt0211915', 'tt0903747']);
});

test('handles a quoted field that contains a line break', () => {
  const multiline =
    'tt0000001,7,2026-01-01,"Two\nLines",x,u,Movie,7.0,90,2020,Drama,10,2020-01-01,Someone';
  const [row] = parseCSV(csv(multiline));
  expect(row.title).toBe('Two\nLines');
  expect(row.runtimeMins).toBe(90);
});

test('stats get hours and decades from the parsed rows', () => {
  const rows = parseCSV(csv(AMELIE, BREAKING_BAD));
  expect(extractYearsFromData(rows)).toEqual([2026, 2025]);
  const stats = calculateStats(rows);
  expect(stats.hasRuntimeData).toBe(true);
  expect(stats.totalHoursWatched).toBe('2.9');
  expect(stats.decadeStats.map((d) => d.decade).sort()).toEqual([2000]);
  expect(stats.mostVoted[0].title).toBe('Breaking Bad');
});
