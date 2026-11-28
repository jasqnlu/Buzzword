import { pick } from '../rng';
import type { QuestionSource, Rng } from './types';
import { EVENTS, PLACES, int, question, slot } from './words';

/** An afternoon or evening time in AP style, plus wrong ways to write it. */
export function pmTime(rng: Rng): { right: string; wrongs: string[] } {
  const h = int(rng, 1, 9);
  const mm = pick(rng, ['', '', '30', '15', '45']);
  const right = mm ? `${h}:${mm} p.m.` : `${h} p.m.`;
  const wrongs = mm
    ? [`${h}:${mm} pm`, `${h}:${mm}PM`, `${h}:${mm} P.M.`]
    : [`${h}:00 pm`, `${h}pm`, `${h} PM`, `${h}:00 p.m.`];
  return { right, wrongs };
}

export const TIME_SOURCES: QuestionSource[] = [
  {
    id: 'times.ampm',
    ruleIds: ['ap.times'],
    make(rng) {
      const { right, wrongs } = pmTime(rng);
      const event = pick(rng, EVENTS);
      const place = pick(rng, PLACES);
      const shown = pick(rng, wrongs);
      return question(`times.ampm:${shown}`, [`The ${event} starts at `, 0, ` in ${place}.`], [
        slot('ap.times', shown, [right], [shown, ...wrongs.filter((w) => w !== shown)].slice(0, 3)),
      ]);
    },
  },
  {
    id: 'times.noon',
    ruleIds: ['house.noon-midnight'],
    make(rng) {
      const noon = rng() < 0.6;
      const word = noon ? 'noon' : 'midnight';
      const wrongs = noon ? ['12 p.m.', '12 noon', '12:00 PM'] : ['12 a.m.', '12 midnight', '12:00 AM'];
      const shown = pick(rng, wrongs);
      const lead = noon ? `The ${pick(rng, EVENTS)} ends at ` : 'The online ticket sale for prom closes at ';
      return question(`times.noon:${shown}`, [lead, 0, ' on the last day.'], [
        slot('house.noon-midnight', shown, [word], [shown, ...wrongs.filter((w) => w !== shown)]),
      ]);
    },
  },
  {
    id: 'times.no-ampm',
    ruleIds: ['ap.time-no-ampm'],
    make(rng) {
      const morning = rng() < 0.5;
      const h = morning ? int(rng, 7, 9) : int(rng, 3, 8);
      const mm = pick(rng, ['15', '30', '45']);
      const half = morning ? 'a.m.' : 'p.m.';
      const context = morning ? 'before first period' : 'after school';
      const event = pick(rng, EVENTS);
      return question(`times.no-ampm:${h}${mm}${half}`, [`The ${event} starts at `, 0, `, ${context}.`], [
        slot('ap.time-no-ampm', `${h}:${mm}`, [`${h}:${mm} ${half}`],
          [`${h}:${mm}`, `${h}:${mm} in the ${morning ? 'morning' : 'evening'}`]),
      ]);
    },
  },
  {
    id: 'times.redundant',
    ruleIds: ['ap.time-redundant'],
    make(rng) {
      const h = int(rng, 5, 9);
      const event = pick(rng, EVENTS);
      return question(`times.redundant:${h}`, ['Doors open at ', 0, ` for the ${event}.`], [
        slot('ap.time-redundant', `${h} p.m. tonight`, [`${h} p.m.`], [`${h} p.m. tonight`, `${h} p.m. in the evening`, `${h} p.m. at night`]),
      ]);
    },
  },
];
