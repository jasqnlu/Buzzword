import { expect, it } from 'vitest';
import { RULE_INFO } from '../engine/engine';
import { DEFAULT_SETTINGS } from '../engine/types';
import { buildStory, gradeStory } from './copydesk';
import { emptyState, mergeStates, sanitizeState } from './game';
import { fillSentence } from './grade';
import { seededRng } from './rng';

const ctx = { day: '2026-12-01', now: 10, settings: DEFAULT_SETTINGS };
const story = (seed: number) => buildStory({ state: emptyState(), flagged: {}, ruleIds: Object.keys(RULE_INFO), rng: seededRng(seed), settings: DEFAULT_SETTINGS });

it('mixes four errors with two correct lines', () => {
  for (let s = 1; s < 15; s++) {
    const lines = story(s);
    expect(lines).toHaveLength(6);
    expect(lines.filter((l) => l.clean)).toHaveLength(2);
    expect(new Set(lines.map((l) => l.rq.targetRule)).size).toBe(6);
  }
});
it('a perfect edit fixes every error and only fills the cells that had one', () => {
  for (let s = 1; s < 15; s++) {
    const lines = story(s);
    const { results, state } = gradeStory(emptyState(), lines, lines.map((l) => fillSentence(l.rq.question, []).text), ctx);
    expect(results.every((r) => r.correct)).toBe(true);
    for (const l of lines) expect(state.rules[l.rq.targetRule]?.level ?? 0).toBe(l.clean ? state.rules[l.rq.targetRule]?.level ?? 0 : 1);
  }
});
it('filing it untouched catches nothing, and the correct lines still count', () => {
  for (let s = 1; s < 15; s++) {
    const lines = story(s);
    const { results } = gradeStory(emptyState(), lines, lines.map((l) => l.text), ctx);
    expect(results.map((r) => r.correct)).toEqual(lines.map((l) => l.clean));
  }
});
it('changing a correct line is marked, but drains nothing', () => {
  const lines = story(3);
  const full = { ...emptyState(), rules: Object.fromEntries(Object.keys(RULE_INFO).map((id) => [id, { level: 3 as const }])) };
  const typed = lines.map((l) => (l.clean ? `${l.text} Extra.` : fillSentence(l.rq.question, []).text));
  const { results, state } = gradeStory(full, lines, typed, ctx);
  expect(results.filter((r) => r.clean).every((r) => !r.correct)).toBe(true);
  for (const l of lines) expect(state.rules[l.rq.targetRule].level).toBe(3);
});
it('keeps the best Deadline score when saving and merging', () => {
  expect(sanitizeState({ ...emptyState(), best: 7 }, []).best).toBe(7);
  expect(sanitizeState({ ...emptyState(), best: 'lots' }, []).best).toBeUndefined();
  expect(mergeStates({ ...emptyState(), best: 9 }, { ...emptyState(), best: 4 }).best).toBe(9);
});
