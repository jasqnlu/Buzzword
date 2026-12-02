import { expect, it } from 'vitest';
import { QUIZ_INFO } from '../engine/engine';
import { DEFAULT_SETTINGS } from '../engine/types';
import { dragChips, place, startPlacement, unplace } from './drag';
import { emptyState } from './game';
import { seededRng } from './rng';
import { buildRound } from './round';

it('places, swaps back to tray, and unplaces', () => {
  let p = startPlacement(['Nov. 5', '3 p.m.', 'Nov 5'], 2);
  p = place(p, 'Nov 5', 0);
  p = place(p, 'Nov. 5', 0);
  expect(p.blanks).toEqual(['Nov. 5', null]);
  expect(p.tray).toContain('Nov 5');
  p = unplace(p, 0);
  expect(p.blanks).toEqual([null, null]);
  expect(p.tray).toHaveLength(3);
});
it('moving a chip from one blank to another empties the first', () => {
  let p = startPlacement(['a', 'b'], 2);
  p = place(p, 'a', 0);
  p = place(p, 'a', 1);
  expect(p.blanks).toEqual([null, 'a']);
  expect(p.tray).toEqual(['b']);
});
it('drag chips include every answer and at least one decoy', () => {
  for (let seed = 1; seed < 15; seed++) {
    const rq = buildRound({ state: emptyState(), flagged: {}, ruleIds: Object.keys(QUIZ_INFO), rng: seededRng(seed), settings: DEFAULT_SETTINGS })
      .find((q) => q.mode === 'drag')!;
    const chips = dragChips(rq, seededRng(1));
    for (const s of rq.question.slots) expect(chips).toContain(s.answers[0]);
    expect(chips.length).toBeGreaterThan(rq.question.slots.length);
    expect(new Set(chips).size).toBe(chips.length);
  }
});
