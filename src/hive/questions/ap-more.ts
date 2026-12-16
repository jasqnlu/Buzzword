// Questions for the rules in src/engine/rules/ap-more.ts.

import { pick } from '../rng';
import type { QuestionSource, Rng } from './types';
import { CLUBS, EVENTS, PLACES, capitalize, int, numberWords, person, question, slot } from './words';

const THINGS = ['new members', 'volunteers', 'judges', 'teachers', 'speakers'];
const LISTS: Array<[string, string, string]> = [
  ['pizza', 'salad', 'cookies'], ['pens', 'paper', 'markers'], ['juniors', 'seniors', 'parents'],
  ['music', 'dancing', 'games'], ['soccer', 'tennis', 'lacrosse'], ['drums', 'guitar', 'piano'], ['posters', 'stickers', 'buttons'],
];
const SPELL: Array<[before: string, wrong: string, right: string, others: string[], after: string]> = [
  ['The principal said it was ', 'alright', 'all right', ['Alright', 'alright'], ' to leave early.'],
  ['The boosters sold ', 'barbeque', 'barbecue', ['barbeque'], ' at the game.'],
  ['Volunteers met at the ', 'farmer’s market', 'farmers market', ['farmer’s market', 'farmers’ market'], ' on Broadway.'],
  ['The survey was posted on the ', 'Internet', 'internet', ['Internet'], ' this week.'],
  ['The new policy bans every ', 'cell phone', 'cellphone', ['cell phone', 'cell-phone'], ' in class.'],
  ['The club updated its ', 'web page', 'webpage', ['web page', 'web-page'], ' this week.'],
  ['The boosters sold a red ', 't-shirt', 'T-shirt', ['t-shirt'], ' at the rally.'],
];
const season = (rng: Rng) => pick(rng, ['Spring', 'Summer', 'Fall', 'Winter']);

export const AP_MORE_SOURCES: QuestionSource[] = [
  {
    id: 'apmore.small-numbers', ruleIds: ['ap.small-numbers'],
    unflaggableOptions: true, // a capitalized or roman number is wrong, but the engine only looks for figures
    make(rng) {
      const n = int(rng, 2, 9);
      const thing = pick(rng, THINGS);
      return question(`apmore.small:${n}${thing}`, [`The ${pick(rng, CLUBS)} welcomed `, 0, ` ${thing} this week.`], [
        slot('ap.small-numbers', `${n}`, [numberWords(n)], [`${n}`, `0${n}`]),
      ]);
    },
  },
  {
    id: 'apmore.millions', ruleIds: ['ap.millions'],
    make(rng) {
      const n = int(rng, 2, 40);
      const d = rng() < 0.5 ? 0 : int(rng, 1, 9);
      const right = `$${n}${d ? `.${d}` : ''} million`;
      const digits = `${n},${d}00,000`;
      return question(`apmore.millions:${n}.${d}`, ['The new science wing will cost ', 0, ' to build.'], [
        slot('ap.millions', `$${digits}`, [right], [`$${digits}`, digits]),
      ]);
    },
  },
  {
    id: 'apmore.grades', ruleIds: ['ap.grade-hyphen'],
    make(rng) {
      const g = pick(rng, ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth']);
      return question(`apmore.grades:${g}`, [`The ${pick(rng, CLUBS)} read books to a `, 0, ' at the library.'], [
        slot('ap.grade-hyphen', `${g}-grader`, [`${g} grader`], [`${g}-grader`, `${g}-Grader`]),
      ]);
    },
  },
  {
    id: 'apmore.oxford', ruleIds: ['house.oxford-comma'],
    unflaggableOptions: true, // losing the first comma is wrong, but it isn't this rule
    make(rng) {
      const [a, b, c] = pick(rng, LISTS);
      const event = pick(rng, EVENTS);
      return question(`apmore.oxford:${a}${event}`, [`The ${event} will have `, 0, '.'], [
        slot('house.oxford-comma', `${a}, ${b} and ${c}`, [`${a}, ${b}, and ${c}`], [`${a}, ${b} and ${c}`, `${a} ${b}, and ${c}`]),
      ]);
    },
  },
  {
    id: 'apmore.seasons', ruleIds: ['ap.seasons'],
    unflaggableOptions: true, // all caps is wrong too
    make(rng) {
      const s = season(rng);
      const event = pick(rng, EVENTS);
      return question(`apmore.seasons:${s}${event}`, [`The next ${event} will be in the `, 0, ` in ${pick(rng, PLACES)}.`], [
        slot('ap.seasons', s, [s.toLowerCase()], [s, s.toUpperCase()]),
      ]);
    },
  },
  {
    id: 'apmore.childcare', ruleIds: ['ap.childcare'],
    make(rng) {
      const w = pick(rng, ['child', 'day']);
      const event = pick(rng, EVENTS);
      return question(`apmore.childcare:${w}${event}`, [`The ${event} will offer free `, 0, ' for families.'], [
        slot('ap.childcare', `${w} care`, [`${w}care`], [`${w} care`, `${w}-care`]),
      ]);
    },
  },
  {
    id: 'apmore.spelling', ruleIds: ['ap.spelling'],
    unflaggableOptions: true, // the extra misspellings aren't all on the engine's list
    make(rng) {
      const [before, wrong, right, others, after] = pick(rng, SPELL);
      return question(`apmore.spelling:${right}`, [before, 0, after], [
        slot('ap.spelling', wrong, [right], [...others, right.length > 6 ? `${right[0].toUpperCase()}${right.slice(1, -1)}` : `${right}s`]),
      ]);
    },
  },
  {
    id: 'apmore.combo-fair', ruleIds: ['ap.small-numbers', 'ap.percent', 'ap.seasons'],
    unflaggableOptions: true, // same reasons as the single questions above
    make(rng, settings) {
      const n = int(rng, 2, 9);
      const p = int(rng, 20, 80);
      const s = season(rng);
      const symbol = settings.percentStyle === 'symbol';
      const right = symbol ? `${p}%` : `${p} percent`;
      const wrong = symbol ? `${p} percent` : `${p}%`;
      return question(`apmore.combo-fair:${n}${p}${s}`, ['The club added ', 0, ' members, or about ', 1, ' of its roster, in the ', 2, '.'], [
        slot('ap.small-numbers', `${n}`, [numberWords(n)], [`${n}`, `0${n}`]),
        slot('ap.percent', wrong, [right], [wrong, `${p} per cent`]),
        slot('ap.seasons', s, [s.toLowerCase()], [s, s.toUpperCase()]),
      ]);
    },
  },
  {
    id: 'apmore.vice', ruleIds: ['ap.vice'],
    make(rng) {
      const title = pick(rng, ['president', 'chair', 'president', 'chairwoman', 'chairman']);
      const who = person(rng);
      const club = pick(rng, CLUBS);
      return question(`apmore.vice:${title}${who}${club}`, [`${who} was elected `, 0, ` of the ${club} on Friday.`], [
        slot('ap.vice', `vice-${title}`, [`vice ${title}`], [`vice-${title}`, `Vice-${capitalize(title)}`]),
      ]);
    },
  },
];
