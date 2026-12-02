// The rules of the Hive game. Pure functions: no Chrome APIs, no DOM.

import { ALL_MODES, DEFAULT_PREFS, ROUND_SIZES, type FlagEntry, type FlaggedMap, type GamePrefs, type HiveState, type Level, type RuleProgress, type Streak } from './types';

export function emptyState(): HiveState {
  return { version: 1, sound: true, honey: 0, streak: { days: 0 }, rules: {} };
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;

function sanitizePrefs(raw: Record<string, unknown>): GamePrefs {
  const modes = ALL_MODES.filter((m) => Array.isArray(raw.modes) && raw.modes.includes(m));
  return {
    style: raw.style === 'swarm' || raw.style === 'story' ? raw.style : 'mix',
    modes: modes.length ? modes : DEFAULT_PREFS.modes,
    timed: raw.timed === true,
    size: ROUND_SIZES.find((n) => n === raw.size) ?? DEFAULT_PREFS.size,
  };
}

/** Whatever was in storage, a valid state. Unknown rules and bad values are dropped. */
export function sanitizeState(raw: unknown, ruleIds: string[]): HiveState {
  const fresh = emptyState();
  if (!isObject(raw) || raw.version !== 1 || !isObject(raw.rules)) return fresh;
  const known = new Set(ruleIds);
  const rules: Record<string, RuleProgress> = {};
  for (const [id, p] of Object.entries(raw.rules)) {
    if (!known.has(id) || !isObject(p) || ![0, 1, 2, 3].includes(p.level as number)) continue;
    const clean: RuleProgress = { level: p.level as Level };
    if (isDay(p.lastCorrectDay)) clean.lastCorrectDay = p.lastCorrectDay;
    if (isCount(p.lastCorrectAt)) clean.lastCorrectAt = p.lastCorrectAt;
    if (isCount(p.updatedAt)) clean.updatedAt = p.updatedAt;
    rules[id] = clean;
  }
  const streak: Streak = { days: 0 };
  if (isObject(raw.streak) && isCount(raw.streak.days)) {
    streak.days = Math.floor(raw.streak.days);
    if (isDay(raw.streak.lastDay)) streak.lastDay = raw.streak.lastDay;
  }
  return {
    version: 1,
    sound: typeof raw.sound === 'boolean' ? raw.sound : fresh.sound,
    honey: isCount(raw.honey) ? Math.floor(raw.honey) : 0,
    streak,
    rules,
    ...(isCount(raw.best) && raw.best > 0 ? { best: Math.floor(raw.best) } : {}),
    ...(isObject(raw.prefs) ? { prefs: sanitizePrefs(raw.prefs) } : {}),
  };
}

export function sanitizeFlagged(raw: unknown, ruleIds: string[]): FlaggedMap {
  if (!isObject(raw)) return {};
  const known = new Set(ruleIds);
  const out: FlaggedMap = {};
  for (const [id, f] of Object.entries(raw)) {
    if (known.has(id) && isObject(f) && isCount(f.lastFlagged) && isCount(f.count)) {
      out[id] = { lastFlagged: f.lastFlagged, count: f.count };
    }
  }
  return out;
}

/** The local calendar day, YYYY-MM-DD. */
export function localDay(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** One answer for a rule. A cell gains at most one third per day, so filling it takes three different days. */
export function applyAnswer(p: RuleProgress | undefined, correct: boolean, day: string, now: number): RuleProgress {
  const current: RuleProgress = p ?? { level: 0 };
  if (!correct) return { ...current, level: Math.max(0, current.level - 1) as Level, updatedAt: now };
  const level = current.lastCorrectDay === day ? current.level : (Math.min(3, current.level + 1) as Level);
  return { ...current, level, lastCorrectDay: day, lastCorrectAt: now, updatedAt: now };
}

/** A rule glows after a check flags it, until the user answers it correctly. */
export function isGlowing(flag: FlagEntry | undefined, p: RuleProgress | undefined): boolean {
  if (!flag) return false;
  return !(p?.lastCorrectAt !== undefined && p.lastCorrectAt > flag.lastFlagged);
}

function dayBefore(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  return localDay(new Date(y, m - 1, d - 1));
}

export function updateStreak(s: Streak, day: string): Streak {
  if (s.lastDay === day) return { days: Math.max(1, s.days), lastDay: day };
  if (s.lastDay && s.lastDay === dayBefore(day)) return { days: s.days + 1, lastDay: day };
  return { days: 1, lastDay: day };
}

/** Honey for one right answer: 10 picked, 20 typed, 30 found and retyped in a whole sentence, doubled from the third right answer in a row. */
export function answerHoney(kind: 'pick' | 'typed' | 'rewrite', inRoundStreak: number): number {
  const base = { pick: 10, typed: 20, rewrite: 30 }[kind];
  return inRoundStreak >= 3 ? base * 2 : base;
}

export function recordFlags(prev: FlaggedMap, ruleIds: string[], now: number): FlaggedMap {
  const next: FlaggedMap = { ...prev };
  for (const id of ruleIds) {
    next[id] = { lastFlagged: now, count: (next[id]?.count ?? 0) + 1 };
  }
  return next;
}

/**
 * Combine what another tab saved with this tab's state: for each rule the newer answer wins,
 * the longer-running streak wins, and honey keeps the larger total. Sound is this tab's choice.
 */
export function mergeStates(stored: HiveState, mine: HiveState): HiveState {
  const stamp = (p?: RuleProgress) => p?.updatedAt ?? p?.lastCorrectAt ?? 0;
  const rules: Record<string, RuleProgress> = { ...stored.rules };
  for (const [id, p] of Object.entries(mine.rules)) {
    if (!rules[id] || stamp(p) >= stamp(rules[id])) rules[id] = p;
  }
  const a = stored.streak;
  const b = mine.streak;
  const streak = (a.lastDay ?? '') > (b.lastDay ?? '') || (a.lastDay === b.lastDay && a.days > b.days) ? a : b;
  const best = Math.max(stored.best ?? 0, mine.best ?? 0);
  return { version: 1, sound: mine.sound, honey: Math.max(stored.honey, mine.honey), streak, rules, ...(best ? { best } : {}), ...(mine.prefs ?? stored.prefs ? { prefs: mine.prefs ?? stored.prefs } : {}) };
}

export function masteredCount(state: HiveState): number {
  return Object.values(state.rules).filter((p) => p.level === 3).length;
}
