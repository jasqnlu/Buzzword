// Shared pieces for building questions. Every name here is made up.
// Avoid anything another rule would flag (Burlingame High School, "over 20",
// times without a.m./p.m., Mr./Mrs., "says"...) so each question tests one thing.

import { pick } from '../rng';
import type { Question, Rng, Slot } from './types';

export const FIRST = ['Sam', 'Maya', 'Dana', 'Jordan', 'Theo', 'Priya', 'Leo', 'Ava', 'Mateo', 'Nina', 'Kai', 'Rosa', 'Eli', 'Lena', 'Omar', 'Tess'];
export const LAST = ['Ortega', 'Brooks', 'Whitfield', 'Lee', 'Park', 'Nguyen', 'Alvarez', 'Chen', 'Rossi', 'Patel', 'Kim', 'Moreno', 'Hale', 'Sato', 'Reyes', 'Ward'];
export const GRADES = ['freshman', 'sophomore', 'junior', 'senior'];
export const EVENTS = ['bake sale', 'club fair', 'spirit rally', 'jazz night', 'blood drive', 'college night', 'robotics showcase', 'art walk', 'canned food drive', 'talent show'];
export const PLACES = ['the quad', 'the library', 'the theater', 'the main gym', 'the cafeteria', 'the courtyard'];
export const CLUBS = ['robotics team', 'Key Club', 'drama club', 'debate team', 'green team', 'chess club', 'yearbook staff', 'jazz band'];
export const SPORTS = ['soccer', 'basketball', 'volleyball', 'water polo', 'tennis', 'lacrosse'];

export const person = (rng: Rng) => `${pick(rng, FIRST)} ${pick(rng, LAST)}`;
export const lastName = (rng: Rng) => pick(rng, LAST);
export const int = (rng: Rng, lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1));

/** A slot whose options are distinct and never equal to an answer. */
export function slot(ruleId: string, wrong: string, answers: string[], options: string[]): Slot {
  const seen = new Set(answers);
  const clean: string[] = [];
  for (const o of options) {
    if (!seen.has(o)) clean.push(o);
    seen.add(o);
  }
  return { ruleId, wrong, answers, options: clean };
}

export function question(id: string, parts: Array<string | number>, slots: Slot[]): Question {
  return { id, parts, slots };
}

const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
  'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

/** 1–99 in words: 25 -> "twenty-five". */
export function numberWords(n: number): string {
  if (n < 20) return ONES[n];
  return TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : '');
}

export const capitalize = (s: string) => s[0].toUpperCase() + s.slice(1);
