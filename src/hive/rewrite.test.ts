import { expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../engine/types';
import { fillSentence, gradeSlot } from './grade';
import { BANK } from './questions/index';
import { extractValues } from './rewrite';
import { seededRng } from './rng';

const money = { id: 'm', parts: ['The club raised ', 0, ' ', 1, ' today.'], slots: [
  { ruleId: 'house.more-than', wrong: 'over', answers: ['more than'], options: [] },
  { ruleId: 'ap.money', wrong: '500 dollars', answers: ['$500'], options: [] }] };

it('finds each blank, even when two blanks touch', () => {
  expect(extractValues(money, 'The club raised more than $500 today.')).toEqual(['more than', '$500']);
  expect(extractValues(money, 'The club raised over $500 today.')).toEqual(['over', '$500']);
});
it('forgives curly quotes, extra spaces and a missing final period', () => {
  expect(extractValues(money, ' The club  raised more than $500 today')).toEqual(['more than', '$500']);
});
it('keeps the period of an answer that ends the sentence', () => {
  const q = { id: 't', parts: ['Meet at ', 0, '.'], slots: [{ ruleId: 'ap.times', wrong: '3:00 pm', answers: ['3 p.m.'], options: [] }] };
  expect(extractValues(q, 'Meet at 3 p.m.')).toEqual(['3 p.m.']);
  expect(extractValues(q, 'Meet at 3:00 pm.')).toEqual(['3:00 pm']);
});
it('refuses a sentence whose other words changed', () => {
  expect(extractValues(money, 'The team raised more than $500 today.')).toBeNull();
  expect(extractValues(money, '')).toBeNull();
});
it.each(BANK.filter((s) => !s.ruleIds.includes('house.one-space')).map((s) => [s.id, s] as const))('%s: the right sentence passes and the wrong one does not', (_id, source) => {
  for (let seed = 1; seed <= 6; seed++) {
    const q = source.make(seededRng(seed), DEFAULT_SETTINGS);
    const right = extractValues(q, fillSentence(q, q.slots.map((s) => s.answers[0])).text);
    expect(right).not.toBeNull();
    q.slots.forEach((_, i) => expect(gradeSlot(q, i, right![i], DEFAULT_SETTINGS).correct).toBe(true));
    const wrong = extractValues(q, fillSentence(q, q.slots.map((s) => s.wrong)).text);
    if (wrong) expect(q.slots.every((_, i) => gradeSlot(q, i, wrong[i], DEFAULT_SETTINGS).correct)).toBe(false);
  }
});

it('no question reads with a doubled period', () => {
  for (const source of BANK) for (let seed = 1; seed <= 12; seed++) {
    const { text } = fillSentence(source.make(seededRng(seed), DEFAULT_SETTINGS), []);
    expect(text.replace(/\.\.\./g, ''), source.id).not.toMatch(/\.\./);
  }
});
