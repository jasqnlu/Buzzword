import { pick } from '../rng';
import type { QuestionSource } from './types';
import { CLUBS, EVENTS, int, person, question, slot } from './words';

// Out-of-state cities whose state has both a postal code and an AP abbreviation.
const OUT_OF_STATE: Array<[city: string, full: string, postal: string, ap: string]> = [
  ['Reno', 'Nevada', 'NV', 'Nev.'], ['Tucson', 'Arizona', 'AZ', 'Ariz.'], ['Boulder', 'Colorado', 'CO', 'Colo.'],
  ['Ann Arbor', 'Michigan', 'MI', 'Mich.'], ['Nashville', 'Tennessee', 'TN', 'Tenn.'], ['Madison', 'Wisconsin', 'WI', 'Wis.'],
];
const CALIFORNIA = ['Santa Clara', 'Fresno', 'San Jose', 'Sacramento', 'Palo Alto', 'Davis', 'Monterey'];
const BIG_CITIES: Array<[city: string, ap: string, full: string]> = [
  ['Chicago', 'Ill.', 'Illinois'], ['Seattle', 'Wash.', 'Washington'], ['Boston', 'Mass.', 'Massachusetts'], ['Denver', 'Colo.', 'Colorado'],
];
const STREETS = ['Oak', 'Primrose', 'Carolan', 'Howard', 'Cortez', 'Bayswater', 'Peninsula'];
const SHORTENED: Array<[full: string, ap: string]> = [['Street', 'St.'], ['Avenue', 'Ave.'], ['Boulevard', 'Blvd.']];
const SPELLED: Array<[full: string, ap: string]> = [['Road', 'Rd.'], ['Drive', 'Dr.'], ['Lane', 'Ln.']];

// Hand-written: room numbers need a building letter, and the school is just "Burlingame".
const ROOM_LINES: Array<[before: string, after: string]> = [
  ['The ', ' meets every Tuesday at lunch in '],
  ['Tutoring for the ', ' moved to '],
  ['Sign-ups for the ', ' are in '],
  ['Leftover tickets for the ', ' can be picked up in '],
  ['Practice for the ', ' is in '],
];
const SCHOOL_LINES: Array<[before: string, after: string]> = [
  ['Seniors at ', ' can now leave campus for lunch.'],
  ['The new turf field at ', ' opened this fall.'],
  ['More students at ', ' are taking AP Statistics this year.'],
  ['The parking lot at ', ' will be repaved over the summer.'],
  ['Spirit week at ', ' ends with a rally in the main gym.'],
  ['The library at ', ' now stays open until 5 p.m.'],
];

export const PLACE_SOURCES: QuestionSource[] = [
  {
    id: 'places.state-names',
    ruleIds: ['ap.state-names'],
    make(rng) {
      const [city, full, postal, ap] = pick(rng, OUT_OF_STATE);
      const shown = pick(rng, [postal, ap]);
      return question(`places.state-names:${city}:${shown}`, [`The ${pick(rng, CLUBS)} flew to ${city}, `, 0, ' for the tournament.'], [
        slot('ap.state-names', shown, [full], [postal, ap]),
      ]);
    },
  },
  {
    id: 'places.state-not-needed',
    ruleIds: ['ap.state-not-needed'],
    make(rng) {
      const home = rng() < 0.6;
      const [city, ap, full] = home ? [pick(rng, CALIFORNIA), 'Calif.', 'California'] : pick(rng, BIG_CITIES);
      const options = [`${city}, ${ap},`, `${city}, ${full},`];
      if (home) options.push(`${city}, CA`);
      return question(`places.state-not-needed:${city}`, [`The ${pick(rng, CLUBS)} competed in `, 0, ' on Saturday.'], [
        slot('ap.state-not-needed', options[0], [city], options),
      ]);
    },
  },
  {
    id: 'places.addresses',
    ruleIds: ['ap.addresses'],
    make(rng) {
      const n = int(rng, 100, 1800);
      const street = pick(rng, STREETS);
      const shorten = rng() < 0.5;
      const [full, ap] = pick(rng, shorten ? SHORTENED : SPELLED);
      const right = `${n} ${street} ${shorten ? ap : full}`;
      const options = shorten
        ? [`${n} ${street} ${full}`, `${n} ${street} ${ap.slice(0, -1)}`]
        : [`${n} ${street} ${ap}`, `${n} ${street} ${ap.slice(0, -1)}`];
      return question(`places.addresses:${n}${street}${full}`, [`Drop off donations for the ${pick(rng, EVENTS)} at `, 0, ' by Friday.'], [
        slot('ap.addresses', options[0], [right], options),
      ]);
    },
  },
  {
    id: 'places.ucsc',
    ruleIds: ['house.ucsc'],
    // "U.C.S.C." is wrong for the same reason as "UCSC", but the engine only looks for the plain letters.
    unflaggableOptions: true,
    make(rng) {
      const who = person(rng);
      const lead = pick(rng, ['Senior ', 'Class president ', 'Swim captain ', 'Senior ', 'Yearbook editor ']);
      const verb = pick(rng, ['will study marine biology at ', 'committed to ', 'was accepted to ', 'will visit ', 'toured ']);
      return question(`places.ucsc:${lead}${verb}${who}`, [`${lead}${who} ${verb}`, 0, ' this spring.'], [
        slot('house.ucsc', 'UCSC', ['UC Santa Cruz'], ['UCSC', 'U.C.S.C.']),
      ]);
    },
  },
  {
    id: 'places.room',
    ruleIds: ['house.room-number'],
    make(rng) {
      const [before, after] = pick(rng, ROOM_LINES);
      const letter = pick(rng, ['A', 'B', 'C', 'S']);
      const num = int(rng, 101, 240);
      return question(`places.room:${before}${letter}${num}`, [`${before}${pick(rng, CLUBS)}${after}`, 0, '.'], [
        slot('house.room-number', `Room ${letter}-${num}`, [`${letter}${num}`], [`Room ${letter}-${num}`, `room ${letter}${num}`, `Room ${num}`]),
      ]);
    },
  },
  {
    id: 'places.school-name',
    ruleIds: ['house.school-name'],
    make(rng) {
      const [before, after] = pick(rng, SCHOOL_LINES);
      const shown = pick(rng, ['Burlingame High School', 'BHS', 'Burlingame High']);
      return question(`places.school-name:${before}`, [before, 0, after], [
        slot('house.school-name', shown, ['Burlingame'], ['Burlingame High School', 'BHS', 'Burlingame High']),
      ]);
    },
  },
];
