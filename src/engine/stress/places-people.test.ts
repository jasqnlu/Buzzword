// Adversarial tests for places and people: state names, titles, class years, courtesy titles,
// and first/second name references across a whole story.
//
// Policy these tests hold the engine to:
// - A safe suggestion must never be wrong. Correct text must come back unchanged, with no safe issues.
// - Drop the state after California cities and AP stand-alone cities; spell other states out ("Reno, Nevada").
// - Full name first, last name after, for students and adults. Name findings are panel alerts, never safe.
// All names are made up.

import { describe, expect, it } from 'vitest';
import { check, fixAll } from '../index';
import type { Settings } from '../types';

/** Every input used anywhere in this file; the invariants at the bottom run on all of them. */
const CORPUS: string[] = [];
const add = (texts: string[]) => {
  for (const t of texts) if (!CORPUS.includes(t)) CORPUS.push(t);
};

const ids = (text: string, settings?: Partial<Settings>) => check(text, { settings }).map((i) => i.ruleId);
const safeIssues = (text: string) => check(text).filter((i) => i.safe);

/** [input, expected after all safe fixes] */
type Fix = [string, string];

function fixes(name: string, cases: Fix[], settings?: Partial<Settings>) {
  add(cases.map(([input]) => input));
  describe(name, () => {
    it.each(cases)('%s', (input, expected) => {
      expect(fixAll(input, { settings })).toBe(expected);
    });
  });
}

/** Text that must come back unflagged by the given rule. */
function clean(name: string, ruleId: string, cases: string[], settings?: Partial<Settings>) {
  add(cases);
  describe(`${name} (should not flag)`, () => {
    it.each(cases)('%s', (input) => {
      expect(ids(input, settings)).not.toContain(ruleId);
    });
  });
}

/** Sidebar-only flags: reported, but never changed automatically. */
function flags(name: string, ruleId: string, cases: string[]) {
  add(cases);
  describe(`${name} (sidebar flag)`, () => {
    it.each(cases)('%s', (input) => {
      const issue = check(input).find((i) => i.ruleId === ruleId);
      expect(issue, `expected ${ruleId}`).toBeDefined();
      expect(issue!.safe).toBe(false);
      expect(fixAll(input)).toBe(input);
    });
  });
}

/** Correct text: fixAll leaves it alone, and nothing is offered as a suggestion. */
function untouched(name: string, cases: string[]) {
  add(cases);
  describe(`${name} (correct text stays unchanged)`, () => {
    it.each(cases)('%s', (input) => {
      expect(safeIssues(input).map((i) => `${i.ruleId}: ${i.original} -> ${i.replacement}`)).toEqual([]);
      expect(fixAll(input)).toBe(input);
    });
  });
}

const NAME_IDS = ['house.full-name-first', 'house.last-name-after', 'house.family-first-name', 'house.asb-first'];
const nameAlerts = (text: string) => check(text).filter((i) => NAME_IDS.includes(i.ruleId));

// =========================================================================== PLACES

