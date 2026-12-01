// Where Hive progress lives. Only rule ids, levels, days, counts and scores are
// saved: never any document text. The Hive page writes `hive`; the background
// worker writes `hiveFlagged`, so the two never overwrite each other.

import { DEFAULT_SETTINGS, type Settings } from '../engine/types';
import { emptyState, mergeStates, recordFlags, sanitizeFlagged, sanitizeState } from './game';
import type { FlaggedMap, HiveState } from './types';

export interface KeyValue {
  get(key: string): Promise<unknown>;
  set(key: string, value: unknown): Promise<void>;
}

/** chrome.storage.sync. Chrome is touched only inside get/set, so this is safe to import anywhere. */
export const chromeSync: KeyValue = {
  async get(key) {
    return (await chrome.storage.sync.get(key))[key];
  },
  async set(key, value) {
    await chrome.storage.sync.set({ [key]: value });
  },
};

/** localStorage, for the preview page. */
export function localKV(prefix = 'buzzword.'): KeyValue {
  return {
    async get(key) {
      try {
        const raw = localStorage.getItem(prefix + key);
        return raw === null ? undefined : JSON.parse(raw);
      } catch {
        return undefined;
      }
    },
    async set(key, value) {
      localStorage.setItem(prefix + key, JSON.stringify(value));
    },
  };
}

function sanitizeSettings(raw: unknown): Settings {
  const s = (typeof raw === 'object' && raw !== null ? raw : {}) as Partial<Settings>;
  return {
    percentStyle: s.percentStyle === 'word' || s.percentStyle === 'symbol' ? s.percentStyle : DEFAULT_SETTINGS.percentStyle,
    fillerStyle: s.fillerStyle === 'ellipsis' ? 'ellipsis' : DEFAULT_SETTINGS.fillerStyle,
  };
}

export async function loadHive(kv: KeyValue, ruleIds: string[]): Promise<{ state: HiveState; flagged: FlaggedMap; settings: Settings }> {
  const [hive, flagged, settings] = await Promise.all([kv.get('hive'), kv.get('hiveFlagged'), kv.get('settings')]);
  return {
    state: hive === undefined ? emptyState() : sanitizeState(hive, ruleIds),
    flagged: sanitizeFlagged(flagged, ruleIds),
    settings: sanitizeSettings(settings),
  };
}

/**
 * Save progress, merged with whatever is stored now (another Hive tab may have saved since).
 * If the stored progress can't be read, nothing is written, so real progress is never replaced.
 * Returns the merged state for the page to keep using.
 */
export async function saveHive(kv: KeyValue, state: HiveState, ruleIds?: string[]): Promise<HiveState> {
  const raw = await kv.get('hive');
  const ids = ruleIds ?? [...new Set([...Object.keys(state.rules), ...Object.keys((raw as HiveState | undefined)?.rules ?? {})])];
  const merged = raw === undefined ? state : mergeStates(sanitizeState(raw, ids), state);
  await kv.set('hive', merged);
  return merged;
}

/** Record the rules a check flagged (called by the background worker after each check). */
export async function addFlags(kv: KeyValue, ruleIds: string[], now: number): Promise<void> {
  if (!ruleIds.length) return;
  const prev = await kv.get('hiveFlagged');
  // Keep every id here: the background doesn't know which rules the Hive has; loadHive filters.
  const clean = typeof prev === 'object' && prev !== null && !Array.isArray(prev) ? sanitizeFlagged(prev, Object.keys(prev)) : {};
  await kv.set('hiveFlagged', recordFlags(clean, ruleIds, now));
}
