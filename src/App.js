import React from 'react';
import CSVUpload from './components/CSVUpload';
import KeysPanel from './components/KeysPanel';
import WrappedReport from './components/WrappedReport';
import { useKeys } from './hooks/useKeys';
import { useWrapped } from './hooks/useWrapped';
import { TMDB_ATTRIBUTION } from './utils/media';
import './App.css';

function App() {
  const { keys, update, forget } = useKeys();
  const { state, load, selectYear, reset } = useWrapped(keys);
  const year = state.status === 'ready' ? state.year : null;

  const uploadScreen = (
    <>
      <CSVUpload onDataLoaded={load} />
      <KeysPanel keys={keys} onChange={update} onForget={forget} />
    </>
  );

  return (
    <div className="app">
      <div className="app-container">
        <header className="app-header">
          <h1>🎬 IMDb Wrapped{year ? ` ${year}` : ''}</h1>
          <p>Discover your movie-watching journey</p>
        </header>

        <main className="app-content">
          {state.status === 'idle' && uploadScreen}

          {state.status === 'error' && (
            <>
              <div className="error-alert" role="alert">
                <strong>We couldn't build your Wrapped.</strong> {state.message}
              </div>
              {uploadScreen}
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
              <WrappedReport report={state} rpdbKey={keys.rpdb} />
            </>
          )}
        </main>

        <footer className="app-footer">
          <p>{TMDB_ATTRIBUTION}</p>
          <p>
            Posters by{' '}
            <a href="https://ratingposterdb.com/" target="_blank" rel="noreferrer">
              RPDb
            </a>
            . Ratings data from your own IMDb export.
          </p>
        </footer>
      </div>
    </div>
  );
}

export default App;
