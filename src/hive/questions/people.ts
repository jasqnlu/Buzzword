import { pick } from '../rng';
import type { QuestionSource } from './types';
import { CLUBS, EVENTS, FIRST, LAST, person, question, slot } from './words';

const GRADE_WRONG: Array<[wrong: string, right: string, other: string]> = [
  ['9th grader', 'freshman', 'Freshman'], ['10th grader', 'sophomore', 'Sophomore'],
  ['11th grader', 'junior', 'Junior'], ['12th grader', 'senior', 'Senior'],
];
const SUBJECTS = ['chemistry', 'history', 'English', 'Spanish', 'math', 'art', 'biology'];

// Hand-written: first reference is the full name, with no Mr., Mrs. or Ms.
const HONORIFIC_LINES: Array<[before: string, after: string]> = [
  ['The ', ' meets at lunch in the classroom of %s teacher '],
  ['Tickets for the ', ' are sold by %s teacher '],
  ['Students who missed the ', ' can talk to %s teacher '],
  ['The idea for the ', ' came from %s teacher '],
  ['Volunteers for the ', ' should email %s teacher '],
];
// Hand-written: Dr. is only for medical doctors, so a teacher with a doctorate is just named.
const DOCTOR_LINES: Array<[before: string, after: string]> = [
  ['%s teacher ', ' earned a doctorate in education last spring.'],
  ['The new %s teacher, ', ', used to teach at a college.'],
  ['%s teacher ', ' will judge the science fair.'],
  ['The talk was given by %s teacher ', ', who wrote a book on the subject.'],
  ['Students praised %s teacher ', ' for the new lab.'],
];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export const PEOPLE_SOURCES: QuestionSource[] = [
  {
    id: 'people.grades',
    ruleIds: ['house.grade-names'],
    make(rng) {
      const [wrong, right, upper] = pick(rng, GRADE_WRONG);
      const who = person(rng);
      return question(`people.grades:${right}${who}`, [`The award for the ${pick(rng, EVENTS)} went to `, 0, ` ${who}.`], [
        slot('house.grade-names', wrong, [right], [wrong, upper, `${wrong.replace(' ', '-')}`]),
      ]);
    },
  },
  {
    // Decided Dec. 15, 2026: capitalized right before a name, lowercase after a name or with no name.
    id: 'people.vice-principal',
    ruleIds: ['house.vice-principal'],
    make(rng) {
      const who = person(rng);
      if (rng() < 0.5) {
        const shown = pick(rng, ['Vice-Principal', 'vice-principal', 'Assistant Principal']);
        return question(`people.vice-principal:before:${who}`, [`Students can pick up parking permits from `, 0, ` ${who}.`], [
          slot('house.vice-principal', shown, ['Vice Principal'], ['Vice-Principal', 'vice-principal', 'Assistant Principal']),
        ]);
      }
      const shown = pick(rng, ['Vice Principal', 'vice-principal', 'assistant principal']);
      return question(`people.vice-principal:after:${who}`, [`${who}, the `, 0, `, hands out parking permits.`], [
        slot('house.vice-principal', shown, ['vice principal'], ['Vice Principal', 'vice-principal', 'assistant principal']),
      ]);
    },
  },
  {
    id: 'people.honorifics',
    ruleIds: ['house.honorifics'],
    make(rng) {
      const [before, after] = pick(rng, HONORIFIC_LINES);
      const first = pick(rng, FIRST);
      const last = pick(rng, LAST);
      const title = pick(rng, ['Mr.', 'Ms.', 'Mrs.']);
      return question(`people.honorifics:${before}${first}${last}`,
        [`${before}${pick(rng, CLUBS)}${after.replace('%s', pick(rng, SUBJECTS))}`, 0, '.'], [
          slot('house.honorifics', `${title} ${last}`, [`${first} ${last}`], [`${title} ${last}`, `${title} ${first} ${last}`]),
        ]);
    },
  },
  {
    id: 'people.doctor',
    ruleIds: ['house.doctor'],
    make(rng) {
      const [before, after] = pick(rng, DOCTOR_LINES);
      const first = pick(rng, FIRST);
      const last = pick(rng, LAST);
      const subject = pick(rng, SUBJECTS);
      const lead = before.replace('%s', before.startsWith('%s') ? cap(subject) : subject);
      return question(`people.doctor:${before}${first}${last}`, [lead, 0, after], [
        slot('house.doctor', `Dr. ${first} ${last}`, [`${first} ${last}`], [`Dr. ${first} ${last}`, `Dr. ${last}`]),
      ]);
    },
  },
];
