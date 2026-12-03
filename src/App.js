import React from 'react';
import CSVUpload from './components/CSVUpload';
import WrappedReport from './components/WrappedReport';
import { useWrapped } from './hooks/useWrapped';
import './App.css';

function App() {
  const { state, load, selectYear, reset } = useWrapped();
  const year = state.status === 'ready' ? state.year : null;

  return (
    <div className="app">
      <div className="app-container">
        <header className="app-header">
          <h1>🎬 IMDb Wrapped{year ? ` ${year}` : ''}</h1>
          <p>Discover your movie-watching journey</p>
        </header>

        <main className="app-content">
          {state.status === 'idle' && <CSVUpload onDataLoaded={load} />}

          {state.status === 'error' && (
            <>
              <div className="error-alert" role="alert">
                <strong>We couldn't build your Wrapped.</strong> {state.message}
              </div>
              <CSVUpload onDataLoaded={load} />
            </>
          )}

          {state.status === 'ready' && (
            <>
              <div className="report-toolbar">
                {state.years.length > 1 && (
                  <div className="year-selector">
                    <label htmlFor="year-select">Year</label>
                    <select
                      id="year-select"
                      value={state.year}
                      onChange={(e) => selectYear(parseInt(e.target.value, 10))}
                    >
                      {state.years.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <button type="button" className="reset-btn" onClick={reset}>
                  Upload a different CSV
                </button>
              </div>
              <WrappedReport stats={state.stats} insights={state.insights} selectedYear={state.year} />
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