describe('Places', () => {
  fixes('other states are spelled out after a city', [
    ['She moved to Reno, Nev., last year.', 'She moved to Reno, Nevada, last year.'],
    ['She moved to Reno, Nev.', 'She moved to Reno, Nevada.'],
    ['He grew up in Portland, Ore., before moving here.', 'He grew up in Portland, Oregon, before moving here.'],
    ['The band played in Nashville, Tenn., on Saturday.', 'The band played in Nashville, Tennessee, on Saturday.'],
    ['She was born in Tucson, Ariz.', 'She was born in Tucson, Arizona.'],
    ['The college is in Ann Arbor, Mich.', 'The college is in Ann Arbor, Michigan.'],
    ['He studies in Chapel Hill, N.C., now.', 'He studies in Chapel Hill, North Carolina, now.'],
    ['She attends school in Providence, R.I.', 'She attends school in Providence, Rhode Island.'],
    ['She lives in Kansas City, Mo.', 'She lives in Kansas City, Missouri.'],
    ['She lives in Kansas City, Kan.', 'She lives in Kansas City, Kansas.'],
    ['They played in Cleveland, Tenn., on Friday.', 'They played in Cleveland, Tennessee, on Friday.'],
    ['The game is in North Las Vegas, Nev.', 'The game is in North Las Vegas, Nevada.'],
    ['They moved to Washington, Pa., in 2020.', 'They moved to Washington, Pennsylvania, in 2020.'],
    ['They moved to East St. Louis, Ill., in 2020.', 'They moved to East St. Louis, Illinois, in 2020.'],
    ['She went to Columbia, S.C., for a camp.', 'She went to Columbia, South Carolina, for a camp.'],
    ['She went to Columbia, Mo., for a camp.', 'She went to Columbia, Missouri, for a camp.'],
    ['They drove to Lake Tahoe, Nev.', 'They drove to Lake Tahoe, Nevada.'],
    ['The camp is in Lake Placid, N.Y.', 'The camp is in Lake Placid, New York.'],
    ['The trip to Reno, Nev., was fun.', 'The trip to Reno, Nevada, was fun.'],
    ['She moved to Charleston, W.Va., in May.', 'She moved to Charleston, West Virginia, in May.'],
    ['They toured Paris, Texas, and Reno, Nev., this summer.', 'They toured Paris, Texas, and Reno, Nevada, this summer.'],
    ['The company (based in Reno, Nev.) hired students.', 'The company (based in Reno, Nevada) hired students.'],
    ['They met in Santa Fe, N.M., and Denver.', 'They met in Santa Fe, New Mexico, and Denver.'],
    ['They met in Santa Fe, N.M.', 'They met in Santa Fe, New Mexico.'],
    ['The group visited Boulder, Colo., in March.', 'The group visited Boulder, Colorado, in March.'],
    ['They moved to Springfield, Ill.', 'They moved to Springfield, Illinois.'],
    ['They moved to Springfield, Mass.', 'They moved to Springfield, Massachusetts.'],
    ['She studied at Dartmouth in Hanover, N.H.', 'She studied at Dartmouth in Hanover, New Hampshire.'],
    ['Senior Maya Brooks, of Reno, Nev., joined the team.', 'Senior Maya Brooks, of Reno, Nevada, joined the team.'],
    ['They visited Hillsborough, N.C., on the trip.', 'They visited Hillsborough, North Carolina, on the trip.'],
    ['They moved from Sioux Falls, S.D., to Burlingame.', 'They moved from Sioux Falls, South Dakota, to Burlingame.'],
    ['She moved to Reno, Nev., last year.', 'She moved to Reno, Nevada, last year.'],
    // Inside a quote nothing may be removed, so the form rule spells it out (state-names design).
    ['“I grew up in Reno, Nev.,” Ortega said.', '“I grew up in Reno, Nevada,” Ortega said.'],
    ['“I grew up in Fresno, Calif.,” Ortega said.', '“I grew up in Fresno, California,” Ortega said.'],
  ]);

  // Postal codes are also degrees and jobs (MA, PA, MD), so they are cards, never suggestions.
  flags('postal codes are cards', 'ap.state-names', [
    'She moved to Reno, NV, last year.',
    'The team flew to Boise, ID, for the tournament.',
    'They toured Austin, TX, in March.',
    'The band played in Nashville, TN, on Saturday.',
    'She was born in Tucson, AZ.',
    'The college is in Ann Arbor, MI.',
    'He studies in Chapel Hill, NC, now.',
    'She moved to Charleston, WV, in May.',
    'They moved from Sioux Falls, SD, to Burlingame.',
    '“We drove all night to Boise, ID,” Brooks said.',
    'Dana Lee, MD, spoke to students.',
    'Sam Ortega, PA, works at the clinic.',
    'Dana Lee, MA, teaches counseling.',
  ]);

  // An abbreviation that may also end the sentence: the period question makes it a card.
  flags('abbreviation before a new sentence is a card', 'ap.state-names', [
    'Her cousin lives in Eugene, Ore. She visits every summer.',
  ]);

  flags('California places: the state is not needed (card)', 'ap.state-not-needed', [
    'The meet was held in Santa Clara, Calif., on Saturday.',
    'The meet was held in Santa Clara, California, on Saturday.',
    'The meet was held in Santa Clara, CA, on Saturday.',
    'They drove to Sacramento, Calif.',
    'She grew up in Fresno, Calif. Then she moved here.',
    'They drove to Redwood City, Calif.',
    'They drove to South Lake Tahoe, Calif.',
    'She played at Pebble Beach, Calif., last week.',
    'They visited Los Angeles, Calif., over break.',
    'They visited Los Angeles, California, over break.',
    'She was born in San Diego, Calif.',
  ]);

  flags('AP stand-alone cities: the state is not needed (card)', 'ap.state-not-needed', [
    'He moved to Chicago, Ill., in 2019.',
    'He moved to Chicago, Illinois, in 2019.',
    'They visited Seattle, Wash., over break.',
    'They visited Seattle, WA, over break.',
    'The family moved from Boston, Mass., to Burlingame.',
    'The game is in Las Vegas, Nev.',
    'They played in Cleveland, Ohio, on Friday.',
    'They moved to Oklahoma City, Okla., in 2020.',
    'They moved to Indianapolis, Ind., in 2020.',
    'They moved to St. Louis, Mo., in 2020.',
    'The group visited Honolulu, Hawaii.',
    'The group visited Denver, Colo., in March.',
    'Senior Maya Brooks moved from Atlanta, Ga.',
  ]);

  untouched('places written correctly', [
    'She moved to Reno, Nevada, last year.',
    'The team flew to Boise, Idaho, for the tournament.',
    'He grew up in Portland, Oregon.',
    'He moved to Portland, Maine, as a kid.',
    'He moved to Portland, Maine.',
    'They toured Austin, Texas, in March.',
    'The band played in Nashville, Tennessee, on Saturday.',
    'The meet was held in Santa Clara on Saturday.',
    'He moved to Chicago in 2019.',
    'They visited Seattle over break.',
    'She flew to New York for the audition.',
    'She lives in Kansas City, Missouri.',
    'The trip to Reno, Nevada was fun.',
    'The group visited Boulder, Colorado, in March.',
    'The group visited Juneau, Alaska, and Honolulu.',
    'He lives in Paris, Texas.',
    'He lives in Paris.',
    'They visited Los Angeles over break.',
    'They drove to Redwood City.',
    'Foster City residents voted.',
    'Daly City and South San Francisco joined.',
    '“We drove all night to Boise, Idaho,” Brooks said.',
    'She moved to Nevada last year.',
    'The senator from Nevada spoke.',
    'A Reno, Nev.-based company hired students.',
  ]);

  untouched('lookalikes: people, schools, teams and papers named after places', [
    'Washington said the plan would work.',
    'Senior Washington Lee, 17, spoke.',
    'Junior Georgia Ruiz led the team.',
    'Georgia Ruiz scored twice. “It felt good,” Ruiz said.',
    'She plays Indiana Jones in the fall play.',
    'They toured Virginia Tech last fall.',
    'She toured Georgia Tech and Virginia Tech.',
    'He reads The New York Times every morning.',
    'She reads the New York Times every day.',
    'He reads the Los Angeles Times.',
    'The Washington Post reported it.',
    'The Kansas City Chiefs won the game.',
    'They drove to Kansas City for the game.',
    'The Los Angeles Dodgers won.',
    'They watched the Boston Red Sox play.',
    'They watched the Golden State Warriors play.',
    'The Boston Marathon is in April.',
    'The Washington Monument was crowded.',
    'Students from Washington State University visited.',
    'She committed to the University of Oregon.',
    'He committed to Oregon State.',
    'She toured Penn State.',
    'She toured Ohio State and Michigan State.',
    'He attends the University of Nevada, Reno.',
    'He attends the University of California, Davis.',
    'He attends the University of California, Los Angeles.',
    'He attends the University of Wisconsin-Madison.',
    'She went to Columbia University in New York.',
    'They played Washington High School on Friday.',
    'They played Mills High School on Friday.',
    'The San Mateo County Office of Education approved the plan.',
    'The San Mateo Union High School District approved the budget.',
    'The San Mateo County Fair opens Friday.',
    'San Mateo County Supervisor Dana Lee spoke.',
    'She will attend UC Davis in the fall.',
    'He will attend Cal State East Bay next year.',
    'She will attend Cal State Long Beach.',
    'She will attend UC Berkeley.',
    'She committed to UC Santa Cruz.',
    'She will attend Cal Poly San Luis Obispo.',
    'She will attend San Jose State.',
    'The California Highway Patrol closed the road.',
    'The California Interscholastic Federation set the rules.',
    'The Calif. State Parks Foundation gave a grant.',
    'She went to Miami University in Oxford, Ohio.',
    'She went to Miami University in Oxford, Ohio, for a visit.',
    'She interned in Washington, D.C., last summer.',
    'She interned in Washington last summer.',
    'The rally in Washington drew crowds.',
  ]);

  untouched('lists of places, not a city and its state', [
    'The team traveled to Oregon, Washington and Idaho.',
    'They visited Oregon, California and Nevada.',
    'They visited Washington, Oregon and Idaho this summer.',
    'Washington, Oregon and California sent teams.',
    'Montana, Idaho and Utah sent teams.',
    'Students from Kansas, Missouri and Iowa came.',
    'They visited Palo Alto, Redwood City and San Mateo.',
    'Students from Hillsborough, San Mateo and Millbrae attended.',
    'Burlingame, Hillsborough and Millbrae students attend.',
  ]);

  // Removing words from a quote changes what someone said.
  clean('state not needed: never inside a quote', 'ap.state-not-needed', [
    '“I grew up in Fresno, California,” Brooks said.',
    '“We moved here from Chicago, Illinois,” Ortega said.',
    '“I was born in San Diego, California,” junior Ana Ruiz said.',
  ]);

  untouched('songs and titles in quotes are left alone', [
    'The choir sang “Mrs. Robinson” at the concert.',
    'The choir sang “Mr. Brightside” at the concert.',
    'She watched “Mr. Smith Goes to Washington” in class.',
    '“Mrs. Robinson” closed the show.',
  ]);

  fixes('UC Santa Cruz', [
    ['She applied to UCSC and UCLA.', 'She applied to UC Santa Cruz and UCLA.'],
  ]);
  clean('UCSC in a quote stays', 'house.ucsc', ['“I love UCSC,” Brooks said.']);

  flags('school name', 'house.school-name', [
    'Burlingame High School students voted.',
    'BHS students voted.',
    'Burlingame High students voted.',
  ]);
  untouched('school names that are fine', [
    'Students at Burlingame voted.',
    'The Burlingame B won an award.',
    'Burlingame Intermediate School students visited.',
  ]);

  flags('room numbers', 'house.room-number', [
    'The club meets in Room A112.',
    'The club meets in room 112.',
    'The club meets in Room A-112.',
  ]);
  untouched('room number written right', ['The club meets in A112.']);

  flags('city is lowercase (card)', 'ap.city-of', [
    'The City of Burlingame approved the plan.',
    'The City of San Mateo approved the plan.',
  ]);
  untouched('city in a name', [
    'The city of Burlingame approved the plan.',
    'The City Council approved the plan.',
    'Burlingame City Council members voted.',
  ]);
});

