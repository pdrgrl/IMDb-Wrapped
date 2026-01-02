import React from 'react';
import './Chart.css';

const RatingChart = ({ distribution }) => {
  const maxCount = Math.max(...Object.values(distribution), 1);
  const ratings = Object.entries(distribution).map(([rating, count]) => ({
    rating: parseInt(rating),
    count,
  }));

  return (
    <div className="chart-container">
      <h3 className="chart-title">📊 Rating Distribution</h3>
      <div className="chart rating-chart">
        {ratings.map((item, idx) => (
          <div key={idx} className="bar-item">
            <div className="rating-label">{item.rating}</div>
            <div className="bar-background vertical">
              <div
                className="bar-fill"
                style={{
                  height: `${(item.count / maxCount) * 100}%`,
                  animation: `fillBar 0.6s ease-out ${idx * 0.05}s both`,
                }}
              ></div>
            </div>
            <div className="count-label">{item.count}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default RatingChart;
