import React, { useMemo } from 'react';
import StatsSection from './StatsSection';
import InsightsSection from './InsightsSection';
import PosterWall from './PosterWall';
import ExportMenu from './ExportMenu';
import { generateCharacterRole } from '../utils/characterRoles';
import { isReportComplete } from '../state/wrappedMachine';
import './WrappedReport.css';

// report: the `ready` state from src/state/wrappedMachine.js
const WrappedReport = ({ report, rpdbKey }) => {
  const { stats, insights, media, year } = report;

  const characterRole = useMemo(() => {
    return stats ? generateCharacterRole(stats) : null;
  }, [stats]);

  // Backdrop of the highest-rated title that TMDb has one for.
  const backdrop = useMemo(() => {
    if (media.status !== 'done') return null;
    const hit = (stats.topRatedMovies || []).find((m) => media.byId[m.id]?.backdrop);
    return hit ? media.byId[hit.id].backdrop : null;
  }, [media, stats]);

  return (
    <div id="wrapped-report" className="wrapped-report">
      <div
        className={`wrapped-header${backdrop ? ' has-backdrop' : ''}`}
        style={backdrop ? { '--backdrop': `url("${backdrop}")` } : undefined}
      >
        <h2 className="year">{year}</h2>
        <h1 className="title">Your IMDb Wrapped</h1>
        <p className="subtitle">Your movie and TV journey in numbers</p>

        {/* Character Role Display */}
        {characterRole && (
          <div className="character-role-container">
            <div className="character-role">
              <span className="role-emoji">{characterRole.emoji}</span>
              <div className="role-content">
                <h3 className="role-name">You're {characterRole.character}</h3>
                <p className="role-description">{characterRole.description}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      <PosterWall movies={stats.topRatedMovies} rpdbKey={rpdbKey} media={media} />
      <StatsSection stats={stats} />
      <InsightsSection insights={insights} />
      <ExportMenu year={year} ready={isReportComplete(report)} />
    </div>
  );
};

export default WrappedReport;
