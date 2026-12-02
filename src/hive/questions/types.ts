import type { Settings } from '../../engine/types';

/** A random number source in [0, 1). Seeded in tests so questions repeat. */
export type Rng = () => number;

/** One blank in a sentence. `wrong` is what a careless draft says; `answers[0]` is shown as the fix. */
export interface Slot {
  ruleId: string;
  wrong: string;
  answers: string[];
  /** At least two wrong choices, used as answer hexes or drag decoys. */
  options: string[];
}

/** Text pieces and slot indexes, in order: ['The rally is on ', 0, ' at ', 1, '.'] */
export interface Question {
  id: string;
  parts: Array<string | number>;
  slots: Slot[];
}

export interface QuestionSource {
  id: string;
  /** Every rule any of its slots can test. */
  ruleIds: string[];
  make(rng: Rng, settings: Settings): Question;
  /** Set when some wrong options are wrong for a reason the engine can't flag (say why in a comment). */
  unflaggableOptions?: boolean;
}

/** How a question is asked: pick a hex, drag chips into blanks, type one fix, fill several blanks, or retype the whole sentence with nothing marked. */
export type QuestionMode = 'pick' | 'drag' | 'type' | 'blanks' | 'rewrite';
