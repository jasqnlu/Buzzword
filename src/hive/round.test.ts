import { expect, it } from 'vitest';
import { QUIZ_INFO } from '../engine/engine';
import { check } from '../engine/engine';
import { DEFAULT_SETTINGS } from '../engine/types';
import { fillSentence, gradeSlot } from './grade';
import { extractValues } from './rewrite';
import { ALL_MODES, ROUND_SIZES } from './types';
import { emptyState } from './game';
import { seededRng } from './rng';
import { buildRound, buildSwarm, orderRules } from './round';

const ids = Object.keys(QUIZ_INFO);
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

it('every round ends with typing, even for a brand-new player', () => {
  for (let seed = 1; seed < 20; seed++) {
    const modes = buildRound({ ...base, rng: seededRng(seed), state: emptyState(), ruleIds: ids.filter((id) => id !== 'house.one-space') }).map((q) => q.mode);
    expect(modes.slice(-2).every((m) => m === 'type' || m === 'blanks')).toBe(true);
    expect(modes).toContain('drag');
  }
});
it('typed question types only: never choices or spacing questions', () => {
  for (const size of [8, 40]) for (let seed = 1; seed < 8; seed++) {
    const r = buildRound({ ...base, rng: seededRng(seed), state: emptyState(), modes: ['type', 'rewrite'], size });
    expect(r).toHaveLength(size);
    expect(r.some((q) => q.mode === 'pick' || q.mode === 'drag')).toBe(false);
    expect(r.some((q) => q.targetRule === 'house.one-space')).toBe(false);
  }
});
it('well-known rules get whole sentences with nothing marked', () => {
  const state = { ...emptyState(), rules: Object.fromEntries(ids.map((id) => [id, { level: 2 as const }])) };
  const modes = Array.from({ length: 10 }, (_, n) => buildRound({ ...base, rng: seededRng(n + 1), state }).map((q) => q.mode)).flat();
  expect(modes).toContain('rewrite');
});

it('asks only the question types the player turned on', () => {
  for (const mode of ALL_MODES) for (const size of ROUND_SIZES) {
    const r = buildRound({ ...base, rng: seededRng(size), state: emptyState(), modes: [mode], size });
    expect(r).toHaveLength(size);
    expect([...new Set(r.map((q) => q.mode))]).toEqual([mode]);
  }
});
it('swarm sentences have three or four different fixes the engine agrees with', () => {
  for (const percentStyle of ['symbol', 'word'] as const) for (let seed = 1; seed <= 60; seed++) {
    const settings = { ...DEFAULT_SETTINGS, percentStyle };
    const q = buildSwarm({ rng: seededRng(seed), settings, modes: ['rewrite'], size: 1 })[0].question;
    expect([3, 4]).toContain(q.slots.length);
    expect(new Set(q.slots.map((s) => s.ruleId)).size).toBe(q.slots.length);
    const right = fillSentence(q, []).text;
    expect(check(right, { settings }).map((i) => `${i.ruleId} in ${right}`)).toEqual([]);
    const wrong = fillSentence(q, q.slots.map((s) => s.wrong));
    const found = check(wrong.text, { settings });
    q.slots.forEach((s, i) => expect(found.some((f) => f.ruleId === s.ruleId && f.start < wrong.ranges[i][1] && wrong.ranges[i][0] < f.end), `${s.ruleId} in ${wrong.text}`).toBe(true));
    const values = extractValues(q, right)!;
    expect(q.slots.every((_, i) => gradeSlot(q, i, values[i], settings).correct), right).toBe(true);
  }
});
