import { expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../engine/types';
import { emptyState } from './game';
import type { RoundQuestion } from './round';
import { answerQuestion, finishRound } from './session';

const two: RoundQuestion = { mode: 'blanks', targetRule: 'ap.times', review: false, question: { id: 'x',
  parts: ['The rally is on ', 0, ' at ', 1, '.'], slots: [
  { ruleId: 'ap.date-ordinal', wrong: 'Nov. 5th', answers: ['Nov. 5'], options: ['November 5th', 'Nov 5'] },
  { ruleId: 'ap.times', wrong: '3:00 pm', answers: ['3 p.m.'], options: ['3:00 p.m.', '3 PM'] }] } };
const ctx = { day: '2026-12-01', now: 10, inRoundStreak: 0, settings: DEFAULT_SETTINGS };

it('credits each blank to its own rule', () => {
  const { state, outcome } = answerQuestion(emptyState(), two, ['Nov. 5', '3:00 pm'], ctx);
  expect(state.rules['ap.date-ordinal'].level).toBe(1);
  expect(state.rules['ap.times']?.level ?? 0).toBe(0);
  expect(outcome.correct).toBe(false);
  expect(outcome.inRoundStreak).toBe(0);
  expect(outcome.honey).toBe(20); // one typed blank right
  expect(state.honey).toBe(20);
  expect(outcome.levelChanges).toEqual([{ ruleId: 'ap.date-ordinal', from: 0, to: 1 }]);
});
it('doubles honey from the third right answer in a row', () => {
  const { outcome } = answerQuestion(emptyState(), two, ['Nov. 5', '3 p.m.'], { ...ctx, inRoundStreak: 2 });
  expect(outcome.correct).toBe(true);
  expect(outcome.inRoundStreak).toBe(3);
  expect(outcome.honey).toBe(80);
});
it('picked answers earn pick honey', () => {
  const one: RoundQuestion = { ...two, mode: 'pick', question: { ...two.question, parts: ['At ', 1, '.'], slots: two.question.slots } };
  const { outcome } = answerQuestion(emptyState(), { ...one, question: { id: 'y', parts: ['At ', 0, '.'], slots: [two.question.slots[1]] } }, ['3 p.m.'], ctx);
  expect(outcome.honey).toBe(10);
});
it('a wrong answer drains a full cell', () => {
  const start = { ...emptyState(), rules: { 'ap.times': { level: 3 as const }, 'ap.date-ordinal': { level: 3 as const } } };
  const { state } = answerQuestion(start, two, ['Nov. 5', '3pm'], ctx);
  expect(state.rules['ap.times'].level).toBe(2);
});
it('finishRound moves the day streak', () => {
  expect(finishRound(emptyState(), '2026-12-01').streak).toEqual({ days: 1, lastDay: '2026-12-01' });
});

it('grades a whole retyped sentence and pays more for it', () => {
  const rq: RoundQuestion = { ...two, mode: 'rewrite' };
  const good = answerQuestion(emptyState(), rq, ['The rally is on Nov. 5 at 3 p.m.'], ctx).outcome;
  expect(good.correct).toBe(true);
  expect(good.honey).toBe(60);
  const half = answerQuestion(emptyState(), rq, ['The rally is on Nov. 5 at 3:00 pm.'], ctx).outcome;
  expect(half.slots.map((s) => s.correct)).toEqual([true, false]);
  expect(answerQuestion(emptyState(), rq, ['Something else.'], ctx).outcome.correct).toBe(false);
});
it('mistakes against the Deadline clock don’t drain cells', () => {
  const start = { ...emptyState(), rules: { 'ap.times': { level: 3 as const }, 'ap.date-ordinal': { level: 1 as const } } };
  const { state } = answerQuestion(start, two, ['Nov. 5', '3pm'], { ...ctx, noDrain: true });
  expect(state.rules['ap.times'].level).toBe(3);
  expect(state.rules['ap.date-ordinal'].level).toBe(2);
});
