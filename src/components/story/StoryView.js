import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import PosterImage from '../PosterImage';
import { buildBeats, buildWall, beatSpotIds } from '../../utils/storyBeats';
import './StoryView.css';

/**
 * Story mode: the year as one wall of posters. Each beat lights part of the
 * wall and the wall moves so those posters sit above the caption card.
 * Beats come from utils/storyBeats.js. No timers: the user sets the pace
 * (tap, swipe, arrow keys, space, or the Back/Next buttons).
 * Direction contract: .impeccable/surfaces (Story view).
 */
const FILL_ROWS = 9; // enough rows to cover the stage at any zoom

const StoryView = ({ titles, stats, role, year, insights, media, rpdbKey, tmdbOn }) => {
  const beats = useMemo(
    () => buildBeats({ titles, stats, role, year, insights }),
    [titles, stats, role, year, insights]
  );
  const wall = useMemo(() => buildWall(titles, beatSpotIds(beats)), [titles, beats]);
  const [index, setIndex] = useState(0);
  const [cols, setCols] = useState(5);
  const stageRef = useRef(null);
  const wallRef = useRef(null);
  const pointer = useRef(null);

  const beat = beats[Math.min(index, beats.length - 1)];
  const last = beats.length - 1;
  const byId = media.status === 'done' ? media.byId : {};

  // Keep the current beat valid if beats change (e.g. an AI insight arrives).
  useEffect(() => {
    if (index > last) setIndex(last);
  }, [index, last]);

  const go = useCallback((step) => setIndex((i) => Math.max(0, Math.min(last, i + step))), [last]);

  // Columns follow the stage width.
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;
    const update = () => setCols(stage.clientWidth >= 1000 ? 10 : stage.clientWidth >= 640 ? 8 : 5);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(stage);
    return () => ro.disconnect();
  }, []);

  // The real titles sit in a centred block; fillers (repeats, always dim and
  // never focusable) surround it, so a focused title is never at the wall's
  // edge and short years still cover the stage.
  const tiles = useMemo(() => {
    const n = wall.length;
    if (n === 0) return [];
    const blockCols = Math.max(1, Math.min(cols - 2, Math.ceil(Math.sqrt(n * 1.5))));
    const blockRows = Math.ceil(n / blockCols);
    const rows = Math.max(FILL_ROWS, blockRows + 4);
    const c0 = Math.floor((cols - blockCols) / 2);
    const r0 = Math.floor((rows - blockRows) / 2);
    let filler = 0;
    return Array.from({ length: rows * cols }, (_, key) => {
      const r = Math.floor(key / cols) - r0;
      const c = (key % cols) - c0;
      const slot = r * blockCols + c;
      if (r >= 0 && c >= 0 && c < blockCols && slot < n) return { ...wall[slot], filler: false, key };
      filler += 1;
      return { ...wall[filler % n], filler: true, key };
    });
  }, [wall, cols]);

  // The spotlight move: centre the focus poster (or the whole wall) above the caption.
  useLayoutEffect(() => {
    const stage = stageRef.current;
    const wallEl = wallRef.current;
    if (!stage || !wallEl) return;
    const W = stage.clientWidth;
    const H = stage.clientHeight;
    const wide = W >= 1000;
    // Wide screens keep the caption on the left, so the focus sits right of centre.
    const target = { x: wide ? W * 0.62 : W / 2, y: H * (wide ? 0.48 : 0.34) };
    let cx = wallEl.offsetWidth / 2;
    let cy = wallEl.offsetHeight / 2;
    let scale = beat.id === 'share' ? 0.92 : 1;
    const focusEl = beat.focus && wallEl.querySelector(`[data-tile="${CSS.escape(beat.focus)}"]`);
    if (focusEl) {
      cx = focusEl.offsetLeft + focusEl.offsetWidth / 2;
      cy = focusEl.offsetTop + focusEl.offsetHeight / 2;
      // Zoom until the poster fills half the stage height (phone) or 78% (desktop), capped.
      scale = Math.min(wide ? 2.2 : 1.9, (H * (wide ? 0.78 : 0.5)) / focusEl.offsetHeight);
    }
    wallEl.style.transform = `translate(${target.x - cx * scale}px, ${target.y - cy * scale}px) scale(${scale})`;
  }, [beat, tiles, cols]);

  // Keyboard: arrows, space and page keys, unless a form control has focus.
  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName;
      if (['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'].includes(tag) && e.key === ' ') return;
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(tag)) return;
      if (['ArrowRight', 'PageDown', ' '].includes(e.key)) {
        e.preventDefault();
        go(1);
      } else if (['ArrowLeft', 'PageUp'].includes(e.key)) {
        e.preventDefault();
        go(-1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  // Tap zones and swipe on the stage (buttons handle themselves).
  const onPointerDown = (e) => {
    pointer.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e) => {
    const start = pointer.current;
    pointer.current = null;
    if (!start || e.target.closest('button, a, select')) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      go(dx < 0 ? 1 : -1);
      return;
    }
    if (Math.abs(dx) < 10 && Math.abs(dy) < 10) {
      const rect = stageRef.current.getBoundingClientRect();
      go(e.clientX - rect.left < rect.width * 0.3 ? -1 : 1);
    }
  };

  const spot = new Set(beat.spot);
  const litAll = beat.id === 'open' || beat.id === 'share';
  const [before, emphasis, after] = beat.headline;

  return (
    <section className="story" aria-roledescription="carousel" aria-label={`Your ${year} story`}>
      <div
        ref={stageRef}
        className="story-stage"
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
      >
        <div className="story-tilt" aria-hidden="true">
          <div ref={wallRef} className="story-wall" style={{ '--cols': cols }}>
            {tiles.map((t) => {
              const lit = !t.filler && (litAll || spot.has(t.id));
              return (
                <div
                  key={t.key}
                  className={`story-tile${lit ? ' is-lit' : ''}${!t.filler && beat.focus === t.id ? ' is-focus' : ''}`}
                  data-tile={t.filler ? undefined : t.id}
                >
                  <PosterImage
                    key={`${t.id}-${byId[t.id]?.poster ? 't' : 'n'}`}
                    id={t.id}
                    title={t.title}
                    rpdbKey={rpdbKey}
                    tmdbPoster={byId[t.id]?.poster}
                    prefer="tmdb"
                    pending={tmdbOn && media.status !== 'done'}
                    alt=""
                  />
                </div>
              );
            })}
          </div>
        </div>

        <div className="story-top">
          <span>
            Your {year} · {index + 1} of {beats.length}
          </span>
        </div>

        <div
          className="story-caption"
          role="group"
          aria-roledescription="slide"
          aria-label={`${index + 1} of ${beats.length}`}
        >
          <div key={beat.id} className="story-caption-body" aria-live="polite">
            <p className="story-label">{beat.label}</p>
            {(before || emphasis || after) && (
              <h2 className="story-headline">
                {before}
                {emphasis && <em>{emphasis}</em>}
                {after}
              </h2>
            )}
            <p className="story-text">{beat.body}</p>
          </div>

          <div className="story-nav">
            <button type="button" onClick={() => go(-1)} disabled={index === 0} aria-label="Previous">
              Back
            </button>
            <div className="story-dots" aria-hidden="true">
              {beats.map((b, i) => (
                <span key={b.id} className={i === index ? 'is-on' : ''} />
              ))}
            </div>
            <button type="button" onClick={() => go(1)} disabled={index === last} aria-label="Next">
              Next
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default StoryView;
