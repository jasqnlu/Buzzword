import { expect, it } from 'vitest';
import { activeModes, changePrefs, renderControls } from './controls';
import { emptyState, sanitizeState } from './game';
import { DEFAULT_PREFS } from './types';

it('turns question types on and off, but never the last one', () => {
  let p = DEFAULT_PREFS;
  for (const m of ['pick', 'drag', 'blanks', 'rewrite']) p = changePrefs(p, 'mode', m);
  expect(activeModes(p)).toEqual(['type']);
  expect(changePrefs(p, 'mode', 'type')).toBe(p);
  expect(activeModes(changePrefs(p, 'mode', 'drag'))).toEqual(['drag', 'type']);
});
it('swarm only offers types with several fixes, and keeps the other choices for later', () => {
  let p = changePrefs({ ...DEFAULT_PREFS, modes: ['type'] }, 'style', 'swarm');
  expect(activeModes(p)).toEqual(['drag', 'blanks', 'rewrite']);
  p = changePrefs(p, 'mode', 'drag');
  expect(activeModes(p)).toEqual(['blanks', 'rewrite']);
  expect(activeModes(changePrefs(p, 'style', 'mix'))).toContain('type');
});
it('ignores values that aren’t real choices', () => {
  expect(changePrefs(DEFAULT_PREFS, 'size', '999')).toEqual(DEFAULT_PREFS);
  expect(changePrefs(DEFAULT_PREFS, 'style', 'nope')).toEqual(DEFAULT_PREFS);
});
it('shows the choices beside the Start button', () => {
  const html = renderControls({ ...DEFAULT_PREFS, timed: true });
  expect(html).toContain('data-act="play"');
  expect(html).toContain('Drag and drop');
  expect(html).toContain('Start the clock');
  expect(renderControls({ ...DEFAULT_PREFS, style: 'story' })).not.toContain('Drag and drop');
});
it('saved choices survive, and bad ones fall back', () => {
  const prefs = { style: 'swarm', modes: ['rewrite'], timed: true, size: 10 };
  expect(sanitizeState({ ...emptyState(), prefs }, []).prefs).toEqual(prefs);
  expect(sanitizeState({ ...emptyState(), prefs: { modes: 'x', size: -1 } }, []).prefs).toEqual(DEFAULT_PREFS);
});
