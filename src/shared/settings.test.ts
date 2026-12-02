import { expect, it } from 'vitest';
import { readSettings, storedSettings } from './settings';

it('resets an old saved "percent" to the % default, and keeps the filler choice', () => {
  expect(readSettings({ percentStyle: 'word', fillerStyle: 'ellipsis' })).toEqual({ percentStyle: 'symbol', fillerStyle: 'ellipsis' });
});
it('keeps "percent" when someone chooses it from now on', () => {
  expect(readSettings(storedSettings({ percentStyle: 'word', fillerStyle: 'delete' })).percentStyle).toBe('word');
});
it('survives junk', () => {
  for (const raw of [undefined, null, 'x', [], { percentStyle: 7 }]) expect(readSettings(raw).percentStyle).toBe('symbol');
});
