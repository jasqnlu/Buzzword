import { expect, it } from 'vitest';
import { createSounds } from './sound';

function fakeCtx() {
  const made: string[] = [];
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const node = (): Record<string, unknown> => ({ connect: () => node(), disconnect() {}, start() {}, stop() {}, type: '', frequency: param(), gain: param() });
  const ctx = {
    currentTime: 0, destination: {}, state: 'running',
    createOscillator: () => { made.push('osc'); return node(); },
    createGain: () => node(),
    resume: async () => {},
  };
  return { ctx: ctx as unknown as AudioContext, made };
}

it.each(['correct', 'wrong', 'pickup', 'drop', 'streak', 'fill', 'full', 'finish'] as const)('%s makes sound', (name) => {
  const f = fakeCtx();
  createSounds(true, () => f.ctx, () => false).play(name, 2);
  expect(f.made.length).toBeGreaterThan(0);
});

it('is silent when muted or hidden, and creates no context until played', () => {
  let created = 0;
  const f = fakeCtx();
  const make = () => { created++; return f.ctx; };
  const s = createSounds(false, make, () => false);
  s.play('correct');
  expect(created).toBe(0);
  createSounds(true, make, () => true).play('correct');
  expect(f.made).toHaveLength(0);
});

it('can be turned on and off', () => {
  const f = fakeCtx();
  const s = createSounds(false, () => f.ctx, () => false);
  s.setEnabled(true);
  expect(s.enabled).toBe(true);
  s.play('drop');
  expect(f.made.length).toBeGreaterThan(0);
});

it('never throws when audio is unavailable', () => {
  const s = createSounds(true, () => { throw new Error('no audio'); }, () => false);
  expect(() => s.play('correct')).not.toThrow();
});
