import React, { useState } from 'react';
import { exportAsImage, exportAsPDF, shareOnTwitter, shareOnLinkedIn } from '../utils/exportUtils';
import './ExportMenu.css';

const ExportMenu = () => {
  const [loading, setLoading] = useState(null);
  const [message, setMessage] = useState(null);

  const handleExport = async (type) => {
    setLoading(type);
    try {
      if (type === 'image') {
        await exportAsImage('wrapped-report', 'imdb-wrapped-2025.png');
      } else if (type === 'pdf') {
        await exportAsPDF('wrapped-report', 'imdb-wrapped-2025.pdf');
      }
      setMessage(`✓ Exported as ${type.toUpperCase()}!`);
      setTimeout(() => setMessage(null), 3000);
    } catch (error) {
      setMessage(`✗ Export failed: ${error.message}`);
    } finally {
      setLoading(null);
    }
  };

  const handleShare = (platform) => {
    const text = '🎬 Check out my 2025 IMDb Wrapped! See what movies I watched and my favorite films of the year. #IMDbWrapped #MovieNight';
    if (platform === 'twitter') {
      shareOnTwitter(text);
    } else if (platform === 'linkedin') {
      shareOnLinkedIn(text);
    }
  };

  return (
    <section className="export-menu">
      <h2 className="section-title">🎉 Share Your Wrapped</h2>

      <div className="button-grid">
        <button
          className="export-btn export-image"
          onClick={() => handleExport('image')}
          disabled={loading === 'image'}
        >
          {loading === 'image' ? '⏳ Exporting...' : '🖼️ Save as Image'}
        </button>

        <button
          className="export-btn export-pdf"
          onClick={() => handleExport('pdf')}
          disabled={loading === 'pdf'}
        >
          {loading === 'pdf' ? '⏳ Exporting...' : '📄 Save as PDF'}
        </button>

        <button
          className="export-btn share-twitter"
          onClick={() => handleShare('twitter')}
          disabled={loading !== null}
        >
          𝕏 Share on X
        </button>

        <button
          className="export-btn share-linkedin"
          onClick={() => handleShare('linkedin')}
          disabled={loading !== null}
        >
          💼 Share on LinkedIn
        </button>
      </div>

      {message && (
        <div className={`status-message ${message.startsWith('✓') ? 'success' : 'error'}`}>
          {message}
        </div>
      )}
    </section>
  );
};

export default ExportMenu;
