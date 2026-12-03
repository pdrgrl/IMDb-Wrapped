/**
 * AI insights with bring-your-own-key providers (see aiProviders.js).
 * Includes a per-provider rate limit, a quota breaker, retry on server
 * errors, and a built-in fallback that needs no key.
 */
import { AI_PROVIDERS } from './aiProviders';

const MIN_REQUEST_INTERVAL = 1000; // 1 second between requests per provider
const lastRequestTime = {};
const quotaExceededUntil = {};

const waitForRateLimit = async (provider) => {
  const elapsed = Date.now() - (lastRequestTime[provider] || 0);
  if (elapsed < MIN_REQUEST_INTERVAL) {
    await new Promise((resolve) => setTimeout(resolve, MIN_REQUEST_INTERVAL - elapsed));
  }
  lastRequestTime[provider] = Date.now();
};

const parseRetryAfter = (errorMessage) => {
  const match = errorMessage.match(/retry in ([0-9.]+)s/i);
  return match ? parseInt(match[1], 10) * 1000 + 1000 : 60000;
};

/**
 * ai: { provider, key, model? } or null.
 * Returns { items, source: 'ai' | 'fallback', reason? }.
 * reason: 'no-key' | 'invalid-key' | 'rate-limited' | 'empty' | 'error'.
 * Never throws: every failure path resolves to fallback insights.
 */
export const generateInsights = async (stats, ai, retryCount = 0) => {
  const adapter = ai?.provider && AI_PROVIDERS[ai.provider];
  if (!adapter || !ai.key) return fallback(stats, 'no-key');
  if (Date.now() < (quotaExceededUntil[ai.provider] || 0)) return fallback(stats, 'rate-limited');

  const model = ai.model?.trim() || adapter.defaultModel;
  const { url, init } = adapter.request(createPrompt(stats), ai.key.trim(), model);

  try {
    await waitForRateLimit(ai.provider);
    const response = await fetch(url, init);

    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      const errorMessage = body.error?.message || body.message || `HTTP ${response.status}`;

      if (response.status === 401 || response.status === 403) {
        console.warn(`${adapter.label} rejected the API key: ${errorMessage}`);
        return fallback(stats, 'invalid-key');
      }
      if (response.status === 429 || /quota/i.test(errorMessage)) {
        quotaExceededUntil[ai.provider] = Date.now() + parseRetryAfter(errorMessage);
        console.warn(`${adapter.label} rate limit reached: ${errorMessage}`);
        return fallback(stats, 'rate-limited');
      }
      if (response.status >= 500 && retryCount < 2) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
        return generateInsights(stats, ai, retryCount + 1);
      }
      throw new Error(errorMessage);
    }

    const parsed = parseInsights(adapter.readText(await response.json()));
    if (parsed.length === 0) return fallback(stats, 'empty');
    return { items: parsed, source: 'ai' };
  } catch (error) {
    console.warn(`${adapter.label} insights failed: ${error.message}`);
    return fallback(stats, 'error');
  }
};

const fallback = (stats, reason) => ({ items: getFallbackInsights(stats), source: 'fallback', reason });

const createPrompt = (stats) => {
  const {
    totalMovies,
    averageRating,
    avgImdbRating,
    ratingDifference,
    harsherThanAverage,
    topGenres,
    topDirectors,
    mostVoted,
    topRatedMovies,
    decadeStats,
    contentTypes,
  } = stats;

  const genreList = topGenres?.slice(0, 3).map(g => `${g.name} (${g.count})`).join(', ') || 'Various';
  const directorList = topDirectors?.slice(0, 3).map(d => `${d.name} (${d.count})`).join(', ') || 'Various';
  const mostVotedList = mostVoted?.slice(0, 3).map(m => `${m.title}`).join(', ') || 'Unknown';
  const decadeList = decadeStats?.slice(0, 3).map(d => `${d.decade}s (${d.count})`).join(', ') || 'Various';
  const typeList = contentTypes?.map(t => `${t.type} (${t.count})`).join(', ') || 'Movies';
  const topRatedList = topRatedMovies?.slice(0, 3).map(m => m.title).join(', ') || 'Various';

  const comparisonText = harsherThanAverage
    ? `${Math.abs(ratingDifference)} points HARSHER than IMDb average`
    : `${Math.abs(ratingDifference)} points MORE GENEROUS than IMDb average`;

  return `You are a witty movie critic. Write exactly 5 detailed insights about this person's movie and TV taste. IMPORTANT: Each insight MUST be 3-4 complete sentences. Make them witty, specific, reference actual titles, and use **bold** for emphasis and *italics* for nuance. The report already shows these numbers, so find patterns and connections instead of restating counts. Say "titles" when the mix includes TV. Do not call the person harsh or generous unless the gap below is 0.3 points or more.

Format: Start each insight with a number followed by a period (1. 2. 3. etc) then write the FULL insight.

DATA:
📊 Titles rated: ${totalMovies}
⭐ Your avg: ${averageRating}/10 | IMDb avg: ${avgImdbRating}/10 (${comparisonText})
🎬 Top genres: ${genreList}
🎥 Top directors: ${directorList}
⭐ Most voted: ${mostVotedList}
🏆 Highest rated: ${topRatedList}
📅 Eras: ${decadeList}
📺 Mix: ${typeList}

Now write 5 insights with 3-4 sentences each. Be specific and entertaining:`;
};

