// The game setup next to the Start button: what kind of game, which question types, how long, and the clock.

import type { QuestionMode } from './questions/types';
import { ALL_MODES, DEFAULT_PREFS, ROUND_SIZES, type GamePrefs, type GameStyle } from './types';

const STYLES: Array<[GameStyle, string, string]> = [
  ['mix', '🐝 Mixed', 'One fix at a time. Your draft mistakes come first.'],
  ['swarm', '🎲 Random swarm', 'Random sentences with three or four fixes in each.'],
  ['story', '📰 Copy desk', 'Fix a whole story. Nothing is marked.'],
];
const MODES: Record<QuestionMode, string> = {
  pick: 'Pick a hex', drag: 'Drag and drop', type: 'Type it', blanks: 'Fill the blanks', rewrite: 'Errors not marked',
};

/** Question types that make sense for a kind of game. */
export function modesFor(style: GameStyle): QuestionMode[] {
  if (style === 'swarm') return ['drag', 'blanks', 'rewrite']; // several fixes at once
  return style === 'story' ? [] : ALL_MODES;
}

/** The question types a game will really use: never an empty list, except Copy desk. */
export function activeModes(prefs: GamePrefs): QuestionMode[] {
  const possible = modesFor(prefs.style);
  const chosen = possible.filter((m) => prefs.modes.includes(m));
  return chosen.length ? chosen : possible;
}

/** One click on a control. Turning off the last usable question type does nothing. */
export function changePrefs(prefs: GamePrefs, name: string, value: string): GamePrefs {
  if (name === 'style') return STYLES.some(([s]) => s === value) ? { ...prefs, style: value as GameStyle } : prefs;
  if (name === 'size') return ROUND_SIZES.some((n) => n === Number(value)) ? { ...prefs, size: Number(value) } : prefs;
  if (name === 'timed') return { ...prefs, timed: !prefs.timed };
  if (name === 'mode' && ALL_MODES.some((m) => m === value)) {
    const mode = value as QuestionMode;
    const active = activeModes(prefs);
    if (active.includes(mode)) {
      if (active.length === 1) return prefs;
      const hidden = prefs.modes.filter((m) => !modesFor(prefs.style).includes(m));
      return { ...prefs, modes: ALL_MODES.filter((m) => hidden.includes(m) || (m !== mode && active.includes(m))) };
    }
    return { ...prefs, modes: ALL_MODES.filter((m) => m === mode || prefs.modes.includes(m)) };
  }
  return prefs;
}

const pill = (type: 'radio' | 'checkbox', name: string, value: string, label: string, checked: boolean) =>
  `<label class="pill"><input type="${type}" name="${name}" value="${value}" ${checked ? 'checked' : ''}><span>${label}</span></label>`;

export function renderControls(prefs: GamePrefs = DEFAULT_PREFS): string {
  const active = activeModes(prefs);
  const modes = modesFor(prefs.style);
  const story = prefs.style === 'story';
  const about = STYLES.find(([s]) => s === prefs.style)![2];
  return `<section class="play-row setup" aria-label="Set up your next game">
    <fieldset class="setup-group"><legend>Game</legend>
      ${STYLES.map(([s, label]) => pill('radio', 'style', s, label, s === prefs.style)).join('')}
    </fieldset>
    ${story ? '' : `<fieldset class="setup-group"><legend>Question types</legend>
      ${modes.map((m) => pill('checkbox', 'mode', m, MODES[m], active.includes(m))).join('')}
    </fieldset>
    <fieldset class="setup-group"><legend>Length</legend>
      ${prefs.timed ? '' : ROUND_SIZES.map((n) => pill('radio', 'size', String(n), `${n} questions`, n === prefs.size)).join('')}
      ${pill('checkbox', 'timed', 'on', '⏱ 60-second deadline', prefs.timed)}
    </fieldset>`}
    <div class="setup-start">
      <button class="play" data-act="play">▶ Start ${story ? 'the story' : prefs.timed ? 'the clock' : 'the round'}</button>
      <span class="note" role="status">${about}</span>
    </div>
  </section>`;
}
