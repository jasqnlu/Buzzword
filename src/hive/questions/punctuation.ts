import { pick } from '../rng';
import type { QuestionSource } from './types';
import { EVENTS, lastName, question, slot } from './words';

const ELLIPSIS_LINES: Array<[before: string, a: string, b: string, after: string]> = [
  ['“I was ', 'nervous', 'but', ' it worked out,” '],
  ['“We kept running and ', 'running', 'then', ' it was over,” '],
  ['“The first act was long ', 'really', 'long', ',” '],
  ['“I looked up and ', 'there', 'it', ' was,” '],
  ['“We waited and ', 'waited', 'and', ' finally the bus came,” '],
];
// Hand-written: exclamation marks at the end of story sentences.
const EXCLAIM_LINES: Array<[before: string, word: string]> = [
  ['The Blue Devils won their first league ', 'title'],
  ['The bake sale raised more money than ever ', 'before'],
  ['After three years of waiting, the new pool is finally ', 'open'],
  ['The robotics team is headed to ', 'nationals'],
  ['Every seat in the theater was ', 'full'],
];
// Hand-written: acronyms made plural with an apostrophe.
const ACRONYM_LINES: Array<[before: string, acronym: string, after: string]> = [
  ['Senior Sam Ortega applied to five ', 'UC', ' this fall.'],
  ['Most seniors apply to at least two ', 'CSU', '.'],
  ['The library lent out 40 ', 'DVD', ' last month.'],
  ['The ASB bought new ', 'PA', ' for the main gym.'],
  ['Juniors can take both ', 'SAT', ' offered on campus.'],
];

export const PUNCTUATION_SOURCES: QuestionSource[] = [
  {
    id: 'punct.ellipsis',
    ruleIds: ['ap.ellipsis'],
    make(rng) {
      const [before, a, b, after] = pick(rng, ELLIPSIS_LINES);
      return question(`punct.ellipsis:${a}${b}`, [before, 0, `${after}${lastName(rng)} said.`], [
        slot('ap.ellipsis', `${a}...${b}`, [`${a} ... ${b}`], [`${a}...${b}`, `${a}…${b}`, `${a}... ${b}`]),
      ]);
    },
  },
  {
    id: 'punct.one-space',
    ruleIds: ['house.one-space'],
    make(rng) {
      const event = pick(rng, EVENTS);
      const word = pick(rng, ['early', 'late', 'on time', 'quickly']);
      const next = pick(rng, ['Students', 'Parents', 'Teachers', 'Volunteers']);
      return question(`punct.one-space:${event}${word}${next}`, [`The ${event} ended `, 0, ' stayed to help clean up.'], [
        slot('house.one-space', `${word}.  ${next}`, [`${word}. ${next}`], [`${word}.  ${next}`, `${word}.   ${next}`]),
      ]);
    },
  },
  {
    id: 'punct.inside-quotes',
    ruleIds: ['house.punct-inside-quotes'],
    make(rng) {
      const word = pick(rng, ['great', 'amazing', 'worth it', 'a blast', 'so close']);
      return question(`punct.inside-quotes:${word}`, [`“The ${pick(rng, EVENTS)} was `, 0, ` ${lastName(rng)} said.`], [
        slot('house.punct-inside-quotes', `${word}”,`, [`${word},”`], [`${word}”,`, `${word}",`]),
      ]);
    },
  },
  {
    id: 'punct.exclamation',
    ruleIds: ['house.exclamation'],
    make(rng) {
      const [before, word] = pick(rng, EXCLAIM_LINES);
      return question(`punct.exclamation:${word}`, [before, 0], [
        slot('house.exclamation', `${word}!`, [`${word}.`], [`${word}!`, `${word}!!`, `${word}!?`]),
      ]);
    },
  },
  {
    id: 'punct.acronym-plural',
    ruleIds: ['house.acronym-plural'],
    make(rng) {
      const [before, acronym, after] = pick(rng, ACRONYM_LINES);
      return question(`punct.acronym-plural:${acronym}`, [before, 0, after], [
        slot('house.acronym-plural', `${acronym}’s`, [`${acronym}s`], [`${acronym}’s`, `${acronym}'s`]),
      ]);
    },
  },
];
