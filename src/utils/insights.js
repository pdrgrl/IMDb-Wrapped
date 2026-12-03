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
export const generateInsights = async (stats, ai, titles = [], retryCount = 0) => {
  const adapter = ai?.provider && AI_PROVIDERS[ai.provider];
  if (!adapter || !ai.key) return fallback(stats, 'no-key');
  if (Date.now() < (quotaExceededUntil[ai.provider] || 0)) return fallback(stats, 'rate-limited');

  const model = ai.model?.trim() || adapter.defaultModel;
  const { url, init } = adapter.request(createPrompt(stats, titles), ai.key.trim(), model);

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
        return generateInsights(stats, ai, titles, retryCount + 1);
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

// Rows sent to the model. Capped so the prompt stays small on huge exports.
const MAX_ROWS = 150;

const fmt = (n) => (Number.isFinite(n) && n > 0 ? String(n) : '-');

const titleTable = (titles) => {
  const rows = [...titles]
    .sort((a, b) => (a.dateRated || '').localeCompare(b.dateRated || ''))
    .slice(0, MAX_ROWS)
    .map((t) => {
      const month = (t.dateRated || '').slice(5, 7) || '-';
      const diff = t.rating > 0 && t.imdbRating > 0 ? (t.rating - t.imdbRating).toFixed(1).replace(/^(?!-)/, '+') : '-';
      const genres = (t.genres || []).slice(0, 3).join('/') || '-';
      const director = (t.directors || [])[0] || '-';
      return `${month} | ${t.title} | ${t.releaseYear || '-'} | ${t.titleType || 'Movie'} | ${genres} | ${director} | ${fmt(t.rating)} | ${fmt(t.imdbRating)} | ${diff}`;
    });
  const note = titles.length > MAX_ROWS ? ` (first ${MAX_ROWS} of ${titles.length} by date)` : '';
  return { rows: rows.join('\n'), note };
};

// Facts from outside this year's rows: the year before, shows, vote counts.
const context = (stats) => {
  const lines = [];
  const tn = stats.thenAndNow;
  if (tn) {
    lines.push(
      `Previous year with ratings (${tn.prevYear}): ${tn.then.count} titles, average ${tn.then.average}, top genre ${tn.then.topGenre || '-'}, median age at rating ${tn.then.medianAge ?? '-'} years. This year: median age at rating ${tn.now.medianAge ?? '-'} years.`
    );
  }
  (stats.topShows || []).slice(0, 3).forEach((s) => lines.push(`Show: ${s.name}, ${s.episodes} episodes rated, average ${s.average}.`));
  if (stats.deepCuts) lines.push(`Titles under 10,000 IMDb votes: ${stats.deepCuts.count}. Fewest votes: ${stats.deepCuts.mostObscure.title} (${stats.deepCuts.mostObscure.votes}).`);
  return lines.length ? ['', ...lines].join('\n') : '';
};

// The prompt follows the app's rules for agent text: short, literal sentences.
export const createPrompt = (stats, titles = []) => {
  const { rows, note } = titleTable(titles);
  const year = titles[0]?.ratedYear || '';
  const mix = (stats.contentTypes || []).map((t) => `${t.type} ${t.count}`).join(', ') || 'Movie';
  const imdb = stats.avgImdbRating ? `, IMDb ${stats.avgImdbRating}` : '';

  return `You analyse one person's IMDb ratings from ${year}. Find the 3 most surprising patterns in the data below.

Rules:
- Use only the data below. Do not invent titles, people, plots or facts.
- Every insight names at least one title from the data and gives the numbers that prove it.
- Look for: big disagreements with IMDb (the "diff" column), changes across the months or against the previous year, clusters by decade, genre, director or show, and what separates the person's 10s from their lowest scores.
- Do not restate totals: number of titles, average score, top genre or hours watched.
- No praise, no jokes, no clichés. Do not use: cinephile, eclectic, journey, true fan, great taste, hidden gem.
- Write in British English: "films", not "movies"; "series", not "shows"; "favourite". Say "titles" for films and series together.
- Headline: at most 10 words. Detail: one sentence, at most 25 words.
- Plain text only. No markdown, no emoji.

Return only JSON in this exact shape, with 3 items:
{"insights":[{"headline":"...","detail":"..."}]}

DATA
Titles rated: ${stats.totalMovies} (${mix}). Average: you ${stats.averageRating}${imdb}.${context(stats)}
Columns: month | title | release year | type | genres | director | your score | IMDb score | diff (you minus IMDb)${note}
${rows}`;
};

const clean = (text) =>
  String(text || '')
    .replace(/[*_`#]/g, '')
    .replace(/\p{Extended_Pictographic}\uFE0F?/gu, '')
    .replace(/\s+/g, ' ')
    .replace(/\s+([.,!?;:])/g, '$1')
    .trim();

// Reads {"insights":[{headline, detail}]} from the model's text. Models
// sometimes wrap JSON in a code fence or add a sentence around it.
export const parseInsights = (content) => {
  const text = String(content || '');
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) return [];
  try {
    const data = JSON.parse(text.slice(start, end + 1));
    const list = Array.isArray(data) ? data : data.insights;
    if (!Array.isArray(list)) return [];
    return list
      .map((item) => ({ headline: clean(item?.headline), detail: clean(item?.detail) }))
      .filter((item) => item.headline && item.detail)
      .slice(0, 3);
  } catch {
    return [];
  }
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
      headline: `Your biggest split with IMDb: ${d.title}`,
      detail: `You gave it ${d.rating}. The IMDb crowd gives it ${d.imdbRating}.`,
    });
  }

  const show = stats.topShows?.[0];
  if (show && show.episodes >= 3) {
    insights.push({
      headline: `${show.episodes} episodes of ${show.name}`,
      detail: `Your average across them is ${show.average}. Your best: ${show.best.title}, a ${show.best.rating}.`,
    });
  }

  const tn = stats.thenAndNow;
  if (tn && tn.then.count >= 5 && tn.now.medianAge != null && tn.then.medianAge != null && tn.now.medianAge !== tn.then.medianAge) {
    const newer = tn.now.medianAge < tn.then.medianAge;
    insights.push({
      headline: newer ? 'You moved toward newer titles' : 'You went further back in time',
      detail: `Your typical title was ${tn.now.medianAge} years old when you rated it, against ${tn.then.medianAge} in ${tn.prevYear}.`,
    });
  }

  const cuts = stats.deepCuts;
  if (cuts && cuts.count > 0) {
    insights.push({
      headline: `Your rarest pick: ${cuts.mostObscure.title}`,
      detail: `${cuts.mostObscure.votes.toLocaleString('en-GB')} IMDb votes. ${cuts.count} of your titles have under 10,000.`,
    });
  }

  const tens = stats.perfectTens || [];
  if (tens.length > 0) {
    insights.push({
      headline: tens.length === 1 ? 'One perfect 10 this year' : `${tens.length} perfect 10s this year`,
      detail:
        tens.length === 1
          ? `${tens[0]}.`
          : `${listTitles(tens.slice(0, 4))}${tens.length > 4 ? ' and more' : ''}.`,
    });
  }

  const pair = stats.favoriteGenreDirectorPair;
  if (pair && pair[1] >= 2) {
    const [director, genre] = pair[0].split('|');
    insights.push({
      headline: `Your most repeated pairing: ${director} and ${genre}`,
      detail: `${pair[1]} of your titles this year.`,
    });
  }

  if (stats.oldestTitle) {
    insights.push({
      headline: `Your oldest pick is from ${stats.oldestTitle.releaseYear}`,
      detail: `${stats.oldestTitle.title}.`,
    });
  }

  if (insights.length === 0) {
    insights.push({ headline: `You rated ${stats.totalMovies} titles this year`, detail: 'Rate more to see patterns.' });
  }

  return insights.slice(0, 3);
};
