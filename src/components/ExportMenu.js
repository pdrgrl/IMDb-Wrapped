import React, { useEffect, useState } from 'react';
import { exportAsImage, exportAsPDF, shareOnTwitter, shareOnLinkedIn } from '../utils/exportUtils';
import './ExportMenu.css';

/**
 * Export states:
 *   { status: 'idle' }
 *   { status: 'exporting', format }
 *   { status: 'done', format }        -> back to idle after 3s
 *   { status: 'failed', message }     -> stays until the next export
 * Exports wait until `ready` (insights and media loaded), so a capture never
 * shows a half-built report. `pending` names what is still loading.
 */
const EXPORTERS = {
  image: { run: exportAsImage, ext: 'png', label: 'PNG' },
  pdf: { run: exportAsPDF, ext: 'pdf', label: 'PDF' },
};

// Plain-language causes for export failures. The raw error goes to the console.
const exportErrorMessage = (error) => {
  const text = `${error?.name || ''} ${error?.message || ''}`;
  if (/tainted|SecurityError|cross-origin|CORS/i.test(text)) {
    return 'An image on the page blocked the capture. Reload the page and try again.';
  }
  if (/memory|too large|exceeds|Invalid (array|string) length/i.test(text)) {
    return 'The report is too large to capture on this device. Try a desktop browser.';
  }
  return 'Something went wrong while creating the file. Try again.';
};

const ExportMenu = ({ year, ready = true, pending = [] }) => {
  const [exp, setExp] = useState({ status: 'idle' });

  useEffect(() => {
    if (exp.status !== 'done') return undefined;
    const timer = setTimeout(() => setExp({ status: 'idle' }), 3000);
    return () => clearTimeout(timer);
  }, [exp]);

  const busy = exp.status === 'exporting';
  const exportDisabled = busy || !ready;

  const handleExport = async (format) => {
    const { run } = EXPORTERS[format];
    setExp({ status: 'exporting', format });
    try {
      await run('wrapped-report', `imdb-wrapped-${year}.${EXPORTERS[format].ext}`);
      setExp({ status: 'done', format });
    } catch (error) {
      console.error(`Export (${format}) failed:`, error);
      setExp({ status: 'failed', message: exportErrorMessage(error) });
    }
  };

  const handleShare = (platform) => {
    const text = `🎬 Check out my ${year} IMDb Wrapped! See what movies I watched and my favorite films of the year. #IMDbWrapped #MovieNight`;
    if (platform === 'twitter') {
      shareOnTwitter(text);
    } else if (platform === 'linkedin') {
      shareOnLinkedIn(text);
    }
  };

  const exportLabel = (format, idle) =>
    exp.status === 'exporting' && exp.format === format ? '⏳ Exporting...' : idle;

  return (
    <section className="export-menu" data-html2canvas-ignore="true">
      <h2 className="section-title">🎉 Share Your Wrapped</h2>

      <div className="button-grid">
        <button
          type="button"
          className="export-btn export-image"
          onClick={() => handleExport('image')}
          disabled={exportDisabled}
        >
          {exportLabel('image', '🖼️ Save as Image')}
        </button>

        <button
          type="button"
          className="export-btn export-pdf"
          onClick={() => handleExport('pdf')}
          disabled={exportDisabled}
        >
          {exportLabel('pdf', '📄 Save as PDF')}
        </button>

        <button
          type="button"
          className="export-btn share-twitter"
          onClick={() => handleShare('twitter')}
          disabled={busy}
        >
          𝕏 Share on X
        </button>

        <button
          type="button"
          className="export-btn share-linkedin"
          onClick={() => handleShare('linkedin')}
          disabled={busy}
        >
          💼 Share on LinkedIn
        </button>
      </div>

      <div role="status" aria-live="polite">
        {!ready && (
          <p className="export-hint">
            Image and PDF unlock when your {pending.length ? pending.join(' and ') : 'report'} finish loading.
          </p>
        )}
        {exp.status === 'done' && (
          <div className="status-message success">✓ Exported as {EXPORTERS[exp.format].label}!</div>
        )}
        {exp.status === 'failed' && (
          <div className="status-message error">✗ Export failed. {exp.message}</div>
        )}
      </div>
    </section>
  );
};

export default ExportMenu;
