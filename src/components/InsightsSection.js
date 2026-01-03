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

const InsightsSection = ({ insights }) => {
  return (
    <section className="insights-section">
      <h2 className="section-title">💡 AI Insights</h2>

      <div className="insights-grid">
        {insights && insights.length > 0 ? (
          insights.map((insight, idx) => {
            // Handle both string and object formats for backwards compatibility
            const text = typeof insight === 'string' ? insight : insight.text;
            const emoji = typeof insight === 'object' ? insight.emoji : '💡';

            return (
              <div key={idx} className="insight-card">
                <div className="insight-emoji">{emoji}</div>
                <p className="insight-text">{renderMarkdown(text)}</p>
              </div>
            );
          })
        ) : (
          <div className="insight-card">
            <p className="insight-text">Loading insights...</p>
          </div>
        )}
      </div>
    </section>
  );
};

export default InsightsSection;
