/**
 * IMDb "Title Type" values, grouped the way the app shows them, in British
 * English. Unknown types count as films.
 */
export const TYPE_GROUPS = [
  { key: 'films', label: 'Films', one: 'film', many: 'films', types: ['Movie', 'TV Movie', 'Video'] },
  { key: 'series', label: 'Series', one: 'series', many: 'series', types: ['TV Series', 'TV Mini Series'] },
  { key: 'episodes', label: 'Episodes', one: 'episode', many: 'episodes', types: ['TV Episode'] },
  { key: 'shorts', label: 'Shorts', one: 'short', many: 'shorts', types: ['Short', 'TV Short'] },
  { key: 'specials', label: 'TV specials', one: 'TV special', many: 'TV specials', types: ['TV Special'] },
  { key: 'games', label: 'Video games', one: 'video game', many: 'video games', types: ['Video Game'] },
  { key: 'music', label: 'Music videos', one: 'music video', many: 'music videos', types: ['Music Video'] },
  { key: 'podcasts', label: 'Podcasts', one: 'podcast', many: 'podcasts', types: ['Podcast Series', 'Podcast Episode'] },
];

const BY_TYPE = Object.fromEntries(TYPE_GROUPS.flatMap((g) => g.types.map((t) => [t, g])));

export const groupOf = (titleType) => BY_TYPE[titleType] || TYPE_GROUPS[0];

/** "8 films, 3 series and 2 episodes", largest group first. */
export const typeMix = (titles) => {
  const counts = new Map();
  titles.forEach((t) => {
    const g = groupOf(t.titleType);
    counts.set(g, (counts.get(g) || 0) + 1);
  });
  const parts = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([g, n]) => `${n} ${n === 1 ? g.one : g.many}`);
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : parts[0] || '';
};
