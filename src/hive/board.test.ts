import { expect, it } from 'vitest';
import { QUIZ_INFO } from '../engine/engine';
import { CATEGORY_ORDER, boardView, renderBoard } from './board';
import { emptyState } from './game';

it('draws one cell per rule, grouped in category order', () => {
  const v = boardView(emptyState(), {});
  expect(v.cells).toHaveLength(Object.keys(QUIZ_INFO).length);
  const order = v.cells.map((c) => CATEGORY_ORDER.indexOf(c.category));
  expect(order.every((n) => n >= 0)).toBe(true);
  expect(order).toEqual([...order].sort((a, b) => a - b));
});
it('labels cells for screen readers with level and glow', () => {
  const html = renderBoard(boardView({ ...emptyState(), rules: { 'ap.times': { level: 1 } } }, { 'ap.times': { lastFlagged: 1, count: 1 } }));
  expect(html).toContain('data-rule="ap.times"');
  expect(html).toContain('aria-label="Time of day: 1 of 3 full, flagged in your drafts"');
});
it('says empty and full plainly', () => {
  const html = renderBoard(boardView({ ...emptyState(), rules: { 'ap.ok': { level: 3 } } }, {}));
  expect(html).toContain('aria-label="OK: known by heart"');
  expect(html).toContain('aria-label="Toward: empty"');
});
it('shows the jar count, streak and honey', () => {
  const html = renderBoard({ cells: [], mastered: 12, total: 48, streakDays: 4, honey: 230, sound: true });
  expect(html).toContain('12/48');
  expect(html).toContain('4-day streak');
  expect(html).toContain('230');
});
it('escapes rule titles', () => {
  const html = renderBoard({ cells: [{ ruleId: 'x', title: '<b>', category: 'Dates', level: 0, glowing: false }], mastered: 0, total: 1, streakDays: 0, honey: 0, sound: false });
  expect(html).not.toContain('<b>');
  expect(html).toContain('🔇');
});
it('puts the game setup, with a start button, above the first cell', () => {
  const html = renderBoard(boardView(emptyState(), {}));
  const start = html.search(/<button[^>]*data-act="play"/);
  expect(start).toBeGreaterThan(-1);
  expect(start).toBeLessThan(html.indexOf('class="cell '));
});
