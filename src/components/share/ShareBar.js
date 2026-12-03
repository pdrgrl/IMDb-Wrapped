import React, { useEffect, useMemo, useRef, useState } from 'react';
import ShareCard from './ShareCard';
import { CARD_SIZES, canPostFiles, postBlob, renderCard, saveBlob } from '../../utils/shareCard';
import './ShareBar.css';

/**
 * Sticky bar in both views: year, card size, Save card, and Post on phones.
 * Card states: idle | working | saved | failed (saved returns to idle).
 */
const ShareBar = ({ year, years, onSelectYear, stats, role, rpdbKey, media }) => {
  const [format, setFormat] = useState('story');
  const [card, setCard] = useState({ status: 'idle' });
  const [canPost] = useState(canPostFiles);
  const stageRef = useRef(null);

  const ready = media.status === 'done';
  const byId = ready ? media.byId : {};
  const busy = card.status === 'working';

  const posters = useMemo(() => (stats.topRatedMovies || []).slice(0, 5), [stats]);
  const numbers = useMemo(
    () => [
      { label: 'titles rated', value: stats.totalMovies },
      { label: 'average score', value: stats.averageRating },
      stats.hasRuntimeData
        ? { label: 'hours watched', value: Math.round(stats.totalHoursWatched) }
        : { label: 'perfect 10s', value: (stats.perfectTens || []).length },
    ],
    [stats]
  );

  useEffect(() => {
    if (card.status !== 'saved') return undefined;
    const timer = setTimeout(() => setCard({ status: 'idle' }), 3000);
    return () => clearTimeout(timer);
  }, [card]);

  // A new year or size means a new card: clear any old result.
  useEffect(() => setCard({ status: 'idle' }), [year, format]);

  const filename = `imdb-wrapped-${year}-${format}.png`;

  const makeCard = async () => {
    const node = stageRef.current?.querySelector(`[data-share-card="${format}"]`);
    if (!node) throw new Error('Card not ready');
    return renderCard(node, format);
  };

  const handleSave = async () => {
    setCard({ status: 'working', action: 'save' });
    try {
      saveBlob(await makeCard(), filename);
      setCard({ status: 'saved', message: `Saved ${filename}` });
    } catch (error) {
      console.error('Card save failed:', error);
      setCard({ status: 'failed', message: 'The card could not be created. Try again.' });
    }
  };

  const handlePost = async () => {
    setCard({ status: 'working', action: 'post' });
    try {
      const blob = await makeCard();
      await postBlob(blob, filename, `My ${year} on IMDb. Make yours: ${window.location.origin}`);
      setCard({ status: 'idle' });
    } catch (error) {
      if (error?.name === 'AbortError') {
        setCard({ status: 'idle' }); // The user closed the share sheet.
        return;
      }
      console.error('Card post failed:', error);
      setCard({ status: 'failed', message: 'Sharing failed. Save the card and post it yourself.' });
    }
  };

  return (
    <>
      <div className="share-bar" role="region" aria-label="Share your Wrapped">
        <div className="share-bar-inner">
          {years.length > 1 && (
            <label className="share-bar-year">
              <span className="visually-hidden">Year</span>
              <select value={year} onChange={(e) => onSelectYear(parseInt(e.target.value, 10))} disabled={busy}>
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className="share-bar-format" role="radiogroup" aria-label="Card size">
            {Object.entries(CARD_SIZES).map(([id, size]) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={format === id}
                className={format === id ? 'is-on' : ''}
                onClick={() => setFormat(id)}
                disabled={busy}
              >
                {size.label} <span className="share-bar-ratio">{size.ratio}</span>
              </button>
            ))}
          </div>

          <div className="share-bar-actions">
            <button type="button" className="share-bar-primary" onClick={handleSave} disabled={!ready || busy}>
              {busy && card.action === 'save' ? 'Making card…' : 'Save card'}
            </button>
            {canPost && (
              <button type="button" className="share-bar-secondary" onClick={handlePost} disabled={!ready || busy}>
                {busy && card.action === 'post' ? 'Making card…' : 'Post'}
              </button>
            )}
          </div>
        </div>

        <p className="share-bar-status" role="status" aria-live="polite">
          {!ready && 'Preparing your card…'}
          {ready && card.status === 'saved' && card.message}
          {ready && card.status === 'failed' && card.message}
        </p>
      </div>

      <div ref={stageRef}>
        <ShareCard
          format={format}
          year={year}
          role={role}
          posters={posters}
          numbers={numbers}
          rpdbKey={rpdbKey}
          byId={byId}
          host={window.location.host}
        />
      </div>
    </>
  );
};

export default ShareBar;
