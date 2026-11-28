import { pick } from '../rng';
import type { QuestionSource, Rng } from './types';
import { CLUBS, EVENTS, person, question, slot } from './words';

/** A one-word question: a few sentence frames around one blank. */
function wordSource(id: string, ruleId: string, wrong: string, answer: string, options: string[],
  frames: (rng: Rng) => [string, string][]): QuestionSource {
  return {
    id,
    ruleIds: [ruleId],
    make(rng) {
      const [before, after] = pick(rng, frames(rng));
      return question(`${id}:${before}`, [before, 0, after], [slot(ruleId, wrong, [answer], options)]);
    },
  };
}

export const WORDING_SOURCES: QuestionSource[] = [
  wordSource('words.ok', 'ap.ok', 'okay', 'OK', ['okay', 'Okay'], (rng) => [
    [`The district said it was `, ` for the ${pick(rng, CLUBS)} to meet after school.`],
    [`The principal gave the `, ` for a later start to the ${pick(rng, EVENTS)}.`],
    [`Coaches said it was `, ' to skip practice for finals.'],
    [`Parents signed a form saying it was `, ` for students to stay late for the ${pick(rng, EVENTS)}.`],
    [`${person(rng)} said the ${pick(rng, CLUBS)} was `, ' with the new schedule.'],
  ]),
  wordSource('words.toward', 'ap.toward', 'towards', 'toward', ['towards', 'Towards'], (rng) => [
    [`Money from the ${pick(rng, EVENTS)} goes `, ' a new kiln for the art room.'],
    [`The ${pick(rng, CLUBS)} is saving `, ' a trip to nationals.'],
    ['The crowd ran ', ' the field after the final whistle.'],
    [`Every dollar raised by ${person(rng)} went `, ' the senior class gift.'],
    ['The new schedule is a step ', ' later start times.'],
  ]),
  wordSource('words.email', 'ap.email', 'e-mail', 'email', ['e-mail', 'E-mail'], (rng) => [
    [`Students will get an `, ` with ${pick(rng, EVENTS)} details.`],
    [`Questions about the ${pick(rng, CLUBS)} can be sent by `, ` to ${person(rng)}.`],
    ['The district sent an ', ' to families on Monday.'],
    [`${person(rng)} sent an `, ' to every club adviser.'],
    ['Ticket receipts arrive by ', ' within a day.'],
  ]),
  wordSource('words.healthcare', 'ap.healthcare', 'health care', 'healthcare', ['health care', 'health-care'], (rng) => [
    ['The career fair had booths from local ', ' companies.'],
    [`${person(rng)} wants to work in `, ' after college.'],
    ['The new elective covers careers in ', ' and medicine.'],
    ['Speakers at college night talked about jobs in ', '.'],
    [`The ${pick(rng, CLUBS)} toured a `, ' center in San Mateo.'],
  ]),
  wordSource('words.asylum', 'ap.asylum-seeker', 'asylum-seeker', 'asylum seeker', ['asylum-seeker', 'Asylum-seeker'], (rng) => [
    ['The panel featured an ', ' who now studies at a nearby college.'],
    [`The ${pick(rng, CLUBS)} raised money for an `, ' family in the Bay Area.'],
    ['The documentary follows an ', ' from Venezuela.'],
    [`${person(rng)} interviewed an `, ' for a history project.'],
    ['The speaker was an ', ' who arrived three years ago.'],
  ]),
  wordSource('words.adviser', 'house.adviser', 'advisor', 'adviser', ['advisor', 'Advisor'], (rng) => [
    [`The ${pick(rng, CLUBS)} found a new `, ` in ${person(rng)}.`],
    ['Every club needs a staff ', ' to meet on campus.'],
    [`The ${pick(rng, EVENTS)} was planned by the ASB `, '.'],
    ['Seniors meet with their college ', ' in the fall.'],
    [`${person(rng)} has been the yearbook `, ' for six years.'],
  ]),
  wordSource('words.website', 'house.website', 'web site', 'website', ['web site', 'Web site'], (rng) => [
    [`Tickets for the ${pick(rng, EVENTS)} are on the school `, '.'],
    [`The ${pick(rng, CLUBS)} launched a new `, ' this week.'],
    ['Lunch menus are posted on the district ', ' every Friday.'],
    [`${person(rng)} built the `, ' for the art walk.'],
    ['Results will be posted on the league ', ' after the meet.'],
  ]),
];
