// Drag-the-honey placement logic (no DOM): which chip sits in which blank.

import type { Rng } from './questions/types';
import type { RoundQuestion } from './round';
import { shuffle } from './rng';

export interface Placement { blanks: Array<string | null>; tray: string[] }

export function startPlacement(chips: string[], blanks: number): Placement {
  return { blanks: Array.from({ length: blanks }, () => null), tray: [...chips] };
}

/** Put a chip in a blank. A chip already there goes back to the tray; a chip moved from another blank leaves it. */
export function place(p: Placement, chip: string, blank: number): Placement {
  const blanks = p.blanks.map((b) => (b === chip ? null : b));
  const tray = p.tray.filter((c) => c !== chip);
  const bumped = blanks[blank];
  if (bumped !== null) tray.push(bumped);
  blanks[blank] = chip;
  return { blanks, tray };
}

export function unplace(p: Placement, blank: number): Placement {
  const chip = p.blanks[blank];
  if (chip === null) return p;
  const blanks = [...p.blanks];
  blanks[blank] = null;
  return { blanks, tray: [...p.tray, chip] };
}

/** Each blank's answer plus one or two decoys from the wrong options, shuffled. */
export function dragChips(rq: RoundQuestion, rng: Rng): string[] {
  const answers = rq.question.slots.map((s) => s.answers[0]);
  const decoyPool = shuffle(rng, rq.question.slots.flatMap((s) => s.options)).filter((o) => !answers.includes(o));
  const decoys: string[] = [];
  for (const d of decoyPool) {
    if (!decoys.includes(d)) decoys.push(d);
    if (decoys.length === 2) break;
  }
  return shuffle(rng, [...new Set([...answers, ...decoys])]);
}
