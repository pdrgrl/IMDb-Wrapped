import React from 'react';
import './Chart.css';

const GenreChart = ({ genres }) => {
  const maxCount = Math.max(...genres.map(g => g.count), 1);

  return (
    <div className="chart-container">
      <h3 className="chart-title" id="genre-chart-title">Top Genres</h3>
      <div className="chart">
        {genres.length === 0 ? (
          <p className="no-data">No genre data available</p>
        ) : (
          <ul className="chart-list" aria-labelledby="genre-chart-title">
          {genres.map((genre, idx) => (
            <li key={genre.name} className="bar-item">
              <div className="bar-label">
                <span className="genre-name">{genre.name}</span>
                <span className="bar-value">
                  {genre.count}
                  <span className="visually-hidden"> {genre.count === 1 ? 'title' : 'titles'}</span>
                </span>
              </div>
              <div className="bar-background" aria-hidden="true">
                <div
                  className="bar-fill"
                  style={{
                    width: `${(genre.count / maxCount) * 100}%`,
                    animation: `fillBar 0.6s ease-out ${idx * 0.1}s both`,
                  }}
                ></div>
              </div>
            </li>
          ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default GenreChart;
