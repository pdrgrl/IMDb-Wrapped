import { useCallback, useState } from 'react';
import { RPDB_FREE_KEY } from '../utils/media';

/**
 * User-supplied keys. Default storage is sessionStorage (cleared when the
 * tab closes). "Remember on this device" moves them to localStorage.
 */
const STORAGE_KEY = 'imdb-wrapped:keys';

export const EMPTY_KEYS = {
  ai: { provider: '', key: '', model: '' },
  tmdb: '',
  rpdb: RPDB_FREE_KEY,
  remember: false,
};

const read = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_KEYS;
    const saved = JSON.parse(raw);
    return { ...EMPTY_KEYS, ...saved, ai: { ...EMPTY_KEYS.ai, ...saved.ai } };
  } catch {
    return EMPTY_KEYS;
  }
};

const write = (keys) => {
  try {
    const raw = JSON.stringify(keys);
    if (keys.remember) {
      localStorage.setItem(STORAGE_KEY, raw);
      sessionStorage.removeItem(STORAGE_KEY);
    } else {
      sessionStorage.setItem(STORAGE_KEY, raw);
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Storage can be blocked (private mode). Keys then live in memory only.
  }
};

export function useKeys() {
  const [keys, setKeys] = useState(read);

  const update = useCallback((patch) => {
    setKeys((prev) => {
      const next = { ...prev, ...patch, ai: { ...prev.ai, ...(patch.ai || {}) } };
      write(next);
      return next;
    });
  }, []);

  const forget = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY);
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setKeys(EMPTY_KEYS);
  }, []);

  return { keys, update, forget };
}
