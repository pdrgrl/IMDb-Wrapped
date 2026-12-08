import React, { useMemo, useState } from 'react';
import CSVUpload from './components/CSVUpload';
import KeysPanel from './components/KeysPanel';
import WrappedReport from './components/WrappedReport';
import StoryView from './components/story/StoryView';
import ShareBar from './components/share/ShareBar';
import { generateCharacterRole } from './utils/characterRoles';
import { useKeys } from './hooks/useKeys';
import { useWrapped } from './hooks/useWrapped';
import { TMDB_ATTRIBUTION } from './utils/media';
import './App.css';

function App() {
  const { keys, update, forget } = useKeys();
  const { state, load, selectYear, rerun, reset } = useWrapped(keys);
  const ready = state.status === 'ready';
  // Story opens first; the Full report is one tap away. A UI preference, not report state.
  const [view, setView] = useState('story');
  // Toolbar states: keys drawer open or closed; "New CSV" asks once before discarding.
  const [keysOpen, setKeysOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const titles = useMemo(
    () => (ready ? state.data.filter((m) => m.ratedYear === state.year) : []),
    [ready, state.data, state.year]
  );
  const role = useMemo(() => (ready ? generateCharacterRole(state.stats) : null), [ready, state.stats]);

  const uploadScreen = (
    <>
      <CSVUpload onDataLoaded={load} />
      <KeysPanel keys={keys} onChange={update} onForget={forget} />
    </>
  );

  return (
    <div className={`app${ready ? ' has-share-bar' : ''}`}>
      <div className="app-container">
        <header className="app-header">
          <h1>IMDb Wrapped</h1>
          {!ready && <p>Your year of IMDb ratings, as a story you can share.</p>}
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
                <div className="view-toggle" role="group" aria-label="Report view">
                  {[
                    ['story', 'Story'],
                    ['full', 'Full report'],
                  ].map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={view === id}
                      className={view === id ? 'is-on' : ''}
                      onClick={() => setView(id)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="toolbar-actions">
                  {confirmReset ? (
                    <div className="reset-confirm" role="group" aria-label="Discard this report?">
                      <span>Discard this report?</span>
                      <button
                        type="button"
                        className="reset-btn is-danger"
                        onClick={() => {
                          setConfirmReset(false);
                          setKeysOpen(false);
                          reset();
                        }}
                      >
                        Discard
                      </button>
                      <button type="button" className="reset-btn" onClick={() => setConfirmReset(false)} autoFocus>
                        Keep
                      </button>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="reset-btn"
                        aria-expanded={keysOpen}
                        aria-controls="report-keys"
                        onClick={() => setKeysOpen((o) => !o)}
                      >
                        Keys
                      </button>
                      <button type="button" className="reset-btn" onClick={() => setConfirmReset(true)}>
                        New CSV
                      </button>
                    </>
                  )}
                </div>
              </div>

              {keysOpen && (
                <div id="report-keys" className="report-keys">
                  <KeysPanel
                    keys={keys}
                    onChange={update}
                    onForget={forget}
                    defaultOpen
                    onApply={() => {
                      setKeysOpen(false);
                      rerun();
                    }}
                  />
                </div>
              )}

              {view === 'story' ? (
                <StoryView
                  key={state.year}
                  titles={titles}
                  stats={state.stats}
                  role={role}
                  year={state.year}
                  insights={state.insights}
                  media={state.media}
                  rpdbKey={keys.rpdb}
                  tmdbOn={Boolean(keys.tmdb?.trim())}
                />
              ) : (
                <WrappedReport report={state} rpdbKey={keys.rpdb} />
              )}

              <ShareBar
                year={state.year}
                years={state.years}
                onSelectYear={selectYear}
                stats={state.stats}
                role={role}
                rpdbKey={keys.rpdb}
                media={state.media}
              />
            </>
          )}
        </main>

        <footer className="app-footer">
          <p>Not affiliated with or endorsed by IMDb.</p>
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
