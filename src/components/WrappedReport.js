import React, { useMemo } from 'react';
import StatsSection from './StatsSection';
import InsightsSection from './InsightsSection';
import ExportMenu from './ExportMenu';
import { generateCharacterRole } from '../utils/characterRoles';
import './WrappedReport.css';

const WrappedReport = ({ stats, insights, selectedYear }) => {
  const characterRole = useMemo(() => {
    return stats ? generateCharacterRole(stats) : null;
  }, [stats]);

  return (
    <div id="wrapped-report" className="wrapped-report">
      <div className="wrapped-header">
        <h2 className="year">{selectedYear}</h2>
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

      <StatsSection stats={stats} />
      <InsightsSection insights={insights} />
      <ExportMenu year={selectedYear} ready={insights?.status === 'done'} />
    </div>
  );
};

export default WrappedReport;
