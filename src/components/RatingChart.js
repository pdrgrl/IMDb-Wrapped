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
      <h3 className="chart-title" id="rating-chart-title">Your scores, 1 to 10</h3>
      {/* Screen readers get one sentence per score; the bars are visual only. */}
      <ul className="chart rating-chart chart-list" aria-labelledby="rating-chart-title">
        {ratings.map((item, idx) => (
          <li key={item.rating} className="bar-item">
            <span className="visually-hidden">
              Rated {item.rating}: {item.count} {item.count === 1 ? 'title' : 'titles'}
            </span>
            <div className="rating-label" aria-hidden="true">{item.rating}</div>
            <div className="bar-background vertical" aria-hidden="true">
              <div
                className="bar-fill"
                style={{
                  height: `${(item.count / maxCount) * 100}%`,
                  animation: `fillBar 0.6s ease-out ${idx * 0.05}s both`,
                }}
              ></div>
            </div>
            <div className="count-label" aria-hidden="true">{item.count}</div>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default RatingChart;
