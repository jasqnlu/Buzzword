// Questions with two or three blanks, each testing its own rule.

import { pick } from '../rng';
import { apMonth, ordinal } from './dates';
import { pmTime } from './times';
import type { QuestionSource } from './types';
import { CLUBS, EVENTS, PLACES, int, question, slot } from './words';

const LONG = ['January', 'February', 'August', 'September', 'October', 'November', 'December'];

export const COMBO_SOURCES: QuestionSource[] = [
  {
    id: 'combo.date-time',
    ruleIds: ['ap.date-ordinal', 'ap.times'],
    make(rng) {
      const m = pick(rng, LONG);
      const d = int(rng, 1, 28);
      const { right, wrongs } = pmTime(rng);
      const shown = pick(rng, wrongs);
      return question(`combo.date-time:${m}${d}:${shown}`, [`The ${pick(rng, EVENTS)} is on `, 0, ' at ', 1, ` in ${pick(rng, PLACES)}.`], [
        slot('ap.date-ordinal', `${apMonth(m)} ${ordinal(d)}`, [`${apMonth(m)} ${d}`], [`${apMonth(m)} ${ordinal(d)}`, `${m} ${ordinal(d)}`]),
        slot('ap.times', shown, [right], [shown, ...wrongs.filter((w) => w !== shown)].slice(0, 3)),
      ]);
    },
  },
  {
    id: 'combo.money-more',
    ruleIds: ['house.more-than', 'ap.money'],
    make(rng) {
      const n = pick(rng, ['1,200', '500', '850', '2,000']);
      const club = pick(rng, CLUBS);
      return question(`combo.money-more:${n}`, [`The ${club} raised `, 0, ' ', 1, ` at the ${pick(rng, EVENTS)}.`], [
        slot('house.more-than', 'over', ['more than'], ['over', 'Over']),
        slot('ap.money', `${n} dollars`, [`$${n}`], [`${n} dollars`, `$${n} dollars`]),
      ]);
    },
  },
  {
    id: 'combo.month-percent',
    ruleIds: ['ap.month-year', 'ap.percent'],
    make(rng, settings) {
      const m = pick(rng, LONG);
      const y = int(rng, 2027, 2030);
      const n = int(rng, 30, 80);
      const symbol = settings.percentStyle === 'symbol';
      const right = symbol ? `${n}%` : `${n} percent`;
      const wrongs = symbol ? [`${n} percent`, `${n} per cent`] : [`${n}%`, `${n} per cent`];
      return question(`combo.month-percent:${m}${y}${n}`, ['By ', 0, ', about ', 1, ' of seniors had applied to college.'], [
        slot('ap.month-year', `${apMonth(m)} ${y}`, [`${m} ${y}`], [`${apMonth(m)} ${y}`, `${m}, ${y}`]),
        slot('ap.percent', wrongs[0], [right], wrongs),
      ]);
    },
  },
];
