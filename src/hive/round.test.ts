import { expect, it } from 'vitest';
import { RULE_INFO } from '../engine/engine';
import { DEFAULT_SETTINGS } from '../engine/types';
import { emptyState } from './game';
import { seededRng } from './rng';
import { buildRound, orderRules } from './round';

const ids = Object.keys(RULE_INFO);
const base = { flagged: {}, ruleIds: ids, rng: seededRng(3), settings: DEFAULT_SETTINGS };

it('puts draft mistakes first, newest first', () => {
  const flagged = { 'ap.money': { lastFlagged: 1, count: 1 }, 'ap.times': { lastFlagged: 9, count: 2 } };
  expect(orderRules(ids, emptyState(), flagged).slice(0, 2)).toEqual(['ap.times', 'ap.money']);
});
it('then partly filled cells (lower first), then empty, then full', () => {
  const state = { ...emptyState(), rules: { 'ap.ok': { level: 3 as const }, 'ap.email': { level: 2 as const }, 'ap.toward': { level: 1 as const } } };
  const order = orderRules(ids, state, {});
  expect(order.slice(0, 2)).toEqual(['ap.toward', 'ap.email']);
  expect(order[order.length - 1]).toBe('ap.ok');
});
it('builds 5 questions, no review when nothing is full', () => {
  const r = buildRound({ ...base, state: emptyState() });
  expect(r).toHaveLength(5);
  expect(r.some((q) => q.review)).toBe(false);
});
it('adds one review question when a cell is full', () => {
  const state = { ...emptyState(), rules: { 'ap.ok': { level: 3 as const } } };
  const r = buildRound({ ...base, state });
  expect(r.filter((q) => q.review)).toEqual([expect.objectContaining({ targetRule: 'ap.ok' })]);
});
it('still builds 5 when every cell is full', () => {
  const state = { ...emptyState(), rules: Object.fromEntries(ids.map((id) => [id, { level: 3 as const }])) };
  expect(buildRound({ ...base, state })).toHaveLength(5);
});
it('focus rounds are 3 questions on that rule', () => {
  const r = buildRound({ ...base, state: emptyState(), focusRule: 'ap.times' });
  expect(r).toHaveLength(3);
  expect(r.every((q) => q.question.slots.some((s) => s.ruleId === 'ap.times'))).toBe(true);
  expect(r.some((q) => q.review)).toBe(false);
});
it('mixes in drag and multi-blank questions', () => {
  const state = { ...emptyState(), rules: { 'ap.date-ordinal': { level: 1 as const }, 'ap.times': { level: 1 as const } } };
  const modes = buildRound({ ...base, state }).map((q) => q.mode);
  expect(modes).toContain('drag');
  expect(modes).toContain('blanks');
});
it('asks for typing at least half the time once cells have honey', () => {
  const state = { ...emptyState(), rules: Object.fromEntries(ids.map((id) => [id, { level: 1 as const }])) };
  const typed = buildRound({ ...base, state }).filter((q) => q.mode === 'type' || q.mode === 'blanks');
  expect(typed.length).toBeGreaterThanOrEqual(3);
});
it('matches modes to slot counts', () => {
  for (let seed = 1; seed < 30; seed++) for (const q of buildRound({ ...base, rng: seededRng(seed), state: emptyState() })) {
    if (q.mode === 'pick' || q.mode === 'type') expect(q.question.slots).toHaveLength(1);
    if (q.mode === 'blanks') expect(q.question.slots.length).toBeGreaterThanOrEqual(2);
    expect(q.question.slots.some((s) => s.ruleId === q.targetRule)).toBe(true);
  }
});
it('never asks someone to type a spacing fix', () => {
  for (let seed = 1; seed < 20; seed++) {
    const r = buildRound({ ...base, rng: seededRng(seed), state: { ...emptyState(), rules: { 'house.one-space': { level: 2 } } }, focusRule: 'house.one-space' });
    for (const q of r) expect(q.mode === 'type' || q.mode === 'blanks').toBe(false);
  }
});
it('rules already answered today wait behind empty cells, so a second round moves on', () => {
  const day = '2026-12-01';
  const first = buildRound({ ...base, state: emptyState(), day });
  const practiced = Object.fromEntries(first.map((q) => [q.targetRule, { level: 1 as const, lastCorrectDay: day }]));
  const second = buildRound({ ...base, rng: seededRng(9), state: { ...emptyState(), rules: practiced }, day });
  const repeats = second.filter((q) => practiced[q.targetRule]);
  expect(repeats).toHaveLength(0);
});
it('empty cells come up in a varied order, not always the first rules', () => {
  const firsts = new Set(Array.from({ length: 8 }, (_, n) => buildRound({ ...base, rng: seededRng(n + 1), state: emptyState() })[0].targetRule));
  expect(firsts.size).toBeGreaterThan(2);
});