// =========================================================================== PEOPLE: TITLES

describe('People: titles', () => {
  untouched('principal, correctly written', [
    'Principal Jane Doe spoke at the assembly.',
    'The assembly opened with Principal Jane Doe.',
    'The assembly opened with principal Jane Doe.',
    'principal Jane Doe spoke at the assembly.',
    'Jane Doe, principal of Burlingame, spoke.',
    'The principal spoke at the assembly.',
    'Students lined up outside the principal’s office.',
    'Students lined up outside the Principal’s office.',
    'The principle of fairness guided the vote.',
    'The vice principal spoke.',
    'The school has two vice principals.',
    'Mayor Dana Lee spoke.',
    'They met Mayor Dana Lee.',
    'They met the mayor.',
    'Superintendent Dana Lee spoke.',
    'Professor Dana Lee spoke.',
    'They heard from professor Dana Lee.',
    'The award went to teacher Dana Lee.',
    'The award went to math teacher Dana Lee.',
    'They met with counselor Dana Lee on Friday.',
    'ASB President Maya Brooks spoke.',
    'Sophomore Class President Maya Brooks spoke.',
    'Sophomore Vice President Maya Brooks spoke.',
    'Junior Class Treasurer Maya Brooks spoke.',
    'Journalism adviser Dana Lee helped.',
    'The Advisory Board met.',
  ]);

  flags('a title after a name is lowercase (card)', 'ap.title-after-name', [
    'Jane Doe, Principal of the school, spoke.',
    'Jane Doe, the Principal, spoke.',
    'Dana Lee, the Superintendent of the district, spoke.',
    'Dana Lee, Superintendent, spoke.',
    'Dana Lee, Mayor of Burlingame, spoke.',
  ]);

  flags('job descriptions are lowercase (card)', 'ap.job-titles', [
    'The award went to Teacher Dana Lee.',
    'They met with Counselor Dana Lee on Friday.',
    'They met with Librarian Dana Lee on Friday.',
    'They heard from Professor Dana Lee.',
  ]);

  // Decided Dec. 15, 2026: follow AP. Capitalized right before a name, lowercase after a name or with no name.
  untouched('vice principal before a name is capitalized', [
    'Vice Principal Sam Ortega spoke.',
    'The assembly opened with Vice Principal Sam Ortega.',
    'Sam Ortega, the vice principal, spoke.',
  ]);
  fixes('vice principal', [
    ['The vice-principal spoke.', 'The vice principal spoke.'],
    ['Vice-Principal Sam Ortega spoke.', 'Vice Principal Sam Ortega spoke.'],
    ['The Vice Principal spoke.', 'The vice principal spoke.'],
  ]);
  flags('vice principal: lowercase before a name, or assistant, is a card', 'house.vice-principal', [
    'The assembly opened with vice principal Sam Ortega.',
    'Assistant Principal Sam Ortega spoke.',
    'The assistant principal spoke.',
    '“The vice-principal was great,” Brooks said.',
    '“Ask the assistant principal,” Brooks said.',
  ]);

  flags('principle for principal (card)', 'ap.principal', [
    'On Monday, our principle told students to leave.',
    'Students said the new principle spoke well.',
    'The vice principle spoke.',
  ]);

  fixes('coach titles are lowercase', [
    ['Head Coach Dana Lee called a timeout.', 'Head coach Dana Lee called a timeout.'],
    ['The team thanked Head Coach Dana Lee.', 'The team thanked head coach Dana Lee.'],
    ['Assistant Coach Dana Lee ran drills.', 'Assistant coach Dana Lee ran drills.'],
    ['“We were ready,” baseball Head Coach Dana Lee said.', '“We were ready,” baseball head coach Dana Lee said.'],
  ]);
  flags('Coach alone before a name is a card', 'house.coach-lower', [
    'The team thanked Coach Lee.',
    'They watched Coach Carter in class.',
  ]);
  untouched('coach, correctly written', [
    'The team thanked head coach Dana Lee.',
    'The team thanked coach Lee.',
    'Coach Dana Lee called a timeout.',
    'The Coach of the Year award went to Dana Lee.',
    'Coach K retired.',
  ]);

  fixes('adviser', [
    ['Journalism advisor Dana Lee helped.', 'Journalism adviser Dana Lee helped.'],
  ]);
  flags('Advisor in a name is a card', 'house.adviser', ['The Fidelity Advisor Fund grew.']);

  flags('no Mr., Mrs. or Ms. (card)', 'house.honorifics', [
    'Mr. Ortega teaches chemistry.',
    'Ms. Ortega teaches chemistry.',
    'Mrs. Ortega teaches chemistry.',
    'Students love Mr. Ortega.',
    'They sang Mrs. Robinson at the concert.',
  ]);
  clean('Mr. inside a quote', 'house.honorifics', [
    '“Mr. Ortega is the best,” Brooks said.',
    'The choir sang “Mrs. Robinson” at the concert.',
  ]);

  flags('Dr. (card)', 'house.doctor', [
    'Dr. Dana Lee treated the player.',
    'Dr. Lee treated the player.',
  ]);
});

