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
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear() - 1); // Default to 2025

  // Use useCallback to memoize processData
  const processData = useCallback(
    async (movieData) => {
      setLoading(true);
      setError(null);

      try {
        // Filter data by selected year
        const filteredData = movieData.filter(movie => movie.year === selectedYear);

        if (filteredData.length === 0) {
          setError(`No movies found for ${selectedYear}. Try a different year.`);
          setStats(null);
          setInsights([]);
          setLoading(false);
          return;
        }

        // Calculate statistics
        const calculatedStats = calculateStats(filteredData);
        setStats(calculatedStats);

        // Generate AI insights (with graceful fallback on API errors)
        try {
          const aiInsights = await generateInsights(calculatedStats);
          setInsights(aiInsights || []);
        } catch (apiError) {
          console.warn('API insights unavailable:', apiError.message);
          setInsights([]); // Empty array will use fallback display
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    },
    [selectedYear]
  );

  useEffect(() => {
    if (data) {
      processData(data);
    }
  }, [data, processData]);

  const handleYearChange = (year) => {
    setSelectedYear(year);
  };

  return (
    <div className="app">
      {loading && <LoadingScreen />}

      <div className="app-container">
        <div className="app-header">
          <h1>🎬 IMDb Wrapped {selectedYear}</h1>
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
              {stats && (
                <>
                  <div className="year-selector">
                    <label htmlFor="year-select">Select Year:</label>
                    <select
                      id="year-select"
                      value={selectedYear}
                      onChange={(e) => handleYearChange(parseInt(e.target.value))}
                      disabled={loading}
                    >
                      {[2023, 2024, 2025, 2026, 2027].map(year => (
                        <option key={year} value={year}>
                          {year}
                        </option>
                      ))}
                    </select>
                  </div>
                  <WrappedReport stats={stats} insights={insights} />
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
