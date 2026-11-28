import { pick } from '../rng';
import type { QuestionSource } from './types';
import { GRADES, SPORTS, capitalize, person, question, slot } from './words';

const DAYS = ['Friday', 'Tuesday', 'Saturday', 'Thursday'];

export const SPORT_SOURCES: QuestionSource[] = [
  {
    id: 'sports.jv',
    ruleIds: ['house.jv'],
    make(rng) {
      const sport = pick(rng, SPORTS);
      const day = pick(rng, DAYS);
      const shown = pick(rng, ['junior varsity', 'J.V.', 'Jv']);
      return question(`sports.jv:${sport}${day}`, ['The ', 0, ` ${sport} team won its game on ${day}.`], [
        slot('house.jv', shown, ['JV'], ['junior varsity', 'J.V.', 'Jv']),
      ]);
    },
  },
  {
    id: 'sports.coach',
    ruleIds: ['house.coach-lower'],
    make(rng) {
      const sport = pick(rng, SPORTS);
      const who = person(rng);
      const shown = pick(rng, ['Head Coach', 'Head coach']);
      return question(`sports.coach:${sport}${who}`, [`The players thanked ${sport} `, 0, ` ${who} after the game.`], [
        slot('house.coach-lower', shown, ['head coach'], ['Head Coach', 'Head coach', 'Assistant Coach']),
      ]);
    },
  },
  {
    id: 'sports.blue-devils',
    ruleIds: ['house.blue-devils'],
    make(rng) {
      const sport = pick(rng, SPORTS);
      const day = pick(rng, DAYS);
      return question(`sports.blue-devils:${sport}${day}`, ['The ', 0, ` won their ${sport} game on ${day}.`], [
        slot('house.blue-devils', 'Blue Devil’s', ['Blue Devils'], ['Blue Devil’s', 'blue devils', 'Blue devils']),
      ]);
    },
  },
  {
    id: 'sports.mens-womens',
    ruleIds: ['house.mens-womens'],
    make(rng) {
      const sport = pick(rng, SPORTS);
      const women = rng() < 0.5;
      const right = women ? 'women’s' : 'men’s';
      const kid = women ? 'girls' : 'boys';
      return question(`sports.mens-womens:${sport}${women}`, ['The ', 0, ` ${sport} team clinched a playoff spot on ${pick(rng, DAYS)}.`], [
        slot('house.mens-womens', kid, [right, right.replace('’', "'")], [kid, `${kid.slice(0, -1)}’s`, capitalize(kid)]),
      ]);
    },
  },
  {
    id: 'sports.pr-sb',
    ruleIds: ['house.pr-sb'],
    make(rng) {
      const pr = rng() < 0.6;
      const who = person(rng);
      const event = pick(rng, ['mile', '400 meters', 'long jump', 'shot put', '100-yard freestyle']);
      return question(`sports.pr-sb:${who}${event}${pr}`, [`${capitalize(pick(rng, GRADES))} ${who} set a `, 0, ` in the ${event} on Saturday.`], [
        slot('house.pr-sb', pr ? 'PR' : 'SB', [pr ? 'personal record' : 'season best'], ['PR', 'SB']),
      ]);
    },
  },
];
