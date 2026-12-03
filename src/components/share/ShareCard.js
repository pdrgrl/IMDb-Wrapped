import React from 'react';
import PosterImage from '../PosterImage';
import './ShareCard.css';

/**
 * The postable card, drawn at its real pixel size (1080 wide) and kept off
 * screen. shareCard.js renders it to PNG. Posters use the same sources as the
 * report, so a capture matches what the user saw.
 */
const ShareCard = ({ format, year, role, posters, numbers, rpdbKey, byId, host }) => (
  <div className="share-card-stage" aria-hidden="true">
    <div className={`share-card share-card--${format}`} data-share-card={format}>
      <div className="share-card-head">
        <span className="share-card-year">{year}</span>
        <span className="share-card-on">on IMDb</span>
      </div>

      <div className="share-card-wall">
        {posters.map((p, i) => (
          <div key={p.id} className={`share-card-poster p${i}`}>
            <PosterImage id={p.id} title={p.title} rpdbKey={rpdbKey} tmdbPoster={byId?.[p.id]?.poster} prefer="tmdb" alt="" />
            <span className="share-card-rank">{i + 1}</span>
          </div>
        ))}
      </div>

      {role && (
        <p className="share-card-role">
          I'm <em>{role.role.replace(/^The /, 'the ')}</em>
        </p>
      )}

      <dl className="share-card-numbers">
        {numbers.map((n) => (
          <div key={n.label}>
            <dt>{n.label}</dt>
            <dd>{n.value}</dd>
          </div>
        ))}
      </dl>

      <p className="share-card-foot">My IMDb Wrapped · make yours at {host}</p>
    </div>
  </div>
);

export default ShareCard;
