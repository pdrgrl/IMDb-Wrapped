import React from 'react';
import './InsightsSection.css';

const InsightsSection = ({ insights }) => {
  return (
    <section className="insights-section">
      <h2 className="section-title">💡 AI Insights</h2>

      <div className="insights-grid">
        {insights.map((insight, idx) => (
          <div key={idx} className="insight-card">
            <div className="insight-number">{idx + 1}</div>
            <p className="insight-text">{insight}</p>
          </div>
        ))}
      </div>
    </section>
  );
};

export default InsightsSection;
