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

const createPrompt = (stats) => `
Based on this IMDb movie watching data, provide exactly 3 witty, personalized insights:

Total movies watched: ${stats.totalMovies}
Average rating given: ${stats.averageRating}/10
Top genre: ${stats.topGenres?.[0]?.name || 'Unknown'}
Favorite director: ${stats.topDirectors?.[0]?.name || 'Various'}

Provide insights as a numbered list (1. 2. 3.) - be funny, insightful, and personal. Keep each insight under 150 characters.
`;

const parseInsights = (content) => {
  const lines = content.split('\n').filter(line => line.trim());
  const insights = [];

  for (const line of lines) {
    const match = line.match(/^\d+\.\s*(.+)$/);
    if (match) {
      insights.push(match[1].trim());
    }
  }

  return insights.slice(0, 3);
};

const getFallbackInsights = (stats) => [
  `You've watched ${stats.totalMovies} movies - that's dedication! 🎬`,
  `Your taste leans heavily toward ${stats.topGenres?.[0]?.name || 'cinema'} - clearly a person of culture.`,
  `Average rating: ${stats.averageRating}/10 - not too harsh, not too lenient. Perfectly balanced.`,
];