const parseInsights = (content) => {
  // Remove extra whitespace and normalize
  let normalized = content.trim();
  
  // Split by numbered patterns (1. 2. 3. etc) but keep the numbers
  const parts = normalized.split(/(?=\d+\.\s)/);
  
  const insights = [];
  
  for (const part of parts) {
    // Match number at start
    const match = part.match(/^(\d+\.\s*)(.+)$/s);
    if (match && match[2]) {
      const text = match[2].trim();
      // Only add if there's substantial content (at least 50 characters)
      if (text.length > 50) {
        insights.push({
          text,
          emoji: pickEmoji(text)
        });
      }
    }
  }
  
  return insights.slice(0, 5);
};

const pickEmoji = (text) => {
  const lower = text.toLowerCase();
  if (lower.includes('harsh') || lower.includes('critic') || lower.includes('picky')) return '🎯';
  if (lower.includes('genre') || lower.includes('fan')) return '🎬';
  if (lower.includes('director') || lower.includes('auteur')) return '🎥';
  if (lower.includes('time') || lower.includes('hour') || lower.includes('binge')) return '⏱️';
  if (lower.includes('rate') || lower.includes('rating') || lower.includes('score')) return '⭐';
  if (lower.includes('taste') || lower.includes('prefer') || lower.includes('love')) return '👅';
  if (lower.includes('joy') || lower.includes('enjoy') || lower.includes('generous')) return '😊';
  if (lower.includes('pattern') || lower.includes('trend') || lower.includes('habit')) return '📊';
  if (lower.includes('era') || lower.includes('decade') || lower.includes('classic')) return '📅';
  if (lower.includes('popular') || lower.includes('vote') || lower.includes('consensus')) return '🏆';
  return '🎭';
};

// Built-in insights. Each one states a fact that appears nowhere else in
// the report, in one or two short sentences, with no praise the numbers
// do not support.
const listTitles = (titles) =>
  titles.length <= 2 ? titles.join(' and ') : `${titles.slice(0, -1).join(', ')} and ${titles[titles.length - 1]}`;

const getFallbackInsights = (stats) => {
  const insights = [];
  const d = stats.biggestDisagreement;

  if (d && Math.abs(d.gap) >= 1) {
    insights.push({
      text:
        d.gap < 0
          ? `Your biggest split with IMDb: **${d.title}**. You gave it **${d.rating}**, the crowd gives it **${d.imdbRating}**.`
          : `Your biggest split with IMDb: **${d.title}**. You gave it **${d.rating}**, the crowd only **${d.imdbRating}**.`,
      emoji: '🎯',
    });
  }

  const tens = stats.perfectTens || [];
  if (tens.length > 0) {
    insights.push({
      text:
        tens.length === 1
          ? `One perfect 10 this year: **${tens[0]}**.`
          : `**${tens.length}** perfect 10s this year: ${listTitles(tens.slice(0, 4).map((t) => `*${t}*`))}${tens.length > 4 ? ' and more' : ''}.`,
      emoji: '⭐',
    });
  }

  const pair = stats.favoriteGenreDirectorPair;
  if (pair && pair[1] >= 2) {
    const [director, genre] = pair[0].split('|');
    insights.push({
      text: `Your most repeated pairing: **${director}** and **${genre}**, **${pair[1]}** titles.`,
      emoji: '🎥',
    });
  }

  if (stats.oldestTitle) {
    insights.push({
      text: `Your oldest pick came out in **${stats.oldestTitle.releaseYear}**: *${stats.oldestTitle.title}*.`,
      emoji: '📅',
    });
  }

  if (insights.length === 0) {
    insights.push({ text: `You rated **${stats.totalMovies}** titles this year.`, emoji: '🎬' });
  }

  return insights.slice(0, 5);
};
