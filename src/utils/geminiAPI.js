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

export const generateInsights = async (stats, retryCount = 0) => {
  // Check if quota is still exceeded
  if (isQuotaExceeded()) {
    console.warn('Gemini API quota exceeded. Using fallback insights.');
    return getFallbackInsights(stats);
  }

  if (!API_KEY) {
    console.warn('Gemini API key not configured. Using fallback insights.');
    return getFallbackInsights(stats);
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
        return getFallbackInsights(stats);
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

    return parseInsights(content);
  } catch (error) {
    console.warn('Gemini API error, using fallback insights:', error.message);
    return getFallbackInsights(stats);
  }
};

const createPrompt = (stats) => {
  const {
    totalMovies,
    averageRating,
    avgImdbRating,
    ratingDifference,
    harsherThanAverage,
    ratingTendency,
    topGenres,
    topDirectors,
    mostVoted,
    topRatedMovies,
    decadeStats,
    contentTypes,
    totalHoursWatched,
    mostCommonRating,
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

  return `You are a witty movie critic analyzing someone's IMDb watch history. Provide 4-5 specific, entertaining, and DETAILED insights about their movie taste and patterns. Each insight should be 2-3 sentences long, be personal, reference actual films when possible, and make observations that feel genuine and insightful.

DATA SUMMARY:
📊 Total movies: ${totalMovies}
⭐ Your average rating: ${averageRating}/10
📈 IMDb average: ${avgImdbRating}/10 (You're ${comparisonText})
🎯 Most common rating: ${mostCommonRating}/10
⏱️ Hours watched: ${totalHoursWatched || 'N/A'} (${totalHoursWatched ? ((totalHoursWatched / 24).toFixed(1)) : 'N/A'} full days)

🎬 GENRE PREFERENCES:
${genreList}

🎥 FAVORITE DIRECTORS:
${directorList}

⭐ MOST VOTED FILMS YOU WATCHED:
${mostVotedList}

🏆 HIGHEST RATED (8+/10):
${topRatedList}

📅 FAVORITE ERAS:
${decadeList}

📺 CONTENT MIX:
${typeList}

🔍 YOUR TASTE PROFILE:
- Tendency: ${ratingTendency} rater
- Compared to IMDb: ${comparisonText}

Now write 4-5 DETAILED insights. Be witty, specific, entertaining, and make each insight 2-3 sentences. Use **bold** for emphasis, *italics* for nuance. Format each on a new line starting with a number (1. 2. 3. etc) followed by the FULL insight paragraph, not just a phrase.`;
};

const parseInsights = (content) => {
  // Split by numbered items (1. 2. 3. etc)
  const insightMatches = content.match(/\d+\.\s*(.+?)(?=\n\d+\.|$)/gs);
  const insights = [];

  if (insightMatches) {
    for (const match of insightMatches) {
      // Extract the text after the number
      const text = match.replace(/^\d+\.\s*/, '').trim();
      if (text.length > 0) {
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
    text: `You've watched **${stats.totalMovies}** movies - that's ${stats.totalHoursWatched ? '**' + stats.totalHoursWatched + ' hours**' : 'serious dedication'}! Your commitment to cinema is evident in the breadth and depth of your watch history. 🎬`,
    emoji: '🎬'
  });

  if (stats.topGenres?.[0]) {
    insights.push({
      text: `**${stats.topGenres[0].name}** is clearly your favorite genre with **${stats.topGenres[0].count}** films watched. This demonstrates a strong preference for the storytelling and themes that define this category.`,
      emoji: '🎯'
    });
  }

  if (stats.harsherThanAverage !== undefined) {
    const msg = stats.harsherThanAverage
      ? `You're a **tough critic** - **${Math.abs(stats.ratingDifference)}** points harsher than the IMDb average. You have exacting standards and aren't afraid to call out films that don't meet your expectations.`
      : `You're **more generous** than IMDb - **${Math.abs(stats.ratingDifference)}** points higher on average. You appreciate the art of filmmaking and often find value in films that others might overlook.`;
    insights.push({
      text: msg,
      emoji: '⭐'
    });
  }

  if (stats.topDirectors?.[0]) {
    insights.push({
      text: `**${stats.topDirectors[0].name}** is your favorite director with **${stats.topDirectors[0].count}** films in your watchlist. This shows you're drawn to their distinctive style and vision.`,
      emoji: '🎥'
    });
  }

  if (stats.ratingTendency) {
    insights.push({
      text: `Your *${stats.ratingTendency.toLowerCase()}* rating pattern shows an average of **${stats.averageRating}/10**. This reflects your overall approach to rating films and your viewing preferences over time.`,
      emoji: '📊'
    });
  }

  return insights.slice(0, 5);
};
