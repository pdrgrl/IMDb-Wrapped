import React from 'react';
import StatCard from './StatCard';
import GenreChart from './GenreChart';
import RatingChart from './RatingChart';
import './StatsSection.css';

// How you compare with IMDb on the same titles (band set in statsEngine).
const COMPARISON = {
  'in-step': {
    label: 'In Step with IMDb',
    tone: 'in-step',
    detail: 'within 0.3 points',
    sentence: () => 'Your scores track the IMDb crowd closely.',
  },
  harsher: {
    label: 'Harsher than IMDb',
    tone: 'harsher',
    detail: 'points below the crowd',
    sentence: (gap) => `You score ${gap} points below the IMDb crowd on the same titles.`,
  },
  generous: {
    label: 'More Generous than IMDb',
    tone: 'generous',
    detail: 'points above the crowd',
    sentence: (gap) => `You score ${gap} points above the IMDb crowd on the same titles.`,
  },
};

// Absolute scoring habit, from your own average (not compared with IMDb).
const SCORER = {
  Generous: 'high scorer',
  Balanced: 'mid-range scorer',
  Critical: 'tough scorer',
};

const StatsSection = ({ stats }) => {
  const typeEmojis = {
    'Movie': '🎥',
    'TV Series': '📺',
    'TV Episode': '📹',
    'Short': '⏰',
  };

  const getTitleEmoji = (titleType = 'Movie') => {
    return typeEmojis[titleType] || '🎬';
  };

  // Decades come from release years (statsEngine), sorted by count.
  const filteredDecades = stats.decadeStats || [];

  return (
    <section className="stats-section">
      <h2 className="section-title">Your Stats</h2>

      {/* Core Stats */}
      <div className="stats-grid">
        <StatCard
          label="Titles Rated"
          value={stats.totalMovies}
          icon="🎬"
        />
        <StatCard
          label="Your Average Rating"
          value={`${stats.averageRating}/10`}
          icon="⭐"
        />
        {stats.hasRuntimeData && (
          <StatCard
            label="Total Hours Watched"
            value={stats.totalHoursWatched}
            subtitle={`~${(stats.totalHoursWatched / 24).toFixed(1)} full days`}
            icon="⏱️"
          />
        )}
        <StatCard
          label="Most Common Rating"
          value={`${stats.mostCommonRating}/10`}
          icon="📊"
        />
      </div>

      {/* Rating Comparison vs IMDb */}
      {stats.avgImdbRating && (
        <div className="comparison-section">
          <h3>Your Taste vs IMDb</h3>
          <div className="comparison-cards">
            <div className="comparison-card your-rating">
              <div className="comparison-label">Your Average</div>
              <div className="comparison-value">{stats.averageRating}/10</div>
            </div>
            <div className="comparison-card imdb-rating">
              <div className="comparison-label">IMDb Average</div>
              <div className="comparison-value">{stats.avgImdbRating}/10</div>
              <div className="comparison-subtitle">for the same titles</div>
            </div>
            <div className={`comparison-card difference ${COMPARISON[stats.imdbComparison].tone}`}>
              <div className="comparison-label">{COMPARISON[stats.imdbComparison].label}</div>
              <div className="comparison-value">{stats.ratingDifference > 0 ? '+' : ''}{stats.ratingDifference}</div>
              <div className="comparison-subtitle">{COMPARISON[stats.imdbComparison].detail}</div>
            </div>
          </div>
        </div>
      )}

      {/* Highest and Lowest Rated */}
      <div className="extremes-section">
        <div className="extreme-card highest">
          <div className="extreme-label">🏆 Highest Rated</div>
          <div className="extreme-title">
            <span className="type-emoji">{getTitleEmoji(stats.highestRated?.titleType)}</span>
            {stats.highestRated?.title}
          </div>
          <div className="extreme-rating">{stats.highestRated?.rating}/10</div>
        </div>
        {stats.lowestRated && (
          <div className="extreme-card lowest">
            <div className="extreme-label">📉 Lowest Rated</div>
            <div className="extreme-title">
              <span className="type-emoji">{getTitleEmoji(stats.lowestRated?.titleType)}</span>
              {stats.lowestRated?.title}
            </div>
            <div className="extreme-rating">{stats.lowestRated?.rating}/10</div>
          </div>
        )}
      </div>

      {/* Content Breakdown */}
      {stats.contentTypes.length > 0 && (
        <div className="content-types-section">
          <h3>Content Breakdown</h3>
          <div className="content-types-grid">
            {stats.contentTypes.map((type, idx) => (
              <div key={idx} className="content-type-card">
                <div className="type-emoji">{typeEmojis[type.type] || '📺'}</div>
                <div className="type-label">{type.type}</div>
                <div className="type-count">{type.count}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Charts */}
      <div className="charts-container">
        <GenreChart genres={stats.topGenres} />
        <RatingChart distribution={stats.ratingDistribution} />
      </div>

      {/* Favorite Eras (Decades) - exclude current decade */}
      {filteredDecades && filteredDecades.length > 0 && (
        <div className="decades-section">
          <h3>📅 Favorite Decades</h3>
          <div className="decades-grid">
            {filteredDecades.slice(0, 5).map((decade, idx) => (
              <div key={idx} className="decade-card">
                <div className="decade-label">{decade.decade}s</div>
                <div className="decade-count">{decade.count} {decade.count === 1 ? 'title' : 'titles'}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Top Rated Content - With type indicators */}
      {stats.topRatedMovies && stats.topRatedMovies.length > 0 && (
        <div className="top-movies-section">
          <h3>🌟 Highest Rated Content (8+)</h3>
          <div className="top-movies-list">
            {stats.topRatedMovies.slice(0, 5).map((movie, idx) => (
              <div key={idx} className="movie-item top-rated">
                <div className="movie-rank">#{idx + 1}</div>
                <div className="movie-details">
                  <div className="movie-title">
                    <span className="type-emoji">{getTitleEmoji(movie.titleType)}</span>
                    {movie.title}
                  </div>
                  <div className="movie-ratings">
                    <span className="your-rating">You: {movie.rating}/10</span>
                    <span className="imdb-rating">IMDb: {movie.imdbRating}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Most Voted (Popular) Content - With type indicators */}
      {stats.mostVoted && stats.mostVoted.length > 0 && (
        <div className="popular-movies-section">
          <h3>🔥 Most Popular Content You Watched</h3>
          <div className="popular-movies-list">
            {stats.mostVoted.slice(0, 5).map((movie, idx) => (
              <div key={idx} className="movie-item popular">
                <div className="movie-votes">{(movie.votes / 1000000).toFixed(1)}M votes</div>
                <div className="movie-details">
                  <div className="movie-title">
                    <span className="type-emoji">{getTitleEmoji(movie.titleType)}</span>
                    {movie.title}
                  </div>
                  <div className="movie-rating">You rated: {movie.yourRating}/10</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Top Directors */}
      {stats.topDirectors.length > 0 && (
        <div className="directors-section">
          <h3>🎬 Top Directors</h3>
          <div className="directors-list">
            {stats.topDirectors.map((director, idx) => (
              <div key={idx} className="director-item">
                <div className="director-rank">#{idx + 1}</div>
                <span className="director-name">{director.name}</span>
                <span className="director-count">{director.count} {director.count === 1 ? 'title' : 'titles'}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Rating Distribution Summary */}
      <div className="rating-summary">
        <h3>📊 Your Rating Tendency</h3>
        <p className="rating-intro">
          With an average of <strong>{stats.averageRating}/10</strong>, you are a{' '}
          <strong>{SCORER[stats.ratingTendency] || 'mid-range scorer'}</strong>.{' '}
          {COMPARISON[stats.imdbComparison].sentence(Math.abs(stats.ratingDifference))}
        </p>
      </div>
    </section>
  );
};

export default StatsSection;
