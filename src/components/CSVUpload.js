import React, { useState } from 'react';
import { parseCSV, validateCSV } from '../utils/csvParser';
import './CSVUpload.css';

// Upload states: idle | reading | error. Success hands the data to the parent.
const CSVUpload = ({ onDataLoaded }) => {
  const [upload, setUpload] = useState({ status: 'idle' });

  const handleFileSelect = async (event) => {
    const input = event.target;
    const file = input.files?.[0];
    // Clear the value so choosing the same file again fires onChange.
    input.value = '';
    if (!file) return;

    setUpload({ status: 'reading', fileName: file.name });
    try {
      const text = await file.text();
      const data = parseCSV(text);
      validateCSV(data);
      onDataLoaded(data);
    } catch (err) {
      setUpload({ status: 'error', message: err.message });
    }
  };

  const reading = upload.status === 'reading';

  return (
    <div className="csv-upload">
      <div className="upload-container">
        <label className="upload-label" aria-busy={reading}>
          <div className="upload-icon">📁</div>
          <div className="upload-text">
            <p className="upload-title">
              {reading ? `Reading ${upload.fileName}…` : 'Upload your IMDb CSV'}
            </p>
            <p className="upload-subtitle">
              Export from https://www.imdb.com/list/ratings/
            </p>
          </div>
          <input
            type="file"
            accept=".csv"
            onChange={handleFileSelect}
            disabled={reading}
            className="file-input"
          />
        </label>
      </div>

      {upload.status === 'error' && (
        <div className="error-message" role="alert">
          <strong>❌ Error:</strong> {upload.message}
        </div>
      )}
    </div>
  );
};

export default CSVUpload;
