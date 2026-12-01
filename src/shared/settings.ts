// Reading and writing saved style settings, the same way everywhere.

import { DEFAULT_SETTINGS, type Settings } from '../engine/types';

/**
 * Before version 2, changing either setting saved both, so a stored "word" may never have been
 * chosen. Those go back to the % default once; a choice saved from now on is kept.
 */
const VERSION = 2;

export function readSettings(raw: unknown): Settings {
  const s = (typeof raw === 'object' && raw !== null ? raw : {}) as Partial<Settings> & { v?: number };
  return {
    percentStyle: s.v === VERSION && s.percentStyle === 'word' ? 'word' : DEFAULT_SETTINGS.percentStyle,
    fillerStyle: s.fillerStyle === 'ellipsis' ? 'ellipsis' : DEFAULT_SETTINGS.fillerStyle,
  };
}

export function storedSettings(s: Settings): Settings & { v: number } {
  return { ...readSettings({ ...s, v: VERSION }), v: VERSION };
}
