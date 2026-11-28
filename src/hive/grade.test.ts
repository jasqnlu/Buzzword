import { expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../engine/types';
import { fillSentence, gradeSlot, normalizeAnswer } from './grade';
import type { Question } from './questions/types';
import { pick, seededRng, shuffle } from './rng';

const q: Question = { id: 't', parts: ['The rally is on ', 0, ' at ', 1, ' in the quad.'], slots: [
  { ruleId: 'ap.date-ordinal', wrong: 'Nov. 5th', answers: ['Nov. 5'], options: ['November 5th', 'Nov 5'] },
  { ruleId: 'ap.times', wrong: '3:00 pm', answers: ['3 p.m.'], options: ['3:00 p.m.', '3 PM'] },
] };
const S = DEFAULT_SETTINGS;

it('fills slots and reports ranges', () => {
  const { text, ranges } = fillSentence(q, ['Nov. 5', '3 p.m.']);
  expect(text).toBe('The rally is on Nov. 5 at 3 p.m. in the quad.');
  expect(text.slice(...ranges[1])).toBe('3 p.m.');
});
it('fills missing values with the answers', () => {
  expect(fillSentence(q, []).text).toBe('The rally is on Nov. 5 at 3 p.m. in the quad.');
});
it('accepts extra spaces and curly quotes', () => {
  expect(gradeSlot(q, 0, '  Nov.  5 ', S).correct).toBe(true);
  expect(normalizeAnswer('“OK”', '"OK"')).toBe('"OK"');
});
it('drops a sentence period the answer does not have', () => {
  expect(gradeSlot(q, 0, 'Nov. 5.', S).correct).toBe(true);
  expect(gradeSlot(q, 1, '3 p.m', S).correct).toBe(false); // the period in p.m. is part of the style
});
it('rejects wrong case', () => {
  expect(gradeSlot(q, 0, 'nov. 5', S).correct).toBe(false);
});
it('gives the rule hint when the rule still fires', () => {
  const r = gradeSlot(q, 1, '3:00 p.m.', S);
  expect(r.correct).toBe(false);
  expect(r.expected).toBe('3 p.m.');
  expect(r.hint).toBeTruthy();
});
it('rejects a blank that dodges the rule but is not the answer', () => {
  expect(gradeSlot(q, 1, 'later', S)).toMatchObject({ correct: false, expected: '3 p.m.' });
});
it('follows the percent setting', () => {
  const pq: Question = { id: 'p', parts: ['About ', 0, ' of seniors voted.'], slots: [
    { ruleId: 'ap.percent', wrong: '40 per cent', answers: ['40%'], options: ['40 percent', '40 pct.'] }] };
  expect(gradeSlot(pq, 0, '40%', { ...S, percentStyle: 'symbol' }).correct).toBe(true);
});
it('seededRng repeats for the same seed', () => {
  const a = seededRng(7);
  const b = seededRng(7);
  expect([a(), a()]).toEqual([b(), b()]);
  expect(a()).toBeGreaterThanOrEqual(0);
});
it('pick and shuffle use the rng', () => {
  expect(pick(seededRng(1), ['only'])).toBe('only');
  expect(shuffle(seededRng(2), [1, 2, 3, 4]).sort()).toEqual([1, 2, 3, 4]);
});
it('counts spaces for the one-space rule', () => {
  const sq: Question = { id: 's', parts: ['The fair ended ', 0, ' stayed late.'], slots: [
    { ruleId: 'house.one-space', wrong: 'early.  Students', answers: ['early. Students'], options: ['early.  Students', 'early.   Students'] }] };
  expect(gradeSlot(sq, 0, 'early.  Students', S).correct).toBe(false);
  expect(gradeSlot(sq, 0, 'early. Students', S).correct).toBe(true);
});
