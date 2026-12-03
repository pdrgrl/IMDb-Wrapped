import React from 'react';
import './InsightsSection.css';

// Why the built-in insights are showing instead of AI ones.
const FALLBACK_NOTES = {
  'no-key': 'Add an AI key under "Keys" at the top for personal AI insights. These come from your stats.',
  'invalid-key': 'Your AI provider rejected the key. Check it under "Keys" at the top. These come from your stats.',
  'rate-limited': 'Your AI provider hit its rate limit. Try again in a minute. These come from your stats.',
  empty: 'The AI answer could not be read. These come from your stats.',
  error: 'AI insights are unavailable right now. These come from your stats.',
};

// insights: { status: 'loading' } | { status: 'done', items: [{ headline, detail }], source, reason? }
const InsightsSection = ({ insights }) => {
  const loading = insights?.status !== 'done';
  const items = loading ? [] : insights.items;
  const isAI = !loading && insights.source === 'ai';

  return (
    <section className="insights-section report-block" aria-busy={loading} aria-labelledby="insights-title">
      <h2 id="insights-title" className="section-title">
        {isAI ? 'Patterns the AI found' : 'Patterns'}
      </h2>

      <div aria-live="polite">
        {loading && <p className="insights-pending">Looking for patterns…</p>}

        {!loading && items.length === 0 && <p className="insights-pending">No patterns for this year.</p>}

        {items.length > 0 && (
          <ol className="insights-list">
            {items.map((item, idx) => (
              <li key={idx} className="insight">
                <h3 className="insight-headline">{item.headline}</h3>
                <p className="insight-detail">{item.detail}</p>
              </li>
            ))}
          </ol>
        )}
      </div>

      {!loading && !isAI && items.length > 0 && (
        <p className="insights-note">{FALLBACK_NOTES[insights.reason] || FALLBACK_NOTES.error}</p>
      )}
    </section>
  );
};

export default InsightsSection;
