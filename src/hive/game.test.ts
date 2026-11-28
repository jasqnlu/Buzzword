import { describe, expect, it } from 'vitest';
import { answerHoney, applyAnswer, emptyState, isGlowing, localDay, masteredCount, recordFlags, sanitizeFlagged, sanitizeState, updateStreak } from './game';

describe('applyAnswer', () => {
  it('adds one third per day', () => {
    let p = applyAnswer(undefined, true, '2026-12-01', 1);
    expect(p.level).toBe(1);
    p = applyAnswer(p, true, '2026-12-01', 2);
    expect(p.level).toBe(1); // same day: no more honey
    p = applyAnswer(p, true, '2026-12-02', 3);
    expect(p.level).toBe(2);
    p = applyAnswer(p, true, '2026-12-03', 4);
    expect(p.level).toBe(3); // full only after several different days
  });
  it('drains a third when wrong, never below empty', () => {
    expect(applyAnswer({ level: 3 }, false, '2026-12-04', 5).level).toBe(2);
    expect(applyAnswer({ level: 0 }, false, '2026-12-04', 5).level).toBe(0);
  });
  it('treats 11:59 p.m. and 12:01 a.m. as different days', () => {
    const a = applyAnswer(undefined, true, localDay(new Date(2026, 11, 1, 23, 59)), 1);
    expect(applyAnswer(a, true, localDay(new Date(2026, 11, 2, 0, 1)), 2).level).toBe(2);
  });
  it('remembers when it was last right, even on the same day', () => {
    const p = applyAnswer(applyAnswer(undefined, true, '2026-12-01', 1), true, '2026-12-01', 7);
    expect(p.lastCorrectAt).toBe(7);
  });
});

describe('updateStreak', () => {
  it('counts consecutive days and resets after a gap', () => {
    expect(updateStreak({ days: 0 }, '2026-12-01')).toEqual({ days: 1, lastDay: '2026-12-01' });
    expect(updateStreak({ days: 1, lastDay: '2026-12-01' }, '2026-12-01')).toEqual({ days: 1, lastDay: '2026-12-01' });
    expect(updateStreak({ days: 1, lastDay: '2026-12-01' }, '2026-12-02').days).toBe(2);
    expect(updateStreak({ days: 4, lastDay: '2026-12-01' }, '2026-12-03').days).toBe(1);
    expect(updateStreak({ days: 4, lastDay: '2026-12-31' }, '2027-01-01').days).toBe(5);
  });
});

describe('answerHoney', () => {
  it('pays 10 / 20 and doubles at a streak of 3', () => {
    expect(answerHoney('pick', 1)).toBe(10);
    expect(answerHoney('typed', 2)).toBe(20);
    expect(answerHoney('pick', 3)).toBe(20);
    expect(answerHoney('typed', 5)).toBe(40);
  });
});

describe('glow', () => {
  it('glows until a correct answer after the flag', () => {
    expect(isGlowing({ lastFlagged: 100, count: 1 }, undefined)).toBe(true);
    expect(isGlowing({ lastFlagged: 100, count: 1 }, { level: 1, lastCorrectAt: 50 })).toBe(true);
    expect(isGlowing({ lastFlagged: 100, count: 1 }, { level: 1, lastCorrectAt: 150 })).toBe(false);
    expect(isGlowing(undefined, undefined)).toBe(false);
  });
  it('recordFlags counts repeats and keeps the newest time', () => {
    const f = recordFlags(recordFlags({}, ['ap.times'], 1), ['ap.times', 'ap.money'], 2);
    expect(f).toEqual({ 'ap.times': { lastFlagged: 2, count: 2 }, 'ap.money': { lastFlagged: 2, count: 1 } });
  });
});

describe('sanitize', () => {
  const ids = ['ap.times', 'ap.money'];
  it.each([undefined, null, 'x', 42, { rules: 'nope' }, { version: 9 }])('fresh state from %s', (raw) => {
    expect(sanitizeState(raw, ids)).toEqual(emptyState());
  });
  it('keeps valid progress and drops unknown rules and bad levels', () => {
    const s = sanitizeState({ version: 1, sound: false, honey: 30, streak: { days: 2, lastDay: '2026-12-01' },
      rules: { 'ap.times': { level: 2 }, 'gone.rule': { level: 3 }, 'ap.money': { level: 7 } } }, ids);
    expect(s.rules).toEqual({ 'ap.times': { level: 2 } });
    expect(s.sound).toBe(false);
    expect(s.honey).toBe(30);
    expect(s.streak).toEqual({ days: 2, lastDay: '2026-12-01' });
  });
  it('drops unknown or malformed flags', () => {
    expect(sanitizeFlagged({ 'ap.times': { lastFlagged: 1, count: 1 }, 'gone.rule': { lastFlagged: 1, count: 1 }, 'ap.money': 'x' }, ids))
      .toEqual({ 'ap.times': { lastFlagged: 1, count: 1 } });
    expect(sanitizeFlagged([1, 2], ids)).toEqual({});
  });
  it('counts full cells', () => {
    expect(masteredCount({ ...emptyState(), rules: { a: { level: 3 }, b: { level: 2 } } })).toBe(1);
  });
});

describe('updatedAt', () => {
  it('stamps every answer, right or wrong, and survives sanitize', () => {
    expect(applyAnswer({ level: 2 }, false, '2026-12-01', 42).updatedAt).toBe(42);
    expect(applyAnswer(undefined, true, '2026-12-01', 43).updatedAt).toBe(43);
    expect(sanitizeState({ ...emptyState(), rules: { 'ap.times': { level: 1, updatedAt: 9 } } }, ['ap.times']).rules['ap.times'].updatedAt).toBe(9);
  });
});
