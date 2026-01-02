import React, { useState } from 'react';
import { parseCSV, validateCSV } from '../utils/csvParser';
import './CSVUpload.css';

const CSVUpload = ({ onDataLoaded, isLoading }) => {
  const [error, setError] = useState(null);
  const [fileName, setFileName] = useState(null);

  const handleFileSelect = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setError(null);
    setFileName(file.name);

    try {
      const text = await file.text();
      const data = parseCSV(text);
      validateCSV(data);
      onDataLoaded(data);
    } catch (err) {
      setError(err.message);
      setFileName(null);
    }
  };

  return (
    <div className="csv-upload">
      <div className="upload-container">
        <label className="upload-label">
          <div className="upload-icon">📁</div>
          <div className="upload-text">
            <p className="upload-title">
              {fileName ? `✓ ${fileName}` : 'Upload your IMDb CSV'}
            </p>
            <p className="upload-subtitle">
              Export from https://www.imdb.com/list/ratings/
            </p>
          </div>
          <input
            type="file"
            accept=".csv"
            onChange={handleFileSelect}
            disabled={isLoading}
            className="file-input"
          />
        </label>
      </div>

      {error && (
        <div className="error-message">
          <strong>❌ Error:</strong> {error}
        </div>
      )}

      {isLoading && (
        <div className="loading-message">
          Processing your data...
        </div>
      )}
    </div>
  );
};

export default CSVUpload;
