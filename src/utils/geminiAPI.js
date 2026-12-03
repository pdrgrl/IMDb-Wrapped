/**
 * Gemini API Integration for AI-powered insights
 * Includes rate limiting, retry logic, and graceful fallback on quota exceeded
 * Disables thinking to reduce token usage and quota consumption
 */

const API_KEY = process.env.REACT_APP_GEMINI_API_KEY;
const API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

// Rate limiting state
let lastRequestTime = 0;
let quotaExceededUntil = 0;
const MIN_REQUEST_INTERVAL = 1000; // 1 second between requests

const isQuotaExceeded = () => {
  return Date.now() < quotaExceededUntil;
};

const waitForRateLimit = async () => {
  const timeSinceLastRequest = Date.now() - lastRequestTime;
  if (timeSinceLastRequest < MIN_REQUEST_INTERVAL) {
    await new Promise(resolve =>
      setTimeout(resolve, MIN_REQUEST_INTERVAL - timeSinceLastRequest)
    );
  }
};

const parseRetryAfter = (errorMessage) => {
  const match = errorMessage.match(/retry in ([0-9.]+)s/i);
  if (match) {
    return parseInt(match[1]) * 1000 + 1000; // Add 1s buffer
  }
  return 60000; // Default 1 minute
};

/**
 * Returns { items, source }. `source` is 'ai' when Gemini answered with
 * usable insights, else 'fallback' (built-in insights from the stats).
 * Never throws: every failure path resolves to fallback insights.
 */
export const generateInsights = async (stats, retryCount = 0) => {
  // Check if quota is still exceeded
  if (isQuotaExceeded()) {
    console.warn('Gemini API quota exceeded. Using fallback insights.');
    return fallback(stats);
  }

  if (!API_KEY) {
    console.warn('Gemini API key not configured. Using fallback insights.');
    return fallback(stats);
  }

  const prompt = createPrompt(stats);

  try {
    // Wait for rate limit
    await waitForRateLimit();
    lastRequestTime = Date.now();

    const response = await fetch(`${API_URL}?key=${API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: prompt,
              },
            ],
          },
        ],
        // Disable thinking to reduce token usage and quota consumption
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 2000,
          thinkingConfig: {
            thinkingBudget: 0, // Disables thinking
          },
        },
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      const errorMessage = error.error?.message || `HTTP ${response.status}`;

      // Handle quota exceeded
      if (response.status === 429 || errorMessage.includes('quota')) {
        const waitTime = parseRetryAfter(errorMessage);
        quotaExceededUntil = Date.now() + waitTime;
        console.warn(
          `Gemini API quota exceeded. Fallback mode for ${(waitTime / 1000).toFixed(1)}s`
        );
        return fallback(stats);
      }

      // Retry on other errors (max 2 retries)
      if (retryCount < 2) {
        console.warn(`API error, retrying... (${retryCount + 1}/2)`);
        await new Promise(resolve => setTimeout(resolve, 2000));
        return generateInsights(stats, retryCount + 1);
      }

      throw new Error(errorMessage);
    }

    const data = await response.json();
    const content = data.candidates?.[0]?.content?.parts?.[0]?.text || '';

    const parsed = parseInsights(content);
    if (parsed.length === 0) {
      console.warn('Gemini response had no usable insights. Using fallback insights.');
      return fallback(stats);
    }
    return { items: parsed, source: 'ai' };
  } catch (error) {
    console.warn('Gemini API error, using fallback insights:', error.message);
    return fallback(stats);
  }
};

const fallback = (stats) => ({ items: getFallbackInsights(stats), source: 'fallback' });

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

  return `You are a witty movie critic. Write exactly 5 detailed insights about this person's movie taste. IMPORTANT: Each insight MUST be 3-4 complete sentences. Make them witty, specific, reference actual film titles, and use **bold** for emphasis and *italics* for nuance.

Format: Start each insight with a number followed by a period (1. 2. 3. etc) then write the FULL insight.

DATA:
📊 Total movies: ${totalMovies}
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

const getFallbackInsights = (stats) => {
  const insights = [];

  insights.push({
    text: `You've watched **${stats.totalMovies}** films totaling **${stats.totalHoursWatched}** hours. That's ${stats.totalHoursWatched ? '**' + (stats.totalHoursWatched / 24).toFixed(1) + ' full days**' : 'impressive dedication'}! Your commitment to cinema is clearly reflected in the breadth and depth of your watch history. Most viewers don't accumulate this kind of viewing experience.`,
    emoji: '🎬'
  });

  if (stats.topGenres?.[0]) {
    insights.push({
      text: `**${stats.topGenres[0].name}** dominates your watchlist with **${stats.topGenres[0].count}** films. This demonstrates a strong, consistent preference for the storytelling approaches and themes that define this category. You've clearly found a niche that speaks to your viewing preferences.`,
      emoji: '🎯'
    });
  }

  if (stats.harsherThanAverage !== undefined) {
    const msg = stats.harsherThanAverage
      ? `You're a **tough critic** - rating films **${Math.abs(stats.ratingDifference)}** points lower than the IMDb average. You have exacting standards and aren't afraid to penalize films that don't meet your expectations. Your low ratings are hard-earned badges of honor for truly great films.`
      : `You're **more generous** than most viewers - your ratings average **${Math.abs(stats.ratingDifference)}** points higher than IMDb. You appreciate the art and effort in filmmaking, often finding value in films that others might overlook. This generosity doesn't mean low standards; it means you understand nuance.`;
    insights.push({
      text: msg,
      emoji: '⭐'
    });
  }

  if (stats.topDirectors?.[0]) {
    insights.push({
      text: `**${stats.topDirectors[0].name}** is your clear favorite director with **${stats.topDirectors[0].count}** films in your watchlist. You're drawn to their distinctive style and recurring themes. This loyalty to a filmmaker shows you appreciate auteur-driven cinema and consistent vision.`,
      emoji: '🎥'
    });
  }

  if (stats.ratingTendency) {
    insights.push({
      text: `Your *${stats.ratingTendency.toLowerCase()}* rating tendency manifests in an average score of **${stats.averageRating}/10**. This pattern reveals your overall approach to evaluating films and reflects your consistent viewing preferences over time. You're predictable in the best way - your ratings tell a coherent story.`,
      emoji: '📊'
    });
  }

  return insights.slice(0, 5);
};
