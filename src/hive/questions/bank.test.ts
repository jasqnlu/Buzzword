// The question bank's self-check: the real rule engine must agree with every
// question, so the Hive can never teach something Buzzword would flag.

import { describe, expect, it } from 'vitest';
import { check } from '../../engine/engine';
import { DEFAULT_SETTINGS, type Settings } from '../../engine/types';
import { fillSentence, normalizeAnswer } from '../grade';
import { seededRng } from '../rng';
import { RULE_INFO } from '../../engine/engine';
import { BANK, sourcesFor } from './index';

const SETTINGS: Settings[] = [DEFAULT_SETTINGS, { ...DEFAULT_SETTINGS, percentStyle: 'symbol', fillerStyle: 'ellipsis' }];
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];

describe.each(BANK.map((s) => [s.id, s] as const))('%s', (_id, source) => {
  it.each(SETTINGS.flatMap((st) => SEEDS.map((seed) => [seed, st] as const)))('seed %i', (seed, settings) => {
    const q = source.make(seededRng(seed), settings);
    expect(q.slots.length).toBeGreaterThanOrEqual(1);
    expect(q.slots.length).toBeLessThanOrEqual(3);
    for (const slot of q.slots) expect(source.ruleIds).toContain(slot.ruleId);
    const wrong = fillSentence(q, q.slots.map((s) => s.wrong));
    const right = fillSentence(q, q.slots.map((s) => s.answers[0]));
    const flagsIn = (text: string, i: number, range: [number, number]) =>
      check(text, { settings }).some((iss) => iss.ruleId === q.slots[i].ruleId && iss.start < Math.max(range[1], range[0] + 1) && range[0] < iss.end);
    q.slots.forEach((slot, i) => {
      expect(flagsIn(wrong.text, i, wrong.ranges[i]), `wrong "${slot.wrong}" should break ${slot.ruleId} in: ${wrong.text}`).toBe(true);
      expect(flagsIn(right.text, i, right.ranges[i]), `answer "${slot.answers[0]}" should pass ${slot.ruleId} in: ${right.text}`).toBe(false);
      expect(slot.options.length, `${slot.ruleId} options`).toBeGreaterThanOrEqual(2);
      expect(new Set(slot.options).size, `${slot.ruleId} options are distinct`).toBe(slot.options.length);
      for (const opt of slot.options) {
        expect(slot.answers.map((a) => normalizeAnswer(a, a, slot.ruleId)), `option "${opt}" must not be an answer`).not.toContain(normalizeAnswer(opt, slot.answers[0], slot.ruleId));
        if (!source.unflaggableOptions) {
          const values = q.slots.map((s, j) => (j === i ? opt : s.answers[0]));
          const f = fillSentence(q, values);
          expect(flagsIn(f.text, i, f.ranges[i]), `option "${opt}" should break ${slot.ruleId} in: ${f.text}`).toBe(true);
        }
      }
    });
  });
});

it('has multi-slot questions for fill-the-blanks', () => {
  expect(BANK.some((s) => s.make(seededRng(1), DEFAULT_SETTINGS).slots.length >= 2)).toBe(true);
});

it('uses only made-up names', () => {
  const text = BANK.flatMap((s) => [1, 2, 3].map((n) => fillSentence(s.make(seededRng(n), DEFAULT_SETTINGS), []).text)).join(' ');
  for (const real of ['Kilponen', 'Kendall', 'Yamamoto', 'Gallagher', 'Lugerner', 'Elena Yu']) expect(text).not.toContain(real);
});

it('covers every rule the engine knows', () => {
  for (const id of Object.keys(RULE_INFO)) expect(sourcesFor(id).length, id).toBeGreaterThan(0);
});

it('has at least 5 distinct questions per rule', () => {
  for (const id of Object.keys(RULE_INFO)) {
    const seen = new Set(sourcesFor(id).flatMap((s) => Array.from({ length: 12 }, (_, n) =>
      fillSentence(s.make(seededRng(n + 1), DEFAULT_SETTINGS), []).text)));
    expect(seen.size, id).toBeGreaterThanOrEqual(5);
  }
});
