import { describe, expect, it } from 'vitest';
import { isQuestionHint, toCard } from './types';

describe('isQuestionHint', () => {
  it('marks hints that ask the writer, so the card looks like a question and not a fix', () => {
    expect(isQuestionHint('Is 30 an amount here? If so, use “more than” instead of “over.”')).toBe(true);
    expect(isQuestionHint('Does this need an Oxford comma? If it’s a list, add a comma after “eggs.”')).toBe(true);
    expect(isQuestionHint('Add a.m. or p.m.')).toBe(false);
    expect(isQuestionHint('Use the full name the first time: Sam Ortega')).toBe(false);
    expect(isQuestionHint('Is this')).toBe(false);
    expect(isQuestionHint(undefined)).toBe(false);
  });
});

describe('toCard question look', () => {
  const base = {
    ruleId: 'house.fillers', pack: 'house', category: 'Quotes', title: 'Filler words', safe: false,
    reason: 'r', why: 'w', start: 10, end: 15, original: ', um,', inQuote: true,
    hint: 'Does a comma belong here? If not, delete “um.”',
  } as const;
  const text = '“Honestly, um, we didn’t,” Lee said.';

  it('keeps the fix look when the card has a fix, even if its hint asks', () => {
    expect(toCard({ ...base, replacement: ',' }, text, 'flag').ask).toBeUndefined();
  });

  it('uses the question look when the card has no fix', () => {
    expect(toCard({ ...base, replacement: null }, text, 'flag').ask).toBe(true);
  });
});
