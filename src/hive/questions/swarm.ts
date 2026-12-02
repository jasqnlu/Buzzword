// Random swarm: one sentence with three or four different fixes. Clauses are picked at random and
// always read in this order, so almost every sentence is new.

import type { Settings } from '../../engine/types';
import { pick, shuffle } from '../rng';
import { apMonth, ordinal } from './dates';
import { pmTime } from './times';
import type { Question, Rng, Slot } from './types';
import { CLUBS, EVENTS, int, numberWords, question, slot } from './words';

const MONTHS = ['January', 'February', 'August', 'September', 'October', 'November', 'December'];
type Clause = (rng: Rng, settings: Settings) => { before: string; slot: Slot; after: string };

const CLAUSES: Clause[] = [
  (rng) => {
    const m = pick(rng, MONTHS);
    const d = int(rng, 1, 28);
    const right = `${apMonth(m)} ${d}`;
    return { before: ' on ', after: '', slot: slot('ap.date-ordinal', `${apMonth(m)} ${ordinal(d)}`, [right], [`${apMonth(m)} ${ordinal(d)}`, `${m} ${ordinal(d)}`]) };
  },
  (rng) => {
    const { right, wrongs } = pmTime(rng);
    const shown = pick(rng, wrongs);
    return { before: ' at ', after: '', slot: slot('ap.times', shown, [right], [shown, ...wrongs].slice(0, 3)) };
  },
  (rng) => {
    const n = int(rng, 2, 9);
    return { before: ' with ', after: ' judges', slot: slot('ap.small-numbers', `${n}`, [numberWords(n)], [`${n}`, `0${n}`]) };
  },
  (rng) => {
    const n = pick(rng, [30, 40, 60, 120, 200]);
    return { before: ' for ', after: ' guests', slot: slot('house.more-than', `over ${n}`, [`more than ${n}`], [`over ${n}`, `well over ${n}`]) };
  },
  (rng) => {
    const n = pick(rng, [5, 10, 12, 15, 20]);
    return { before: ' with tickets at ', after: ' each', slot: slot('ap.money', `${n} dollars`, [`$${n}`], [`${n} dollars`, `$${n} dollars`]) };
  },
  (rng) => {
    const w = pick(rng, ['child', 'day']);
    return { before: ' and free ', after: '', slot: slot('ap.childcare', `${w} care`, [`${w}care`], [`${w} care`, `${w}-care`]) };
  },
  (rng, settings) => {
    const p = int(rng, 20, 80);
    const symbol = settings.percentStyle === 'symbol';
    const [right, wrong] = symbol ? [`${p}%`, `${p} percent`] : [`${p} percent`, `${p}%`];
    return { before: ' after about ', after: ' of students voted for it', slot: slot('ap.percent', wrong, [right], [wrong, `${p} per cent`]) };
  },
  () => ({ before: ' on the school ', after: '', slot: slot('house.website', 'web site', ['website'], ['web site', 'Web site']) }),
];

export function swarmQuestion(rng: Rng, settings: Settings): Question {
  const count = rng() < 0.5 ? 3 : 4;
  const chosen = new Set(shuffle(rng, CLAUSES.map((_, i) => i)).slice(0, count));
  const parts: Array<string | number> = [];
  const slots: Slot[] = [];
  let text = `The ${pick(rng, CLUBS)} announced its ${pick(rng, EVENTS)}`;
  CLAUSES.forEach((make, i) => {
    if (!chosen.has(i)) return;
    const c = make(rng, settings);
    parts.push(text + c.before, slots.length);
    slots.push(c.slot);
    text = c.after;
  });
  parts.push(`${text}.`);
  return question(`swarm:${slots.map((s) => s.wrong).join('|')}`, parts, slots);
}
