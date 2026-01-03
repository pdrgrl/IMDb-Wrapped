import React, { useState, useEffect, useCallback } from 'react';
import CSVUpload from './components/CSVUpload';
import WrappedReport from './components/WrappedReport';
import LoadingScreen from './components/LoadingScreen';
import { calculateStats } from './utils/statsEngine';
import { generateInsights } from './utils/geminiAPI';
import { extractYearsFromData } from './utils/csvParser';
import './App.css';

function App() {
  const [data, setData] = useState(null);
  const [stats, setStats] = useState(null);
  const [insights, setInsights] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [availableYears, setAvailableYears] = useState([]);
  const [selectedYear, setSelectedYear] = useState(null);

  // Use useCallback to memoize processData
  const processData = useCallback(
    async (movieData) => {
      setLoading(true);
      setError(null);

      try {
        // Extract available years from data
        const years = extractYearsFromData(movieData);
        setAvailableYears(years);

        // Set default to first (most recent) year
        const defaultYear = years.length > 0 ? years[0] : null;
        setSelectedYear(defaultYear);

        if (!defaultYear) {
          setError('No valid dates found in your CSV.');
          setStats(null);
          setInsights([]);
          setLoading(false);
          return;
        }

        // Filter data by selected year
        const filteredData = movieData.filter(movie => movie.ratedYear === defaultYear);

        if (filteredData.length === 0) {
          setError(`No ratings found for ${defaultYear}.`);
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
    []
  );

  useEffect(() => {
    if (data) {
      processData(data);
    }
  }, [data, processData]);

  const handleYearChange = async (year) => {
    setSelectedYear(year);
    setLoading(true);
    setError(null);

    try {
      // Filter data by selected year
      const filteredData = data.filter(movie => movie.ratedYear === year);

      if (filteredData.length === 0) {
        setError(`No ratings found for ${year}.`);
        setStats(null);
        setInsights([]);
        setLoading(false);
        return;
      }

      // Calculate statistics
      const calculatedStats = calculateStats(filteredData);
      setStats(calculatedStats);

      // Generate AI insights
      try {
        const aiInsights = await generateInsights(calculatedStats);
        setInsights(aiInsights || []);
      } catch (apiError) {
        console.warn('API insights unavailable:', apiError.message);
        setInsights([]);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app">
      {loading && <LoadingScreen />}

      <div className="app-container">
        <div className="app-header">
          <h1>🎬 IMDb Wrapped {selectedYear || 'Loading...'}</h1>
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
              {stats && availableYears.length > 0 && (
                <>
                  {availableYears.length > 1 && (
                    <div className="year-selector">
                      <label htmlFor="year-select">Select Year:</label>
                      <select
                        id="year-select"
                        value={selectedYear}
                        onChange={(e) => handleYearChange(parseInt(e.target.value))}
                        disabled={loading}
                      >
                        {availableYears.map(year => (
                          <option key={year} value={year}>
                            {year}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                  <WrappedReport stats={stats} insights={insights} selectedYear={selectedYear} />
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