// =========================================================================== PEOPLE: CLASS YEARS

describe('People: class years', () => {
  fixes('grade numbers become class years', [
    ['The 10th graders took the PSAT.', 'The sophomores took the PSAT.'],
    ['Tenth graders took the PSAT.', 'Sophomores took the PSAT.'],
    ['10th graders took the PSAT.', 'Sophomores took the PSAT.'],
    ['Every 9th grader attended orientation.', 'Every freshman attended orientation.'],
    ['The ninth graders attended orientation.', 'The freshmen attended orientation.'],
    ['The 11th-grader won.', 'The junior won.'],
    ['He is a 12th grader at Burlingame.', 'He is a senior at Burlingame.'],
    ['Freshmen and 10th graders went.', 'Freshmen and sophomores went.'],
    ['The eleventh graders went first.', 'The juniors went first.'],
    ['Twelfth graders leave early on Friday.', 'Seniors leave early on Friday.'],
  ]);

  fixes('grade hyphens in lower grades', [
    ['First-grade students visited.', 'First grade students visited.'],
    ['The fifth-grader read aloud.', 'The fifth grader read aloud.'],
  ]);

  flags('capitalized class year is a question (card)', 'house.grade-names', [
    'The award went to Senior Maya Brooks.',
    'The award went to Freshman Maya Brooks.',
    'The Seniors held a fundraiser.',
    'The Freshmen arrived early.',
    'Maya Brooks, a Senior, spoke.',
    'Brooks, a Junior, scored twice.',
    'She is a Senior.',
  ]);

  untouched('class years, correctly written', [
    'The sophomores took the PSAT.',
    'Freshman Maya Brooks scored.',
    'Senior Maya Brooks scored.',
    'The award went to senior Maya Brooks.',
    'The Class of 2027 held a fundraiser.',
    'The class of 2027 held a fundraiser.',
    'Members of the Class of 2027 met.',
    '“The Class of 2027 is the best,” Brooks said.',
    'The senior class held a fundraiser.',
    'The Senior Class held a fundraiser.',
    'Seniors held a fundraiser.',
    'The Senior Ditch Day is Friday.',
    'Senior Night is Friday.',
    'The Junior Prom is in April.',
    'She joined the Junior League.',
    'She joined Junior Achievement.',
    'The Freshman Mentor Program met.',
    'The freshmen arrived early.',
    'The freshman class arrived early.',
    'The senior, Maya Brooks, spoke.',
    'Maya Brooks, a senior, spoke.',
    'Brooks, a junior, scored twice.',
    'She is a senior.',
    'The senior’s project won.',
    'Senior’s Day is Friday.',
    'The seniors’ projects won.',
    'The first grade students visited.',
    'She teaches first grade.',
    'The 11th Grade Leadership Retreat is in May.',
    'The 10th Grade Honors Night is Friday.',
  ]);

  untouched('Jr. after a name is not a class year', [
    'Sam Ortega Jr. coached the team.',
    'Coach Sam Ortega Jr. spoke.',
    'Martin Luther King Jr. Day is Monday.',
    'The school closed for Martin Luther King Jr. Day.',
  ]);

  fixes('JV and varsity', [
    ['The junior varsity team won.', 'The JV team won.'],
    ['The jv team won.', 'The JV team won.'],
    ['She plays on junior varsity.', 'She plays on JV.'],
    ['The team beat Aragon in a junior varsity game.', 'The team beat Aragon in a JV game.'],
  ]);
  flags('JV in a quote or a name is a card', 'house.jv', [
    '“The junior varsity team was great,” Brooks said.',
    'The Junior Varsity team won.',
    'The J.V. team won.',
    'The Varsity team won.',
    'The JV and Varsity teams won.',
    'They watched Varsity Blues in class.',
    'The Varsity Club met Friday.',
    'Junior Varsity Night is Friday.',
  ]);
  untouched('JV and varsity, correctly written', [
    'The JV team won.',
    'The varsity team won.',
    'Varsity won.',
  ]);
});

