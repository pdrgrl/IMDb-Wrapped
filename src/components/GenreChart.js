import React from 'react';
import './Chart.css';

const GenreChart = ({ genres }) => {
  const maxCount = Math.max(...genres.map(g => g.count), 1);

  return (
    <div className="chart-container">
      <h3 className="chart-title">📚 Top Genres</h3>
      <div className="chart">
        {genres.length === 0 ? (
          <p className="no-data">No genre data available</p>
        ) : (
          genres.map((genre, idx) => (
            <div key={idx} className="bar-item">
              <div className="bar-label">
                <span className="genre-name">{genre.name}</span>
                <span className="bar-value">{genre.count}</span>
              </div>
              <div className="bar-background">
                <div
                  className="bar-fill"
                  style={{
                    width: `${(genre.count / maxCount) * 100}%`,
                    animation: `fillBar 0.6s ease-out ${idx * 0.1}s both`,
                  }}
                ></div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default GenreChart;
