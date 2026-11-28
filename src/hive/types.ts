// Shared types for the Hive, Buzzword's honeycomb game for learning the style rules.

/** How full a rule's cell is: 0 empty wax, 1 and 2 thirds, 3 full (known by heart). */
export type Level = 0 | 1 | 2 | 3;

export interface RuleProgress {
  level: Level;
  /** Local day (YYYY-MM-DD) of the last correct answer. */
  lastCorrectDay?: string;
  /** Time (ms) of the last correct answer, to stop the mistake glow. */
  lastCorrectAt?: number;
  /** Time (ms) of the last answer, right or wrong. When two tabs save, the newer one wins. */
  updatedAt?: number;
}

export interface Streak {
  /** Days in a row with at least one finished round. */
  days: number;
  lastDay?: string;
}

/** Everything the Hive page saves (storage key `hive`). */
export interface HiveState {
  version: 1;
  sound: boolean;
  honey: number;
  streak: Streak;
  rules: Record<string, RuleProgress>;
}

export interface FlagEntry {
  lastFlagged: number;
  count: number;
}

/** Rules Buzzword flagged in the user's checks (storage key `hiveFlagged`, written by the background worker). */
export type FlaggedMap = Record<string, FlagEntry>;