// =========================================================================== STORY: NAME REFERENCES

describe('Story: names used correctly get no name alerts', () => {
  const stories = [
    'On Friday, senior Maya Brooks broke the school record.\n\n“I was nervous,” Brooks said.\n\nBrooks will run at state next month.',
    'Senior Maya Brooks broke the school record in the 400 meters on Friday.\n\n“I was nervous,” Brooks said. “But I trusted my training.”\n\nBrooks will run at the state meet next month.',
    'The club was started by chemistry teacher Dana Whitfield in 2019.\n\n“Students wanted it,” Whitfield said.\n\nWhitfield said 30 students attend.',
    'Chemistry teacher Dana Whitfield started the club in 2019.\n\n“Students wanted a place to build things,” Whitfield said.\n\nThe club meets in A112 on Wednesdays. Whitfield said 30 students attend.',
    'Principal Jane Okafor announced the new phone policy Monday.\n\n“Phones distract students,” Okafor said. Okafor said the policy starts in January.',
    'The meeting was run by principal Jane Okafor.\n\n“We need change,” Okafor said. Students lined up outside the principal’s office.',
    // Two people who share a last name: full names keep them apart.
    'The award went to junior Theo Park, 16, and senior Grace Park, 17.\n\n“We practice together,” Theo Park said.',
    'Junior Theo Park and senior Grace Park are siblings who both play tennis.\n\n“We practice together,” Theo Park said.',
    'Sophomore Mia Chen and junior Eli Chen are twins. “We’re close,” Mia Chen said. “Very close,” Eli Chen said.',
    // Possessives, apostrophes and hyphens.
    'The team is led by junior Kai O’Brien, 16.\n\n“We played well,” O’Brien said. O’Brien’s second goal came late.',
    'Senior Grace Park, 17, set up the first goal. Park’s pass was perfect. “I saw her run,” Park said.',
    'The team is led by junior Leo Martinez-Cruz.\n\n“We played well,” Martinez-Cruz said. Martinez-Cruz scored twice.',
    'Senior Leo Martinez-Cruz won the speech contest.\n\n“It was a surprise,” Martinez-Cruz said.',
    'Senior Ana de la Rosa painted the mural.\n\n“It took three weeks,” de la Rosa said.',
    'The award went to senior Ana de la Rosa.\n\n“It took weeks,” de la Rosa said. De la Rosa will paint another.',
    // Names that are also places.
    'The play stars junior Georgia Ruiz as Indiana Jones.\n\n“It is fun,” Ruiz said.',
    'Junior Georgia Ruiz led the team in scoring.\n\n“We kept fighting,” Ruiz said.',
    'The team is led by coach Sam Washington.\n\n“We need energy,” Washington said. The team flew to Washington in May.',
    'Senior Jordan Nevada, 17, won. “It was fun,” Nevada said.',
    // Jr.
    'Junior Sam Ortega Jr., 16, scored. “I love it,” Ortega said.',
    'The award went to coach Sam Ortega Jr. last week.\n\n“It is an honor,” Ortega said. Ortega’s team went 12-2.',
    'The award went to coach Sam Ortega Jr. last week.\n\n“It is an honor,” Ortega said. Sam Ortega Sr. was there.',
    // Several people.
    'Senior Maya Brooks spoke first. Senior Dana Lee spoke next. “It went well,” Brooks said. “I agree,” Lee said.',
    'They met senior Maya Brooks and senior Maya Ruiz. “It was fun,” Brooks said. “I agree,” Ruiz said.',
    'They met senior Maya Brooks on Friday. Brooks ran in the class of 2027 relay. “It’s my last year,” Brooks said.',
    'The coach, Dana Lee, called a timeout. “We were tired,” Lee said.',
    // The full name in a quote is the speaker’s words, not a second reference.
    'On Friday, senior Maya Brooks broke the school record.\n\n“Everyone kept yelling ‘Maya Brooks!’” teammate Ana Ruiz said.',
    // A headline repeats the full name; it isn’t the first reference.
    'Maya Brooks breaks the school record\n\nOn Friday, senior Maya Brooks broke the school record. “I was nervous,” Brooks said.',
    // A photo caption uses the full name again, as house style requires.
    'On Friday, senior Maya Brooks broke the school record. “I was nervous,” Brooks said.\nCaption: Senior Maya Brooks runs the 400 meters on Friday.',
    // A byline.
    'By Eli Hart\n\nOn Friday, senior Maya Brooks broke the school record. “I was nervous,” Brooks said.',
    // Adults follow the same rule.
    'The phone policy was written by vice principal Sam Ortega.\n\n“It took a year,” Ortega said. Ortega met with parents in May.',
    'Journalism adviser Kelly Moreau has taught at Burlingame for 12 years.\n\n“I love it,” Moreau said.',
  ];
  add(stories);
  it.each(stories)('%s', (text) => {
    expect(nameAlerts(text).map((i) => `${i.ruleId}: ${i.original}`)).toEqual([]);
    expect(safeIssues(text).map((i) => `${i.ruleId}: ${i.original}`)).toEqual([]);
  });
});

