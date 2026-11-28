import { MONTH_WITH_DATE } from '../../engine/rules/helpers';
import { pick } from '../rng';
import type { QuestionSource, Rng } from './types';
import { EVENTS, PLACES, int, question, slot } from './words';

const LONG = ['January', 'February', 'August', 'September', 'October', 'November', 'December'];
const SHORT = ['March', 'April', 'June', 'July']; // May has no short form to get wrong
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export const ordinal = (d: number) => {
  if (d % 100 >= 11 && d % 100 <= 13) return `${d}th`;
  return `${d}${['th', 'st', 'nd', 'rd'][d % 10] ?? 'th'}`;
};
const three = (m: string) => m.slice(0, 3);
/** The AP form of a month next to a date: Nov., Sept., March. */
export const apMonth = (m: string) => MONTH_WITH_DATE[m];

/** A month and day in AP style, used by other sources that need a correct date. */
export function apDate(rng: Rng): string {
  return `${apMonth(pick(rng, [...LONG, ...SHORT]))} ${int(rng, 1, 28)}`;
}

const scene = (rng: Rng) => ({ event: pick(rng, EVENTS), place: pick(rng, PLACES) });

export const DATE_SOURCES: QuestionSource[] = [
  {
    id: 'dates.ordinal',
    ruleIds: ['ap.date-ordinal'],
    make(rng) {
      const m = pick(rng, [...LONG, ...SHORT]);
      const d = int(rng, 1, 28);
      const { event, place } = scene(rng);
      return question(`dates.ordinal:${m}${d}`, [`The ${event} is on `, 0, ` in ${place}.`], [
        slot('ap.date-ordinal', `${apMonth(m)} ${ordinal(d)}`, [`${apMonth(m)} ${d}`],
          [`${apMonth(m)} ${ordinal(d)}`, `${m} ${ordinal(d)}`, `${three(m)} ${ordinal(d)}`]),
      ]);
    },
  },
  {
    id: 'dates.abbrev',
    ruleIds: ['ap.month-abbrev'],
    make(rng) {
      const m = pick(rng, LONG);
      const d = int(rng, 1, 28);
      const { event, place } = scene(rng);
      return question(`dates.abbrev:${m}${d}`, [`Sign-ups for the ${event} close `, 0, ` in ${place}.`], [
        slot('ap.month-abbrev', `${m} ${d}`, [`${apMonth(m)} ${d}`], [`${m} ${d}`, `${three(m)} ${d}`]),
      ]);
    },
  },
  {
    id: 'dates.spelled',
    ruleIds: ['ap.month-spelled'],
    make(rng) {
      const m = pick(rng, SHORT);
      const d = int(rng, 1, 28);
      const { event } = scene(rng);
      return question(`dates.spelled:${m}${d}`, [`The spring ${event} will be held `, 0, ' after school.'], [
        slot('ap.month-spelled', `${three(m)}. ${d}`, [`${m} ${d}`], [`${three(m)}. ${d}`, `${three(m)} ${d}`]),
      ]);
    },
  },
  {
    id: 'dates.month-year',
    ruleIds: ['ap.month-year'],
    make(rng) {
      const m = pick(rng, LONG);
      const y = int(rng, 2027, 2031);
      return question(`dates.month-year:${m}${y}`, ['The new science building is set to open in ', 0, ', the district said.'], [
        slot('ap.month-year', `${apMonth(m)} ${y}`, [`${m} ${y}`], [`${apMonth(m)} ${y}`, `${m}, ${y}`]),
      ]);
    },
  },
  {
    id: 'dates.weekday',
    ruleIds: ['house.weekday-with-date'],
    make(rng) {
      const m = pick(rng, [...LONG, ...SHORT]);
      const d = int(rng, 1, 28);
      const w = pick(rng, WEEKDAYS);
      const { event, place } = scene(rng);
      return question(`dates.weekday:${w}${m}${d}`, [`The ${event} moved to `, 0, ` in ${place}.`], [
        slot('house.weekday-with-date', `${w}, ${apMonth(m)} ${d}`, [`${apMonth(m)} ${d}`],
          [`${w}, ${apMonth(m)} ${d}`, `${w} ${apMonth(m)} ${d}`]),
      ]);
    },
  },
];
