import { describe, expect, it } from 'vitest';
import { slotLabel, slotWord } from './play';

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