describe('Story: name misuse gets an alert, never a suggestion', () => {
  const misuse: Array<[string, string, string]> = [
    ['On Friday, senior Maya Brooks broke the school record.\n\n“I was nervous,” Brooks said.\n\nMaya Brooks will run at state next month.', 'house.last-name-after', 'Maya Brooks'],
    ['The club was started by chemistry teacher Dana Whitfield in 2019.\n\n“Students wanted it,” Whitfield said.\n\nDana Whitfield said 30 students attend.', 'house.last-name-after', 'Dana Whitfield'],
    ['Chemistry teacher Dana Whitfield started the club in 2019.\n\n“Students wanted a place to build things,” Whitfield said.\n\nDana Whitfield said 30 students attend.', 'house.last-name-after', 'Dana Whitfield'],
    ['Principal Jane Okafor announced the new phone policy Monday.\n\n“Phones distract students,” Okafor said. Jane Okafor said the policy starts in January.', 'house.last-name-after', 'Jane Okafor'],
    ['The meeting was run by Principal Jane Okafor.\n\n“We need change,” Okafor said. Jane Okafor said the change starts in January.', 'house.last-name-after', 'Jane Okafor'],
    ['The team is led by junior Kai O’Brien, 16.\n\n“We played well,” O’Brien said. Kai O’Brien’s second goal came late.', 'house.last-name-after', 'Kai O’Brien'],
    ['The team is led by junior Leo Martinez-Cruz.\n\n“We played well,” Martinez-Cruz said. Leo Martinez-Cruz scored twice.', 'house.last-name-after', 'Leo Martinez-Cruz'],
    ['Senior Leo Martinez-Cruz won the speech contest.\n\n“It was a surprise,” Martinez-Cruz said. Leo Martinez-Cruz will compete at state.', 'house.last-name-after', 'Leo Martinez-Cruz'],
    ['The award went to senior Ana de la Rosa.\n\n“It took weeks,” de la Rosa said. Ana de la Rosa will paint another.', 'house.last-name-after', 'Ana de la Rosa'],
    ['The award went to coach Sam Ortega Jr. last week.\n\n“It is an honor,” Ortega said. Sam Ortega Jr. thanked the team.', 'house.last-name-after', 'Sam Ortega'],
    ['“I was ready,” Brooks said. Senior Maya Brooks won the race on Friday.', 'house.full-name-first', 'Brooks'],
    ['“Students wanted it,” Whitfield said. Chemistry teacher Dana Whitfield started the club in 2019.', 'house.full-name-first', 'Whitfield'],
    ['The award went to junior Theo Park, 16, and senior Grace Park, 17.\n\n“We practice together,” Park said.', 'house.family-first-name', 'Park'],
    ['Sophomore Mia Chen, 15, and junior Eli Chen, 16, are cousins. Chen said they are close.', 'house.family-first-name', 'Chen'],
    ['The phone policy was written by vice principal Sam Ortega.\n\n“It took a year,” Ortega said. Sam Ortega met with parents in May.', 'house.last-name-after', 'Sam Ortega'],
  ];
  add(misuse.map(([t]) => t));
  it.each(misuse)('%s', (text, ruleId, original) => {
    const hit = nameAlerts(text).find((i) => i.ruleId === ruleId && i.original === original);
    expect(hit, `expected ${ruleId} on ${original}`).toBeDefined();
    expect(hit!.safe).toBe(false);
    expect(fixAll(text)).toBe(text);
  });

  it('Mr./Ms. on a second reference is a card', () => {
    const text = 'Chemistry teacher Dana Whitfield started the club in 2019.\n\n“Students wanted a place to build things,” Whitfield said.\n\nMs. Whitfield said 30 students attend.';
    add([text]);
    const hit = check(text).find((i) => i.ruleId === 'house.honorifics');
    expect(hit).toMatchObject({ safe: false, original: 'Ms. Whitfield' });
  });

  it('name alerts are off when the story is unknown', () => {
    const text = 'On Friday, senior Maya Brooks broke the school record.\n\n“I was nervous,” Brooks said.\n\nMaya Brooks will run at state next month.';
    expect(check(text, { names: false }).filter((i) => NAME_IDS.includes(i.ruleId))).toEqual([]);
  });
});

