/**
 * Gemini API Integration for AI-powered insights
 */

const API_KEY = process.env.REACT_APP_GEMINI_API_KEY;
const API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

export const generateInsights = async (stats) => {
  if (!API_KEY) {
    throw new Error('Gemini API key not configured. Check your .env.local file.');
  }

  const prompt = createPrompt(stats);

  try {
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
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'API error');
    }

    const data = await response.json();
    const content = data.candidates?.[0]?.content?.parts?.[0]?.text || '';

    return parseInsights(content);
  } catch (error) {
    console.error('Gemini API error:', error);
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
