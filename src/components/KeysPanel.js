import React from 'react';
import { AI_PROVIDERS } from '../utils/aiProviders';
import { RPDB_FREE_KEY } from '../utils/media';
import './KeysPanel.css';

/**
 * Bring-your-own-key settings. Every key is optional:
 * no AI key -> built-in insights, no TMDb key -> no backdrop.
 * In the report (onApply set) it opens expanded and offers "Use these keys",
 * which re-runs insights and posters without losing the report.
 */
const KeysPanel = ({ keys, onChange, onForget, onApply, defaultOpen = false }) => {
  const provider = AI_PROVIDERS[keys.ai.provider];
  const configured = [keys.ai.provider && keys.ai.key && provider?.label, keys.tmdb && 'TMDb', keys.rpdb && 'RPDb']
    .filter(Boolean)
    .join(' · ');

  return (
    <details className="keys-panel" open={defaultOpen || undefined}>
      <summary>
        <span className="keys-summary-title">Your API keys</span>
        <span className="keys-summary-state">{configured || 'Optional'}</span>
      </summary>

      <p className="keys-intro">
        Keys stay in this browser. The app sends them only to the service they belong to.
        Your CSV never leaves this browser.
      </p>

      <fieldset className="keys-group">
        <legend>AI insights</legend>
        <div className="keys-row">
          <label htmlFor="ai-provider">Provider</label>
          <select
            id="ai-provider"
            value={keys.ai.provider}
            onChange={(e) => onChange({ ai: { provider: e.target.value, model: '' } })}
          >
            <option value="">None (built-in insights)</option>
            {Object.entries(AI_PROVIDERS).map(([id, p]) => (
              <option key={id} value={id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        {provider && (
          <>
            <div className="keys-row">
              <label htmlFor="ai-key">{provider.label} API key</label>
              <input
                id="ai-key"
                type="password"
                autoComplete="off"
                spellCheck="false"
                value={keys.ai.key}
                onChange={(e) => onChange({ ai: { key: e.target.value } })}
              />
              <p className="keys-help">
                {provider.keyHint}.{' '}
                <a href={provider.keyUrl} target="_blank" rel="noreferrer">
                  Get a {provider.label} key
                </a>
              </p>
            </div>
            <div className="keys-row">
              <label htmlFor="ai-model">Model</label>
              <input
                id="ai-model"
                type="text"
                spellCheck="false"
                placeholder={provider.defaultModel}
                value={keys.ai.model}
                onChange={(e) => onChange({ ai: { model: e.target.value } })}
              />
            </div>
          </>
        )}
      </fieldset>

      <fieldset className="keys-group">
        <legend>Posters and backdrops</legend>
        <div className="keys-row">
          <label htmlFor="tmdb-key">TMDb API key or read access token</label>
          <input
            id="tmdb-key"
            type="password"
            autoComplete="off"
            spellCheck="false"
            value={keys.tmdb}
            onChange={(e) => onChange({ tmdb: e.target.value })}
          />
          <p className="keys-help">
            Free.{' '}
            <a href="https://www.themoviedb.org/settings/api" target="_blank" rel="noreferrer">
              Get a TMDb key
            </a>
          </p>
        </div>
        <div className="keys-row">
          <label htmlFor="rpdb-key">RPDb API key</label>
          <input
            id="rpdb-key"
            type="text"
            autoComplete="off"
            spellCheck="false"
            placeholder={RPDB_FREE_KEY}
            value={keys.rpdb}
            onChange={(e) => onChange({ rpdb: e.target.value })}
          />
          <p className="keys-help">
            Starts with the public free key.{' '}
            <a href="https://ratingposterdb.com/api-key/" target="_blank" rel="noreferrer">
              Get your own RPDb key
            </a>
          </p>
        </div>
      </fieldset>

      <div className="keys-footer">
        <label className="keys-remember">
          <input
            type="checkbox"
            checked={keys.remember}
            onChange={(e) => onChange({ remember: e.target.checked })}
          />
          Remember on this device
        </label>
        <button type="button" className="keys-forget" onClick={onForget}>
          Clear keys
        </button>
        {onApply && (
          <button type="button" className="keys-apply" onClick={onApply}>
            Use these keys
          </button>
        )}
      </div>
    </details>
  );
};

export default KeysPanel;
