import { expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../engine/types';
import { longestWord } from './fit';
import { BANK } from './questions';
import { seededRng } from './rng';

it('measures the longest run that cannot wrap', () => {
  expect(longestWord('late.  Volunteers')).toBe(10);
  expect(longestWord('environmentally-friendly')).toBe(15);
});

// The big hexagon fits about 16 letters before the text shrinks a lot.
it('has no answer too long for a hexagon', () => {
  const long = new Set<string>();
  for (const src of BANK) for (let seed = 1; seed < 60; seed++) {
    for (const s of src.make(seededRng(seed), DEFAULT_SETTINGS).slots) for (const o of [s.answers[0], ...s.options]) if (longestWord(o) > 17) long.add(o);
  }
  expect([...long]).toEqual([]);
});
