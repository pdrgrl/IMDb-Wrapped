import React from 'react';
import StatCard from './StatCard';
import GenreChart from './GenreChart';
import RatingChart from './RatingChart';
import './StatsSection.css';

const StatsSection = ({ stats }) => {
  return (
    <section className="stats-section">
      <h2 className="section-title">Your Stats</h2>

      <div className="stats-grid">
        <StatCard
          label="Total Watched"
          value={stats.totalMovies}
          icon="🎬"
        />
        <StatCard
          label="Average Rating"
          value={`${stats.averageRating}/10`}
          icon="⭐"
        />
        {stats.hasRuntimeData && (
          <StatCard
            label="Average Runtime"
            value={`${stats.averageRuntime} min`}
            icon="⏱️"
          />
        )}
        <StatCard
          label="Highest Rated"
          value={stats.highestRated?.title}
          subtitle={`${stats.highestRated?.rating}/10`}
          icon="🏆"
        />
      </div>

      {stats.contentTypes.length > 0 && (
        <div className="content-types-section">
          <h3>Content Breakdown</h3>
          <div className="content-types-grid">
            {stats.contentTypes.map((type, idx) => {
              const typeEmoji = {
                'Movie': '🎥',
                'TV Series': '📺',
                'TV Episode': '📹',
                'Short': '⏰',
              }[type.type] || '📺';
              return (
                <div key={idx} className="content-type-card">
                  <div className="type-emoji">{typeEmoji}</div>
                  <div className="type-label">{type.type}</div>
                  <div className="type-count">{type.count}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="charts-container">
        <GenreChart genres={stats.topGenres} />
        <RatingChart distribution={stats.ratingDistribution} />
      </div>

      {stats.topDirectors.length > 0 && (
        <div className="directors-section">
          <h3>Top Directors</h3>
          <div className="directors-list">
            {stats.topDirectors.map((director, idx) => (
              <div key={idx} className="director-item">
                <span className="director-name">{director.name}</span>
                <span className="director-count">{director.count} titles</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};

export default StatsSection;
