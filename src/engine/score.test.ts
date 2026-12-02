import { describe, expect, it } from 'vitest';
import { check } from './index';
import { STORIES } from './fixtures/stories';
import { HELD_STORIES } from './fixtures/stories-held';
import { score } from './score';

const inline = (mistakes: Array<{ ruleId: string; phrase: string; nth?: number }>, text = 'Bring it at 3:00 PM. They won 28 to 14.') =>
  score([{ title: 'Inline', text, held: false, mistakes }], check);

describe('score', () => {
  it('lists an unmarked alert as wrong', () => {
    expect(inline([{ ruleId: 'ap.times', phrase: '3:00 PM' }])).toEqual({
      wrongAlerts: ['Inline: ap.scores "28 to 14"'], misses: [], wrongSuggestions: [],
    });
  });
  it('lists a marked phrase no rule flags as a miss', () => {
    const r = inline([{ ruleId: 'ap.times', phrase: '3:00 PM' }, { ruleId: 'ap.scores', phrase: '28 to 14' }, { ruleId: 'house.jv', phrase: 'Bring it' }]);
    expect(r).toEqual({ wrongAlerts: [], misses: ['Inline: house.jv "Bring it"'], wrongSuggestions: [] });
  });
  it('keeps unmarked suggestions apart from alerts', () => {
    expect(inline([{ ruleId: 'ap.scores', phrase: '28 to 14' }])).toEqual({
      wrongAlerts: [], misses: [], wrongSuggestions: ['Inline: ap.times "3:00 PM."'],
    });
  });
  it('uses the nth occurrence, and the first by default', () => {
    const text = 'She set a goal and a PR. Then she set a PR again.';
    expect(inline([{ ruleId: 'house.pr-sb', phrase: 'PR', nth: 2 }], text).wrongAlerts).toHaveLength(1);
    expect(inline([{ ruleId: 'house.pr-sb', phrase: 'PR' }, { ruleId: 'house.pr-sb', phrase: 'PR', nth: 2 }], text))
      .toEqual({ wrongAlerts: [], misses: [], wrongSuggestions: [] });
  });
  it('rejects a mark that isn’t in the story, without quoting it', () => {
    expect(() => inline([{ ruleId: 'house.jv', phrase: 'nowhere' }])).toThrow('Inline: mark 1 is not in the story');
  });
});

// BASELINE is the recorded "before" (2026-12-01, before the story map).
// NOW is the measured count after the story map, the name rules and the Dec. 1 accuracy fixes. Counts may go down, never up.
// Held stories are compared by count only, so a failure never shows their text.
const BASELINE = { all: { wrongAlerts: 20, misses: 48 }, held: { wrongAlerts: 11, misses: 26 } };
const NOW = { all: { wrongAlerts: 3, misses: 22 }, held: { wrongAlerts: 3, misses: 16 } };

describe('marked stories', () => {
  const ALL = [...STORIES, ...HELD_STORIES];
  const counts = (stories: typeof ALL) => {
    const r = score(stories, check);
    return { wrongAlerts: r.wrongAlerts.length, misses: r.misses.length, wrongSuggestions: r.wrongSuggestions.length };
  };
  it('are 12 stories of 150 to 300 words, half of them held', () => {
    expect(STORIES.filter((s) => !s.held).length).toBe(6);
    expect(HELD_STORIES.filter((s) => s.held).length).toBe(6);
    expect(ALL.length).toBe(12);
    expect(ALL.map((s) => s.text.split(/\s+/).length).filter((n) => n < 150 || n > 300)).toEqual([]);
  });
  it.each([['all', ALL], ['held', HELD_STORIES]] as const)('%s: no worse than NOW, and NOW beats the baseline', (name, stories) => {
    expect(NOW[name].wrongAlerts).toBeLessThan(BASELINE[name].wrongAlerts);
    expect(NOW[name].misses).toBeLessThan(BASELINE[name].misses);
    const now = counts([...stories]);
    expect(now.wrongAlerts).toBeLessThanOrEqual(NOW[name].wrongAlerts);
    expect(now.misses).toBeLessThanOrEqual(NOW[name].misses);
    expect(now.wrongSuggestions).toBe(0);
  });
});
