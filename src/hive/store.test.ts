import { expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../engine/types';
import { emptyState } from './game';
import { addFlags, loadHive, saveHive, type KeyValue } from './store';

const mem = (): KeyValue => {
  const m = new Map<string, unknown>();
  return { get: async (k) => m.get(k), set: async (k, v) => { m.set(k, v); } };
};

it('loads a fresh hive from empty storage with default settings', async () => {
  const r = await loadHive(mem(), ['ap.times']);
  expect(r).toEqual({ state: emptyState(), flagged: {}, settings: DEFAULT_SETTINGS });
});
it('addFlags accumulates and loadHive returns them', async () => {
  const kv = mem();
  await addFlags(kv, ['ap.times', 'ap.times'], 5);
  await addFlags(kv, ['ap.times'], 9);
  expect((await loadHive(kv, ['ap.times'])).flagged).toEqual({ 'ap.times': { lastFlagged: 9, count: 3 } });
});
it('survives junk in storage', async () => {
  const kv = mem();
  await kv.set('hive', 'garbage');
  await kv.set('hiveFlagged', [1, 2]);
  await kv.set('settings', { percentStyle: 'symbol' });
  const r = await loadHive(kv, ['ap.times']);
  expect(r.state).toEqual(emptyState());
  expect(r.flagged).toEqual({});
  expect(r.settings.percentStyle).toBe('symbol');
});
it('saves and reloads progress', async () => {
  const kv = mem();
  await saveHive(kv, { ...emptyState(), honey: 50, rules: { 'ap.times': { level: 2 } } });
  expect((await loadHive(kv, ['ap.times'])).state.honey).toBe(50);
});
it('addFlags survives junk too', async () => {
  const kv = mem();
  await kv.set('hiveFlagged', 'nope');
  await addFlags(kv, ['ap.times'], 3);
  expect((await loadHive(kv, ['ap.times'])).flagged).toEqual({ 'ap.times': { lastFlagged: 3, count: 1 } });
});

it('saving merges with what another tab saved, rule by rule (newest wins)', async () => {
  const kv = mem();
  await kv.set('hive', { ...emptyState(), honey: 100, streak: { days: 3, lastDay: '2026-12-02' },
    rules: { 'ap.times': { level: 2, updatedAt: 50 } } });
  const merged = await saveHive(kv, { ...emptyState(), honey: 80, streak: { days: 2, lastDay: '2026-12-01' },
    rules: { 'ap.times': { level: 1, updatedAt: 10 }, 'ap.money': { level: 1, updatedAt: 60 } } }, ['ap.times', 'ap.money']);
  expect(merged.rules).toEqual({ 'ap.times': { level: 2, updatedAt: 50 }, 'ap.money': { level: 1, updatedAt: 60 } });
  expect(merged.honey).toBe(100);
  expect(merged.streak).toEqual({ days: 3, lastDay: '2026-12-02' });
  expect(((await kv.get('hive')) as { rules: object }).rules).toEqual(merged.rules);
});
it('never overwrites progress it could not read', async () => {
  let wrote = false;
  const broken: KeyValue = { get: async () => { throw new Error('context invalidated'); }, set: async () => { wrote = true; } };
  await expect(saveHive(broken, emptyState(), ['ap.times'])).rejects.toThrow();
  expect(wrote).toBe(false);
});
