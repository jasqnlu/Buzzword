// All-caps headlines are left alone (user decision, 2026-12-14): no rule reports anything
// inside a line whose letters are (almost) all uppercase. Mixed-case headlines and normal
// sentences with acronyms are still checked, and text after a caps line keeps exact offsets.

import { describe, expect, it } from 'vitest';
import { check, fixAll } from '../index';
import type { Settings } from '../index';
import { findCapsLineSpans, isCapsLine } from '../protect';

const SETTINGS: Array<Partial<Settings>> = [
  {},
  { percentStyle: 'symbol', fillerStyle: 'delete' },
  { percentStyle: 'word', fillerStyle: 'ellipsis' },
];

const offsetsHold = (text: string) => {
  for (const issue of check(text)) expect(issue.original).toBe(text.slice(issue.start, issue.end));
};

const CAPS_HEADLINES = [
  'SENIORS RALLY TOWARDS FINALS AT 6PM ON DECEMBER 5',
  'BUDGET CUT 50 PERCENT AFTER BOARD VOTE',
  'BHS GRAD MOVES TO RENO, NEV.',
  'BAND HEADS TO NASHVILLE, TN, FOR NATIONALS',
  'GAME MOVED TO OCTOBER 12 AT 7:30PM',
  'PANTHERS WIN 3-1 ON TUESDAY, DECEMBER 8',
  'TOWARDS A BETTER CAMPUS',
  'MEETING AT 6 p.m. TONIGHT FOR SENIORS AND JUNIORS',
  'BURLINGAME',
];

describe('All-caps headlines', () => {
  for (const settings of SETTINGS) {
    for (const line of CAPS_HEADLINES) {
      it(`untouched ${JSON.stringify(settings)}: ${line}`, () => {
        expect(check(line, { settings })).toEqual([]);
        expect(fixAll(line, { settings })).toBe(line);
      });
    }
  }

  it('the same headline in mixed case is still checked', () => {
    const ids = check('Seniors Rally Towards Finals At 6PM On December 5').map((i) => i.ruleId);
    expect(ids).toContain('ap.times');
    expect(ids).toContain('ap.month-abbrev');
    expect(ids).toContain('ap.toward');
  });

  it('a mixed-case headline still gets safe fixes', () => {
    expect(fixAll('Budget cut 50 percent after board vote')).toBe('Budget cut 50% after board vote');
  });
});

describe('Acronyms in normal sentences are still checked', () => {
  it.each([
    ['The PTA met at 6pm.', 'The PTA met at 6 p.m.'],
    ['NASA and the CSF club met October 5.', 'NASA and the CSF club met Oct. 5.'],
    ['The ASB budget grew 50 percent.', 'The ASB budget grew 50%.'],
    ['BHS students walked towards the gym.', 'BHS students walked toward the gym.'],
  ])('%s', (input, output) => {
    expect(fixAll(input)).toBe(output);
  });

  it('a short line with lowercase letters is not a caps line', () => {
    expect(isCapsLine('AT 6pm')).toBe(false);
    expect(isCapsLine('The PTA met.')).toBe(false);
    expect(isCapsLine('NASA and CSF')).toBe(false);
  });

  it('lines with no letters are not caps lines', () => {
    expect(isCapsLine('')).toBe(false);
    expect(isCapsLine('3-1')).toBe(false);
    expect(isCapsLine('A')).toBe(false);
  });
});

describe('Caps line followed by normal paragraphs', () => {
  const STORY = [
    'SENIORS RALLY TOWARDS FINALS AT 6PM ON DECEMBER 5',
    'BY MAYA BROOKS',
    'Seniors met at 6pm on December 5 to walk towards the gym, and turnout rose 50 percent.',
    'Senior Maya Brooks said the rally ran late. Brooks said it was worth it.',
  ].join('\n');

  it('the headline and byline get no hits; the body gets fixes at correct offsets', () => {
    const issues = check(STORY);
    const bodyStart = STORY.indexOf('Seniors met');
    for (const issue of issues) {
      expect(issue.start).toBeGreaterThanOrEqual(bodyStart);
      expect(issue.original).toBe(STORY.slice(issue.start, issue.end));
    }
    const ids = issues.filter((i) => i.safe).map((i) => i.ruleId);
    expect(ids).toEqual(expect.arrayContaining(['ap.times', 'ap.month-abbrev', 'ap.toward', 'ap.percent']));
  });

  it('fixAll changes only the body', () => {
    const [h, b] = STORY.split('\n');
    const out = fixAll(STORY).split('\n');
    expect(out[0]).toBe(h);
    expect(out[1]).toBe(b);
    expect(out[2]).toBe('Seniors met at 6 p.m. on Dec. 5 to walk toward the gym, and turnout rose 50%.');
  });

  it('offsets hold with \\r\\n line endings and several caps lines', () => {
    const text = 'NEWS\r\nGAME MOVED TO OCTOBER 12 AT 7:30PM\r\nThe game moved to October 12 at 7:30pm.\r\nTOWARDS A BETTER CAMPUS\r\nThey walked towards it.';
    offsetsHold(text);
    const fixed = fixAll(text);
    expect(fixed).toContain('GAME MOVED TO OCTOBER 12 AT 7:30PM');
    expect(fixed).toContain('TOWARDS A BETTER CAMPUS');
    expect(fixed).toContain('The game moved to Oct. 12 at 7:30 p.m.');
    expect(fixed).toContain('They walked toward it.');
  });

  it('findCapsLineSpans returns exact line spans', () => {
    const text = 'HEADLINE HERE\nBody text.\nANOTHER ONE';
    expect(findCapsLineSpans(text).map(([s, e]) => text.slice(s, e))).toEqual(['HEADLINE HERE', 'ANOTHER ONE']);
  });
});