// =========================================================================== KNOWN BUGS

describe('KNOWN BUGS (engine)', () => {
  // WRONG SAFE SUGGESTIONS (severe). Each asserts the correct behavior, so it fails today.
  const wrongSafe: Fix[] = [
    // "12 graders" is a count of people who grade, not 12th graders. house.ts houseGrades: (?:th)? is optional.
    ['The 12 graders scored every essay by hand.', 'The 12 graders scored every essay by hand.'],
    ['About 10 graders read each AP exam.', 'About 10 graders read each AP exam.'],
    ['Each essay went to 9 graders.', 'Each essay went to 9 graders.'],
    // A shared "graders" after "and": the fix leaves "9th and sophomores".
    ['The 9th and 10th graders went.', 'The freshmen and sophomores went.'],
    ['The ninth and 10th graders went.', 'The freshmen and sophomores went.'],
    ['The 10th- and 11th-graders went.', 'The sophomores and juniors went.'],
    // An award's name is not a coach's title.
    ['She won the Head Coach Award.', 'She won the Head Coach Award.'],
    ['She won the Assistant Coach Award last year.', 'She won the Assistant Coach Award last year.'],
  ];
  add(wrongSafe.map(([t]) => t));
  it.each(wrongSafe)('WRONG SAFE: %s', (input, expected) => {
    expect(fixAll(input)).toBe(expected);
  });
  // New York is a stand-alone city that shares its state's name; the state is a card, never spelled out.
  add(['She flew to New York, N.Y., for the audition.']);
  it('WRONG SAFE (fixed): She flew to New York, N.Y., for the audition.', () => {
    expect(fixAll('She flew to New York, N.Y., for the audition.')).toBe('She flew to New York, N.Y., for the audition.');
  });
  // Fixed: handles and URLs are not words (engine.ts drops every hit inside a link).
  const links: Fix[] = [
    ['Follow the team at @burlingame.jv on Instagram.', 'Follow the team at @burlingame.jv on Instagram.'],
    ['Scores are posted at bhsathletics.org/jv each week.', 'Scores are posted at bhsathletics.org/jv each week.'],
  ];
  add(links.map(([t]) => t));
  it.each(links)('was WRONG SAFE: %s', (input, expected) => {
    expect(fixAll(input)).toBe(expected);
  });

  // Misses (minor).
  it.fails('miss: second full name after a sentence-start "Senior Maya Brooks" first reference', () => {
    const text = 'Senior Maya Brooks led the team.\n\nMaya Brooks scored again later.';
    expect(nameAlerts(text).map((i) => i.ruleId)).toContain('house.last-name-after');
  });
  it.fails('miss: shared last name when the first sentence starts with "Junior Theo Park"', () => {
    const text = 'Junior Theo Park, 16, and senior Grace Park, 17, both play tennis. “We practice together,” Park said.';
    expect(nameAlerts(text).map((i) => i.ruleId)).toContain('house.family-first-name');
  });
  it.fails('miss: capitalized job description after a capitalized department', () => {
    expect(ids('The award went to Math Teacher Dana Lee.')).toContain('ap.job-titles');
  });
  it.fails.each(['Our principle told students to leave.', 'The new principle said no.'])('miss: principle at a sentence start: %s', (text) => {
    expect(ids(text)).toContain('ap.principal');
  });
  it('miss: spaced abbreviation W. Va.', () => {
    expect(fixAll('She moved to Charleston, W. Va., in May.')).toBe('She moved to Charleston, West Virginia, in May.');
  });
});

// =========================================================================== INVARIANTS

describe('invariants on every input', () => {
  it.each(CORPUS)('%s', (text) => {
    const issues = check(text);
    for (const i of issues) {
      expect(i.start).toBeGreaterThanOrEqual(0);
      expect(i.end).toBeLessThanOrEqual(text.length);
      expect(i.start).toBeLessThan(i.end);
      expect(i.original).toBe(text.slice(i.start, i.end));
      if (i.safe) expect(typeof i.replacement).toBe('string');
      if (NAME_IDS.includes(i.ruleId)) expect(i.safe).toBe(false);
    }
    const safe = issues.filter((i) => i.safe).sort((a, b) => a.start - b.start);
    for (let k = 1; k < safe.length; k++) expect(safe[k].start).toBeGreaterThanOrEqual(safe[k - 1].end);
    const once = fixAll(text);
    expect(fixAll(once)).toBe(once);
  });
});
