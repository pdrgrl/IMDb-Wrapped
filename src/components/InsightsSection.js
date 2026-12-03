import React from 'react';
import './InsightsSection.css';

// Simple markdown renderer for bold (**text**), italics (*text*), and code formatting
const renderMarkdown = (text) => {
  if (!text) return text;

  // Split by bold markers (**)
  const parts = text.split(/\*\*([^*]+)\*\*/g);

  return parts.map((part, idx) => {
    // Every even index is normal text, odd indices are bold
    if (idx % 2 === 1) {
      return (
        <strong key={idx}>{renderItalics(part)}</strong>
      );
    }
    return <span key={idx}>{renderItalics(part)}</span>;
  });
};

const renderItalics = (text) => {
  if (!text) return text;

  // Split by italic markers (*)
  const parts = text.split(/(\*[^*]+\*)/g);

  return parts.map((part, idx) => {
    if (part.startsWith('*') && part.endsWith('*')) {
      return (
        <em key={idx}>{part.slice(1, -1)}</em>
      );
    }
    return part;
  });
};

// Why the built-in insights are showing, by fallback reason.
const FALLBACK_NOTES = {
  'no-key': 'Add an AI key under "Keys" at the top for personal AI insights. These come from your stats.',
  'invalid-key': 'Your AI provider rejected the key. Check it under "Keys" at the top. These come from your stats.',
  'rate-limited': 'Your AI provider hit its rate limit. Try again in a minute. These come from your stats.',
  empty: 'The AI answer could not be read. These come from your stats.',
  error: 'AI insights are unavailable right now. These come from your stats.',
};

// insights: { status: 'loading' } | { status: 'done', items, source: 'ai' | 'fallback', reason? }
const InsightsSection = ({ insights }) => {
  const loading = insights?.status !== 'done';
  const items = loading ? [] : insights.items;
  const isAI = !loading && insights.source === 'ai';

  return (
    <section className="insights-section" aria-busy={loading}>
      <h2 className="section-title">{isAI ? 'AI Insights' : 'Insights'}</h2>

      <div className="insights-grid" aria-live="polite">
        {loading && (
          <div className="insight-card insight-card--pending">
            <p className="insight-text">Writing your insights…</p>
          </div>
        )}

        {!loading && items.length === 0 && (
          <div className="insight-card">
            <p className="insight-text">No insights for this year. Your stats above are complete.</p>
          </div>
        )}

        {items.map((insight, idx) => {
          // Handle both string and object formats for backwards compatibility
          const text = typeof insight === 'string' ? insight : insight.text;
          const emoji = typeof insight === 'object' ? insight.emoji : '💡';

          return (
            <div key={idx} className="insight-card">
              <div className="insight-emoji" aria-hidden="true">
                {emoji}
              </div>
              <p className="insight-text">{renderMarkdown(text)}</p>
            </div>
          );
        })}
      </div>

      {!loading && !isAI && items.length > 0 && (
        <p className="insights-note">{FALLBACK_NOTES[insights.reason] || FALLBACK_NOTES.error}</p>
      )}
    </section>
  );
};

export default InsightsSection;
