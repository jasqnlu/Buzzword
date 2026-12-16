import { describe, expect, it } from 'vitest';
import { blankValue, slotLabel, slotWord } from './play';

describe('feedback labels', () => {
  it('rewrite questions say "Fix 1:", not "Blank 1:" (they have no blanks)', () => {
    expect(slotLabel('rewrite', 0, 2)).toBe('Fix 1: ');
    expect(slotLabel('rewrite', 1, 2)).toBe('Fix 2: ');
    expect(slotWord('rewrite')).toBe('Fix');
  });

  it('blank questions still say "Blank 1:", and one slot gets no label', () => {
    expect(slotLabel('blanks', 0, 2)).toBe('Blank 1: ');
    expect(slotLabel('drag', 1, 3)).toBe('Blank 2: ');
    expect(slotLabel('rewrite', 0, 1)).toBe('');
    expect(slotLabel('blanks', 0, 1)).toBe('');
  });
});

describe('typed blanks', () => {
  it('show the wrong text before Check', () => {
    expect(blankValue('Feb. 19th', undefined, false)).toBe('Feb. 19th');
    expect(blankValue('Feb. 19th', 'Feb. 19', false)).toBe('Feb. 19th');
  });

  it('keep what the student typed after Check, so the ✓ or ✕ sits next to their answer', () => {
    expect(blankValue('Feb. 19th', 'zzz typed', true)).toBe('zzz typed');
    expect(blankValue('Feb. 19th', '', true)).toBe('');
  });

  it('fall back to the wrong text if nothing was recorded for a blank', () => {
    expect(blankValue('Feb. 19th', undefined, true)).toBe('Feb. 19th');
  });
});
