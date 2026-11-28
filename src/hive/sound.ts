// Sound effects, made on the fly with the Web Audio API (no audio files).
// Quiet by default; each sound is under a second.

export type SoundName = 'correct' | 'wrong' | 'pickup' | 'drop' | 'streak' | 'fill' | 'full' | 'finish';

export interface Sounds {
  play(name: SoundName, step?: number): void;
  setEnabled(on: boolean): void;
  readonly enabled: boolean;
}

const VOLUME = 0.15;

interface Note {
  type: OscillatorType;
  from: number;          // Hz at the start
  to?: number;           // Hz at the end (a slide)
  at?: number;           // seconds after the start
  length: number;        // seconds
  gain?: number;         // relative loudness
}

// Each sound is a few notes. Sawtooth = buzzy bee; sine and triangle = chimes and plops.
function notesFor(name: SoundName, step = 0): Note[] {
  switch (name) {
    case 'correct': return [
      { type: 'sawtooth', from: 220, to: 440, length: 0.18, gain: 0.35 },
      { type: 'sine', from: 880, at: 0.16, length: 0.35 },
      { type: 'sine', from: 1320, at: 0.22, length: 0.3, gain: 0.5 },
    ];
    case 'wrong': return [{ type: 'triangle', from: 180, to: 110, length: 0.28 }];
    case 'pickup': return [{ type: 'sawtooth', from: 300, to: 360, length: 0.09, gain: 0.25 }];
    case 'drop': return [{ type: 'sine', from: 520, to: 220, length: 0.12 }];
    case 'streak': {
      const base = 660 * 2 ** (Math.min(step, 8) / 12);
      return [{ type: 'sine', from: base, length: 0.25 }, { type: 'sine', from: base * 1.5, at: 0.08, length: 0.3, gain: 0.6 }];
    }
    case 'fill': return [
      { type: 'sine', from: 140, to: 260, length: 0.14 },
      { type: 'sine', from: 160, to: 300, at: 0.15, length: 0.16 },
    ];
    case 'full': return [523, 659, 784, 1047].map((f, i) => ({ type: 'triangle' as const, from: f, at: i * 0.11, length: 0.22 }));
    case 'finish': return [
      { type: 'sine', from: 2093, length: 0.4, gain: 0.6 },
      { type: 'sine', from: 2637, at: 0.05, length: 0.35, gain: 0.4 },
    ];
  }
}

export function createSounds(
  enabled: boolean,
  makeContext: () => AudioContext = () => new AudioContext(),
  isHidden: () => boolean = () => typeof document !== 'undefined' && document.hidden,
): Sounds {
  let on = enabled;
  let ctx: AudioContext | null = null;
  let broken = false;

  function context(): AudioContext | null {
    if (ctx || broken) return ctx;
    try {
      ctx = makeContext(); // made after a click, so the browser lets it play
    } catch {
      broken = true;
    }
    return ctx;
  }

  function playNote(ac: AudioContext, n: Note) {
    const start = ac.currentTime + (n.at ?? 0);
    const end = start + n.length;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = n.type;
    osc.frequency.setValueAtTime(n.from, start);
    if (n.to) osc.frequency.exponentialRampToValueAtTime(n.to, end);
    const peak = VOLUME * (n.gain ?? 1);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    osc.connect(gain).connect(ac.destination);
    osc.start(start);
    osc.stop(end + 0.02);
  }

  return {
    get enabled() { return on; },
    setEnabled(v: boolean) { on = v; },
    play(name, step) {
      if (!on || isHidden()) return;
      const ac = context();
      if (!ac) return;
      try {
        if (ac.state === 'suspended') void ac.resume();
        for (const n of notesFor(name, step)) playNote(ac, n);
      } catch {
        // Sound is a bonus; never let it break the game.
      }
    },
  };
}
