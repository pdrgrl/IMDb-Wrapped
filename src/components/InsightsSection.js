import React from 'react';
import './InsightsSection.css';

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
                <p className="insight-text">{text}</p>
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
