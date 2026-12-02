// Whole-sentence answers: work out what was typed in each blank, so the normal grader can grade it.

import { normalizeAnswer } from './grade';
import type { Question } from './questions/types';

const tidy = (s: string) => normalizeAnswer(s, '.'); // keeps the sentence's period
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Each blank's typed text, or null if the rest of the sentence was changed. */
export function extractValues(q: Question, typed: string): string[] | null {
  const literal = (p: string) => escapeRe(p.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, ' '));
  const build = (blank: (slot: number) => string) =>
    new RegExp(`^${q.parts.map((p) => (typeof p === 'string' ? literal(p) : `(${blank(p)})`)).join('').trim()}$`);
  const forms = (list: string[]) => list.map((s) => escapeRe(tidy(s))).join('|');
  const text = tidy(typed);
  const right = build((i) => forms(q.slots[i].answers));
  // Known forms before the wildcard: next to another blank, a bare wildcard could split in the wrong place.
  const any = build((i) => `${forms([...q.slots[i].answers, q.slots[i].wrong])}|.*?`);
  // `${text}.` forgives a missing final period, including after an answer like "3 p.m."
  const m = right.exec(text) ?? right.exec(`${text}.`) ?? any.exec(text) ?? any.exec(`${text}.`);
  if (!m) return null;
  const order = q.parts.filter((p): p is number => typeof p === 'number');
  const values: string[] = [];
  order.forEach((slot, i) => { values[slot] = m[i + 1]; });
  return values;
}
