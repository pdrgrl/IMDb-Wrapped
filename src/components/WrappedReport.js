import React from 'react';
import StatsSection from './StatsSection';
import InsightsSection from './InsightsSection';
import ExportMenu from './ExportMenu';
import './WrappedReport.css';

const WrappedReport = ({ stats, insights, selectedYear }) => {
  return (
    <div id="wrapped-report" className="wrapped-report">
      <div className="wrapped-header">
        <h2 className="year">{selectedYear}</h2>
        <h1 className="title">Your IMDb Wrapped</h1>
        <p className="subtitle">Your movie and TV journey in numbers</p>
      </div>

      <StatsSection stats={stats} />
      <InsightsSection insights={insights} />
      <ExportMenu />
    </div>
  );
};

export default WrappedReport;
