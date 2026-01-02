import React, { useState, useEffect, useCallback } from 'react';
import CSVUpload from './components/CSVUpload';
import WrappedReport from './components/WrappedReport';
import LoadingScreen from './components/LoadingScreen';
import { calculateStats } from './utils/statsEngine';
import { generateInsights } from './utils/geminiAPI';
import './App.css';

function App() {
  const [data, setData] = useState(null);
  const [stats, setStats] = useState(null);
  const [insights, setInsights] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Use useCallback to memoize processData and fix dependency warning
  const processData = useCallback(async (movieData) => {
    setLoading(true);
    setError(null);

    try {
      // Calculate statistics
      const calculatedStats = calculateStats(movieData);
      setStats(calculatedStats);

      // Generate AI insights
      try {
        const aiInsights = await generateInsights(calculatedStats);
        setInsights(aiInsights);
      } catch (apiError) {
        console.warn('API insights failed, using defaults');
        setInsights([]);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (data) {
      processData(data);
    }
  }, [data]);

  return (
    <div className="app">
      {loading && <LoadingScreen />}

      <div className="app-container">
        <div className="app-header">
          <h1>🎬 IMDb Wrapped 2025</h1>
          <p>Discover your movie-watching journey</p>
        </div>

        <div className="app-content">
          {!data ? (
            <CSVUpload onDataLoaded={setData} isLoading={loading} />
          ) : (
            <>
              {error && (
                <div className="error-alert">
                  <strong>Error:</strong> {error}
                </div>
              )}
              {stats && <WrappedReport stats={stats} insights={insights} />}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
