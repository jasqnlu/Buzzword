import { expect, it } from 'vitest';
import { check } from './index';
import { JAZZ_DRAFT } from './fixtures/jazz';

// A real draft: every flag here was checked by hand. A new flag means either a
// real catch (add it) or a false alarm (fix the rule).
it('jazz draft: finds the real issues and nothing else', () => {
  const found = check(JAZZ_DRAFT).map((i) => `${i.ruleId} | ${i.original} -> ${i.replacement ?? '(flag)'}`);
  expect(found).toEqual([
    'ap.serial-comma | non-competitive, -> non-competitive',
    'ap.time-no-ampm | 8:30 -> (flag)',
    'ap.times | 6pm. -> 6 p.m.',
    'ap.serial-comma | Curveball, -> Curveball',
    'house.group-it | their -> its',
    'house.more-than | over  -> more than ',
    'ap.ellipsis | … ->  ... ',
    'ap.job-titles | Host -> host',
    'house.school-name | Burlingame High School -> Burlingame',
    'ap.ellipsis | … ->  ... ',
    'ap.small-numbers | 3 -> three',
    'ap.ellipsis | … ->  ... ',
  ]);
});
