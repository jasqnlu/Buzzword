import { pick } from '../rng';
import type { QuestionSource, Rng } from './types';
import { CLUBS, EVENTS, capitalize, int, numberWords, question, slot } from './words';

const amount = (rng: Rng) => pick(rng, [5, 10, 12, 15, 20, 25, 40, 50, 75, 120, 350]);

export const NUMBER_SOURCES: QuestionSource[] = [
  {
    id: 'numbers.dollars',
    ruleIds: ['ap.money'],
    make(rng) {
      const n = amount(rng);
      const event = pick(rng, EVENTS);
      return question(`numbers.dollars:${n}`, [`Tickets for the ${event} cost `, 0, ' each.'], [
        slot('ap.money', `${n} dollars`, [`$${n}`], [`${n} dollars`, `$${n} dollars`]),
      ]);
    },
  },
  {
    id: 'numbers.zero-cents',
    ruleIds: ['ap.money'],
    make(rng) {
      const n = amount(rng);
      const event = pick(rng, EVENTS);
      return question(`numbers.zero-cents:${n}`, [`Tickets for the ${event} cost `, 0, ' at the door.'], [
        slot('ap.money', `$${n}.00`, [`$${n}`], [`$${n}.00`, `${n} dollars`, `$${n}.00 dollars`]),
      ]);
    },
  },
  {
    id: 'numbers.cents',
    ruleIds: ['ap.money'],
    make(rng) {
      const c = pick(rng, [25, 50, 75, 60, 95]);
      return question(`numbers.cents:${c}`, ['Cookies at the bake sale sold for ', 0, ' apiece.'], [
        slot('ap.money', `$.${c}`, [`${c} cents`], [`$.${c}`, `$0.${c}`]),
      ]);
    },
  },
  {
    id: 'numbers.percent',
    ruleIds: ['ap.percent'],
    make(rng, settings) {
      const n = int(rng, 12, 88);
      const symbol = settings.percentStyle === 'symbol';
      const right = symbol ? `${n}%` : `${n} percent`;
      const wrongs = symbol ? [`${n} percent`, `${n} per cent`] : [`${n}%`, `${n} %`, `${n} per cent`];
      const shown = pick(rng, wrongs);
      return question(`numbers.percent:${n}:${settings.percentStyle}`, ['A survey found that about ', 0, ' of students walk to school.'], [
        slot('ap.percent', shown, [right], [shown, ...wrongs.filter((w) => w !== shown)]),
      ]);
    },
  },
  {
    id: 'numbers.more-than',
    ruleIds: ['house.more-than'],
    make(rng) {
      const n = pick(rng, [30, 40, 50, 120, 200, 300]);
      const club = pick(rng, CLUBS);
      return question(`numbers.more-than:${n}`, [`The ${club} signed up `, 0, ' new members this fall.'], [
        slot('house.more-than', `over ${n}`, [`more than ${n}`], [`over ${n}`, `well over ${n}`]),
      ]);
    },
  },
  {
    id: 'numbers.decades',
    ruleIds: ['house.decades'],
    make(rng) {
      const decade = pick(rng, [1960, 1970, 1980, 1990, 2000]);
      const short = rng() < 0.5;
      const right = short ? `’${String(decade).slice(2)}s` : `${decade}s`;
      const wrong = short ? `’${String(decade).slice(2)}’s` : `${decade}’s`;
      return question(`numbers.decades:${decade}${short}`, ['The theme for spirit week is the ', 0, ', with costumes every day.'], [
        slot('house.decades', wrong, [right, right.replace('’', "'")], [wrong, wrong.replace(/’/g, "'")]),
      ]);
    },
  },
  {
    id: 'numbers.start',
    ruleIds: ['house.numeral-start'],
    make(rng) {
      const n = int(rng, 21, 99);
      const words = capitalize(numberWords(n));
      const club = pick(rng, CLUBS);
      return question(`numbers.start:${n}`, [0, ` students joined the ${club} this year.`], [
        slot('house.numeral-start', `${n}`, [words], [`${n}`, `${n}.`]),
      ]);
    },
  },
];
