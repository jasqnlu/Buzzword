// Grading answers. Typed answers are compared to the accepted answers first; if
// they don't match, the real rule engine explains what's still wrong.

import { check } from '../engine/engine';
import type { Settings } from '../engine/types';
import type { Question } from './questions/types';

/** Rules where the spaces are the point, so extra spaces aren't forgiven. */
const SPACING_RULES = new Set(['house.one-space']);

/** Forgive spacing, curly quotes and a sentence period the answer doesn't have. Case still matters. */
export function normalizeAnswer(typed: string, expected: string, ruleId?: string): string {
  let s = typed
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'");
  s = ruleId && SPACING_RULES.has(ruleId) ? s.trim() : s.replace(/\s+/g, ' ').trim();
  if (s.endsWith('.') && !expected.trim().endsWith('.')) s = s.slice(0, -1).trimEnd();
  return s;
}

/** The sentence with each slot filled (missing values get the slot's answer), and where each slot sits. */
export function fillSentence(q: Question, values: string[]): { text: string; ranges: Array<[number, number]> } {
  let text = '';
  const ranges: Array<[number, number]> = [];
  for (const part of q.parts) {
    if (typeof part === 'string') {
      text += part;
      continue;
    }
    const value = values[part] ?? q.slots[part].answers[0];
    ranges[part] = [text.length, text.length + value.length];
    text += value;
  }
  return { text, ranges };
}

export interface SlotResult {
  correct: boolean;
  /** The answer to show when it's wrong. */
  expected: string;
  /** The rule's hint when the engine still sees the mistake. */
  hint?: string;
}

export function gradeSlot(q: Question, slot: number, value: string, settings: Settings): SlotResult {
  const s = q.slots[slot];
  const expected = s.answers[0];
  if (s.answers.some((a) => normalizeAnswer(value, a, s.ruleId) === normalizeAnswer(a, a, s.ruleId))) return { correct: true, expected };

  const values = q.slots.map((other, i) => (i === slot ? value.trim() : other.answers[0]));
  const { text, ranges } = fillSentence(q, values);
  const [start, end] = ranges[slot];
  const issue = check(text, { settings }).find((i) => i.ruleId === s.ruleId && i.start < Math.max(end, start + 1) && start < i.end);
  if (issue) return { correct: false, expected, hint: issue.hint ?? issue.reason };
  return { correct: false, expected };
}
