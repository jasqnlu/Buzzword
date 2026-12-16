// Adversarial stress tests for dates, times and numbers (money, percent, ages, ordinals,
// numerals vs. words, ranges, phone and room numbers, years and decades).
//
// Policy these tests enforce: a SAFE suggestion must never be wrong. A miss, or a card
// (safe: false), is always better than a wrong suggestion. % is the default (AP since 2019),
// the weekday stays with the date ("Tuesday, Dec. 8"), and house rules override AP.
// All names are made up.

import { describe, expect, it } from 'vitest';
import { check, fixAll } from '../index';
import type { Settings } from '../types';

type Opts = Partial<Settings> | undefined;
/** [input, expected after all safe fixes] */
type Fix = [string, string];

const WORD: Partial<Settings> = { percentStyle: 'word' };

/** Every input used anywhere below, with its settings, for the invariant checks at the end. */
const ALL_INPUTS: Array<[string, Opts]> = [];
const remember = (text: string, settings?: Opts) => { ALL_INPUTS.push([text, settings]); };

const safeIssues = (text: string, settings?: Opts) => check(text, { settings }).filter((i) => i.safe);

/** Input -> exact output after all safe fixes. */
function fixes(name: string, cases: Fix[], settings?: Opts) {
  cases.forEach(([input]) => remember(input, settings));
  describe(`fixes: ${name}`, () => {
    it.each(cases)('%s', (input, expected) => {
      expect(fixAll(input, { settings })).toBe(expected);
    });
  });
}

/** Correct text: fixAll leaves it alone and nothing is offered as a safe suggestion. */
function unchanged(name: string, cases: string[], settings?: Opts) {
  cases.forEach((t) => remember(t, settings));
  describe(`unchanged: ${name}`, () => {
    it.each(cases)('%s', (input) => {
      expect(fixAll(input, { settings })).toBe(input);
      const safe = safeIssues(input, settings).map((i) => `${i.ruleId}: ${i.original} -> ${i.replacement}`);
      expect(safe).toEqual([]);
    });
  });
}

/** Questionable text: shown as a card for `ruleId`, never changed automatically. */
function cardOnly(name: string, ruleId: string, cases: string[], settings?: Opts) {
  cases.forEach((t) => remember(t, settings));
  describe(`card only: ${name}`, () => {
    it.each(cases)('%s', (input) => {
      const issue = check(input, { settings }).find((i) => i.ruleId === ruleId);
      expect(issue, `expected a ${ruleId} card`).toBeDefined();
      expect(issue!.safe).toBe(false);
      expect(fixAll(input, { settings })).toBe(input);
    });
  });
}

// ===================================================================== TIMES

fixes('times of day', [
  ['The dance starts at 7:00 p.m.', 'The dance starts at 7 p.m.'],
  ['The dance starts at 7 PM.', 'The dance starts at 7 p.m.'],
  ['The dance starts at 7pm.', 'The dance starts at 7 p.m.'],
  ['The dance starts at 7:30PM.', 'The dance starts at 7:30 p.m.'],
  ['The dance starts at 7 P.M.', 'The dance starts at 7 p.m.'],
  ['The bus leaves at 9am and returns at 3pm.', 'The bus leaves at 9 a.m. and returns at 3 p.m.'],
  ['Tutoring runs 9am-3pm on Fridays.', 'Tutoring runs 9 a.m.-3 p.m. on Fridays.'],
  ['The test starts at 8 a.m', 'The test starts at 8 a.m.'],
  ['Be here at 7:00 AM sharp.', 'Be here at 7 a.m. sharp.'],
  ['“Be here at 3 PM,” the coach said.', '“Be here at 3 p.m.,” the coach said.'],
  ['Practice ends at 5:00 PM on Friday.', 'Practice ends at 5 p.m. on Friday.'],
  ['The bus leaves at 6:15am.', 'The bus leaves at 6:15 a.m.'],
  ['Auditions begin at 10 A.M. in the theater.', 'Auditions begin at 10 a.m. in the theater.'],
  ['The quiz starts at 11 am.', 'The quiz starts at 11 a.m.'],
  ['The meeting is at 4:45 pm Tuesday.', 'The meeting is at 4:45 p.m. Tuesday.'],
  ['The rally runs from 3 to 5 PM.', 'The rally runs from 3 to 5 p.m.'],
  ['Doors open at 6:30 PM for the play.', 'Doors open at 6:30 p.m. for the play.'],
  ['Zero period starts at 7:05AM.', 'Zero period starts at 7:05 a.m.'],
  ['The robotics team works until 9:00 p.m. on weeknights.', 'The robotics team works until 9 p.m. on weeknights.'],
  ['Office hours are 2pm to 4pm.', 'Office hours are 2 p.m. to 4 p.m.'],
]);

fixes('noon and midnight', [
  ['Lunch is at 12 p.m.', 'Lunch is at noon.'],
  ['Lunch is at 12:00 p.m.', 'Lunch is at noon.'],
  ['The party ends at 12 noon.', 'The party ends at noon.'],
  ['Lunch starts at 12:00 noon.', 'Lunch starts at noon.'],
  ['Lunch starts at 12 Noon.', 'Lunch starts at noon.'],
  ['The office is open 12 p.m.-1 p.m.', 'The office is open noon-1 p.m.'],
  ['The rally starts at 12 PM in the quad.', 'The rally starts at noon in the quad.'],
]);

unchanged('correct times', [
  'The dance starts at 7 p.m.',
  'The dance starts at 7 p.m. Friday.',
  'Lunch is at noon.',
  'The lock-in ends at midnight.',
  'Tutoring runs 9-11 a.m. in the library.',
  'Tutoring runs 9 a.m. to 11 a.m. in the library.',
  'The show starts at 12:30 p.m.',
  'The meeting is at 3:15 p.m.',
  'The pep rally is 2:30-3:15 p.m.',
  'The meet starts at 3:30 p.m. Saturday at Mills.',
  'The meet starts at 3:30 p.m. on Saturday.',
  'The concert runs 7-9:30 p.m.',
  'The concert runs from 7 to 9:30 p.m.',
  'The office is open 8 a.m.-4 p.m.',
  'The office is open 10 a.m.-noon.',
  'Doors open at 6:45 p.m.',
  'The game kicks off at 7 p.m. in the stadium.',
  'School starts at 8:25 a.m. on Mondays.',
  'The 5K starts at 8 a.m.',
  'The August 5K race starts at 8 a.m.',
  'The game is Tuesday, Oct. 13, at 7 p.m.',
  'The vigil ends at 11:59 p.m. Friday.',
  'Practice runs from noon to 3 p.m.',
  'Students arrive at 7:45 a.m. and leave at 3:10 p.m.',
  'The quad clears out by 12:45 p.m.',
  'Late start days begin at 9:40 a.m.',
  'The bake sale opens at 10 a.m. Saturday, Dec. 12.',
  'The bus leaves at 5 a.m. sharp.',
  'Finals end at 11:30 a.m. each day.',
  'The livestream starts at 6 p.m. Thursday on YouTube.',
  'It was noon when the fire alarm went off.',
  'The library closes at 4:30 p.m.',
  'He woke up at 6 a.m. to study.',
  'The SAT starts at 8 a.m. and ends at noon.',
  'The concert, which starts at 7 p.m., is free.',
  'Is the game at 4 p.m. or 5 p.m.?',
  '“Practice starts at 3:30 p.m.,” the coach said.',
  'The parade runs 10 a.m.-2 p.m. on Burlingame Avenue.',
  'The fair runs from 9 a.m. to 3 p.m.',
  'The game went into a second overtime and ended at 10:15 p.m.',
]);

cardOnly('12 a.m. needs the day', 'house.noon-midnight', [
  'The party ends at 12 a.m.',
  'The party ends at 12 a.m. Saturday.',
  'The lock-in ends at 12:00 a.m.',
  'Lunch is at 12 p.m. Students eat in the quad.',
  'Lunch is at 12 p.m. Friday.',
]);
cardOnly('time without a.m. or p.m.', 'ap.time-no-ampm', [
  'The meeting is at 3:15.',
  'The meeting is at 3:00.',
]);
cardOnly('time said twice', 'ap.time-redundant', [
  'The game starts at 4 p.m. this afternoon.',
  'The meeting is at 10 a.m. this morning.',
]);
cardOnly('a.m. that might be part of a name', 'ap.times', [
  'The 5 AM Club meets in the library.',
  'The stream starts at 10 AM PT.',
  'The band covered “4 AM Drive” at the show.',
]);

// ===================================================================== PERCENT

fixes('percent, symbol (default)', [
  ['The survey found 45 percent of students sleep less than seven hours.', 'The survey found 45% of students sleep less than seven hours.'],
  ['The survey found 45 per cent of students sleep less than seven hours.', 'The survey found 45% of students sleep less than seven hours.'],
  ['The survey found 45 % of students sleep less than seven hours.', 'The survey found 45% of students sleep less than seven hours.'],
  ['“It was 45 percent,” Lee said.', '“It was 45%,” Lee said.'],
  ['Turnout rose .5 percent.', 'Turnout rose 0.5%.'],
  ['Turnout rose .5%.', 'Turnout rose 0.5%.'],
  ['The team gave 100 percent effort.', 'The team gave 100% effort.'],
  ['The team gave a 100 percent effort.', 'The team gave a 100% effort.'],
  ['Enrollment grew 1,000 percent.', 'Enrollment grew 1,000%.'],
  ['Enrollment grew 1.5 percent.', 'Enrollment grew 1.5%.'],
  ['Turnout rose from 40 percent to 55 percent.', 'Turnout rose from 40% to 55%.'],
  ['The tax is 9.25 percent.', 'The tax is 9.25%.'],
  ['About 62 percent of juniors take an AP class.', 'About 62% of juniors take an AP class.'],
  ['Only 8 percent of students bike to school.', 'Only 8% of students bike to school.'],
  ['The poll had a 4 percent margin of error.', 'The poll had a 4% margin of error.'],
  ['Prices at the student store rose 12 percent this year.', 'Prices at the student store rose 12% this year.'],
]);

fixes('percent, word setting', [
  ['The survey found 45% of students sleep less than seven hours.', 'The survey found 45 percent of students sleep less than seven hours.'],
  ['The survey found 45 per cent of students agree.', 'The survey found 45 percent of students agree.'],
  ['Only 5% voted.', 'Only 5 percent voted.'],
  ['Only 5 % voted.', 'Only 5 percent voted.'],
  ['Only 0.5% voted.', 'Only 0.5 percent voted.'],
  ['Nearly 100% of seniors applied.', 'Nearly 100 percent of seniors applied.'],
  ['The tax is 9.25%.', 'The tax is 9.25 percent.'],
], WORD);

unchanged('correct percents, symbol', [
  'The survey found 45% of students sleep less than seven hours.',
  'Turnout rose 0.5% this year.',
  'Forty-five percent of students voted.',
  'Prices rose 3 percentage points.',
  'She scored in the 90th percentile.',
  '“100 percent,” Lee said.',
  'The class listened to “99 Percent Invisible” in English.',
  'Turnout rose from 40% to 55%.',
  'The tax is 9.25%.',
  'About 30% of the 1,200 students voted.',
  'The survey of 400 students had a 5% margin of error.',
  'Roughly 1 in 4 seniors said they plan to take a gap year.',
  'Only 12% of the surveyed students said they read the news daily.',
  'The pass rate climbed to 87% after the new tutoring program.',
  'Fifty percent of the vote is needed to win.',
  'The percentage of students who vape fell.',
  'What percent of the budget goes to sports?',
  'She was in the top 1% of test takers.',
]);

unchanged('correct percents, word setting', [
  'The survey found 45 percent of students sleep less than seven hours.',
  'Only 5 percent voted.',
  'The survey found that 3.5 percent agree.',
  'Turnout rose 3 percentage points.',
  'Fifty percent of the vote is needed to win.',
], WORD);

cardOnly('percent starting a sentence', 'house.numeral-start', [
  '45% of students voted.',
  '45 percent of students voted.',
]);

// ===================================================================== MONEY

fixes('money', [
  ['The school spent 500 dollars on paint.', 'The school spent $500 on paint.'],
  ['The school spent $500 dollars on paint.', 'The school spent $500 on paint.'],
  ['Tickets cost $.50 each.', 'Tickets cost 50 cents each.'],
  ['Tickets cost $0.75 each.', 'Tickets cost 75 cents each.'],
  ['The fundraiser made 5 million dollars.', 'The fundraiser made $5 million.'],
  ['The fundraiser made $5 million dollars.', 'The fundraiser made $5 million.'],
  ['The fundraiser made 20 dollars.', 'The fundraiser made $20.'],
  ['Snacks cost $.99 at the student store.', 'Snacks cost 99 cents at the student store.'],
  ['Snacks cost $0.05 more this year.', 'Snacks cost 5 cents more this year.'],
  ['Snacks cost $0.10 more this year.', 'Snacks cost 10 cents more this year.'],
  ['She bought a 5 dollar ticket.', 'She bought a $5 ticket.'],
  ['The fee went from $.25 to $.50.', 'The fee went from 25 cents to 50 cents.'],
  ['The prize is 1 million dollars.', 'The prize is $1 million.'],
  ['The prize is 2.5 billion dollars.', 'The prize is $2.5 billion.'],
  ['The district has 2,250,000 dollars in reserve.', 'The district has $2,250,000 in reserve.'],
  ['Each club gets 300 dollars a year from the ASB.', 'Each club gets $300 a year from the ASB.'],
]);

fixes('millions and billions', [
  ['The district received $1,500,000 from the state.', 'The district received $1.5 million from the state.'],
  ['The donation was $1,500,000.00.', 'The donation was $1.5 million.'],
  ['It cost $2,000,000.00 total.', 'It cost $2 million total.'],
  ['It was $3,000,000,000.00.', 'It was $3 billion.'],
  ['The district received $2,000,000 from the state.', 'The district received $2 million from the state.'],
  ['The video has 1,000,000 views.', 'The video has 1 million views.'],
  ['The school raised $1,200,000 for the gym.', 'The school raised $1.2 million for the gym.'],
  ['The state budget is $1,000,000,000.', 'The state budget is $1 billion.'],
  ['“We raised $2,000,000,” Lee said.', '“We raised $2 million,” Lee said.'],
  ['The city has 3,500,000 residents.', 'The city has 3.5 million residents.'],
  ['The team raised $10,500,000.', 'The team raised $10.5 million.'],
  ['The team raised $100,000,000.', 'The team raised $100 million.'],
  ['The bond measure would raise $45,000,000 for repairs.', 'The bond measure would raise $45 million for repairs.'],
]);

unchanged('correct money', [
  'The district received $1.5 million from the state.',
  'Tickets cost 50 cents each.',
  'Tickets cost $5 each.',
  'Tickets cost $5.50 each.',
  'Tickets cost $1.05 each.',
  'Tickets cost $10.50 each.',
  'Tickets are 5 Canadian dollars.',
  'Tickets cost $0.00 for students.',
  'The budget grew from $3 million to $3.4 million.',
  'The ASB budget is $25,000.',
  'The drive raised $3,400.',
  'We counted 1,500,000.00 grains.',
  'It was $1,500,000.50.',
  'Prom tickets cost $85 with an ASB card and $95 without.',
  'The robotics team needs $12,000 to travel to Houston.',
  'The district faces a $4.2 million deficit.',
  'Parking permits went up to $120 a semester.',
  'The car wash raised more than $900.',
  'A dollar doesn’t buy much at the student store.',
  'Two dollars of every ticket goes to the band.',
  'The Dollar Tree near campus closed.',
  'Students raised $2 billion? No, $2,000.',
  'The grant covers $50,000 of the $75,000 cost.',
]);

cardOnly('money a fix could misread', 'ap.money', [
  '“It cost 20 dollars,” Lee said.',
  'Tickets cost 5 dollars and 50 cents.',
]);

// ===================================================================== DATES

fixes('months with a date', [
  ['The game is Tuesday, December 8.', 'The game is Tuesday, Dec. 8.'],
  ['The game is on December 8th.', 'The game is on Dec. 8.'],
  ['The game is Dec 8.', 'The game is Dec. 8.'],
  ['The game is Sep. 8.', 'The game is Sept. 8.'],
  ['Applications open Jun. 5.', 'Applications open June 5.'],
  ['Applications open Jul 5.', 'Applications open July 5.'],
  ['Seniors graduate on June 4th.', 'Seniors graduate on June 4.'],
  ['The game is on Tuesday, December 8, at Mills.', 'The game is on Tuesday, Dec. 8, at Mills.'],
  ['The deadline is Sept 11.', 'The deadline is Sept. 11.'],
  ['Classes resume Jan 5.', 'Classes resume Jan. 5.'],
  ['Classes resume January 5th, 2027.', 'Classes resume Jan. 5, 2027.'],
  ['Classes resume Jan. 5th, 2027, after break.', 'Classes resume Jan. 5, 2027, after break.'],
  ['Prom is Apr 18.', 'Prom is April 18.'],
  ['Prom is April 18th.', 'Prom is April 18.'],
  ['The deadline was Feb 29.', 'The deadline was Feb. 29.'],
  ['The Sept. 11th attacks happened before students were born.', 'The Sept. 11 attacks happened before students were born.'],
  ['The May 3rd deadline passed.', 'The May 3 deadline passed.'],
  ['On August 21st the team left.', 'On Aug. 21 the team left.'],
  ['The game is Saturday, October 3rd, at 1 p.m.', 'The game is Saturday, Oct. 3, at 1 p.m.'],
  ['The game is Saturday, Oct 3, at 1 p.m.', 'The game is Saturday, Oct. 3, at 1 p.m.'],
  ['Registration closes August 1.', 'Registration closes Aug. 1.'],
  ['Registration closes Aug 1st.', 'Registration closes Aug. 1.'],
  ['The festival is Nov 20-22.', 'The festival is Nov. 20-22.'],
  ['The festival is November 20-22.', 'The festival is Nov. 20-22.'],
  ['The school opened September 8, 1923.', 'The school opened Sept. 8, 1923.'],
  ['The school opened Sep 8, 1923.', 'The school opened Sept. 8, 1923.'],
  ['The school opened on Sept. 8th, 1923.', 'The school opened on Sept. 8, 1923.'],
  ['The ceremony was Jul. 12.', 'The ceremony was July 12.'],
  ['The ceremony was Mar. 12.', 'The ceremony was March 12.'],
  ['The ceremony was Mar 12.', 'The ceremony was March 12.'],
  ['Homecoming is October 16.', 'Homecoming is Oct. 16.'],
  ['The SAT is on November 7th.', 'The SAT is on Nov. 7.'],
  ['Winter formal is January 23 in the gym.', 'Winter formal is Jan. 23 in the gym.'],
  ['The blood drive is Wednesday, February 10.', 'The blood drive is Wednesday, Feb. 10.'],
]);

fixes('months with only a year', [
  ['The game was in Dec. 2025.', 'The game was in December 2025.'],
  ['The game was in December, 2025.', 'The game was in December 2025.'],
  ['The Jan 2026 meeting was canceled.', 'The January 2026 meeting was canceled.'],
  ['In Aug. 2026 the gym opened.', 'In August 2026 the gym opened.'],
  ['The gym opened in Mar 2026.', 'The gym opened in March 2026.'],
  ['Graduation is in Jun 2027.', 'Graduation is in June 2027.'],
  ['The concert is in Feb. 2027.', 'The concert is in February 2027.'],
  ['The concert is in Feb, 2027.', 'The concert is in February 2027.'],
  ['The new schedule starts in Sept. 2027.', 'The new schedule starts in September 2027.'],
]);

unchanged('correct dates and month lookalikes', [
  'The game is Tuesday, Dec. 8.',
  'The game is on Dec. 8, 2026, at Mills.',
  'The game is Sept. 8.',
  'The game was in December 2025.',
  'The play runs Dec. 4-6.',
  'Seniors graduate June 4.',
  'Spring break is March 30-April 3.',
  'The fall play opens Nov. 13.',
  'The Fall play opens Nov. 13.',
  'Finals are Dec. 14-18.',
  'The Sept. 11 attacks happened before students were born.',
  'The band played “September” at halftime.',
  'Graduation is in June 2027.',
  'The school year ends in May.',
  'The Augusta 5 tournament is Friday.',
  'Marching band traveled 4 miles.',
  'Junior 5 placed first.',
  'Students may submit essays until Friday.',
  'May I borrow your notes?',
  'They will march to City Hall on Saturday.',
  'The band will march 4 miles in the parade.',
  'Students May 5 times as often.',
  'The group will March 2 miles.',
  '“May 3 be the day,” Lee said.',
  'Since June 30 students have signed up.',
  'Between April 3 and April 10 students can vote.',
  'In June 2026 students voted.',
  'The Dec. 8 game was postponed.',
  'The game moved from Dec. 8 to Dec. 10.',
  'The book fair runs Nov. 3-7.',
  'The book fair runs Nov. 3 to Nov. 7.',
  'The concert is in February 2027.',
  'The concert is Feb. 12.',
  'The school opened Sept. 8, 1923.',
  'The election is Nov. 3, 2026.',
  'The ceremony was July 12.',
  'Registration closes Aug. 1.',
  'Homecoming is Friday, Oct. 16, at 7 p.m.',
  'The blood drive is Wednesday, Feb. 10, in the gym.',
  'Prom is Saturday, May 15, at the Hyatt.',
  'AP exams run May 4-15.',
  'Graduation is June 10 at the football field.',
  'Winter break runs Dec. 21-Jan. 1.',
  'The mock trial team competes Feb. 6 and Feb. 13.',
  'The district set the first day for Aug. 12.',
  'In March the team went 8-2.',
  'March Madness brackets filled the classroom whiteboard.',
  'The club sold out of May Day flowers.',
  'June Ortiz, a junior, organized the drive.',
  'Coach Jan Ortiz called a timeout.',
  'The marching band will march in the Rose Parade.',
  'They might march 3 miles to the beach.',
  'She may win the scholarship.',
  'The class went on an August trip to Yosemite.',
  'Students watched a documentary about the March on Washington.',
  'The Oct. 9 rally drew 300 students.',
  'Each April the club plants trees.',
  'The team’s record in October was 6-1.',
  'The 27th annual Spring Fling is Friday.',
  'He scored his 100th point Friday.',
  'The game is Oct.5.',
  'Black Friday, Nov. 27, is the busiest shopping day.',
  'Daylight saving time ends Nov. 1.',
  'The board meets the second Tuesday of each month.',
]);

cardOnly('ordinal before a capitalized name', 'ap.date-ordinal', [
  'The Oct. 7th Foundation donated books.',
]);
cardOnly('month before a capitalized name', 'ap.month-abbrev', [
  'The September 11 Memorial drew visitors.',
]);

// ===================================================================== DECADES AND YEARS

fixes('decades', [
  ['Grandparents remember the 1980\'s.', 'Grandparents remember the 1980s.'],
  ['Grandparents remember the \'80\'s.', 'Grandparents remember the ’80s.'],
  ['The 1990’s, Lee said, were great.', 'The 1990s, Lee said, were great.'],
  ['The theme was the 1970\'s and 1980s.', 'The theme was the 1970s and 1980s.'],
  ['Spirit week ended with a nod to the 2000\'s.', 'Spirit week ended with a nod to the 2000s.'],
]);

unchanged('correct decades and years', [
  'The school opened in the 1990s.',
  'Music from the \'90s filled the gym.',
  'Music from the ’90s filled the gym.',
  'Grandparents remember the 1980s.',
  'The cast performed “That ’70s Show” sketches.',
  'The 1920s building was renovated.',
  'The 1920s-era building was renovated.',
  'The building dates to the mid-1920s.',
  'The \'20s style was popular.',
  'Students in their 20s attended.',
  'The 1900s were long ago.',
  'The 2000s brought smartphones.',
  'In 2026, the school added a new gym.',
  '2026 was a strong year for the team.',
  '1923 marked the year the school opened.',
  'In 1923 the school opened.',
  'The school opened in 1923.',
  'The class of 2027 raised money.',
  'The Class of 2027 raised money.',
  'The Class of ’27 sold shirts.',
  'The 2026-27 school year starts Aug. 12.',
  'The 2026-2027 school year starts Aug. 12.',
  'The school turned 100 this year.',
  'The school celebrated its 100th anniversary.',
  'The early 2010s saw the first Chromebooks on campus.',
  'The gym was built in the late 1960s.',
  'Her parents graduated in 1998 and 2001.',
  'From 2019 to 2022, the program was paused.',
  'The 2028 Olympics will be in Los Angeles.',
  'Seniors born in 2009 can vote this year.',
]);

cardOnly('decade apostrophe that might be possessive', 'house.decades', [
  'Music from the 1990\'s filled the gym.',
  'Music from the \'90\'s filled the gym.',
  'That was the 1990’s biggest hit.',
  'The Class of 2030\'s prom is in May.',
  'The \'60\'s were loud.',
  'The 1960\'s were loud.',
  'That 1970\'s show was popular.',
]);

// ===================================================================== AGES, COUNTS, ORDINALS

unchanged('correct ages', [
  'A 16-year-old junior won the contest.',
  'The junior is 16 years old.',
  'The junior, 16, won the contest.',
  'Senior Ava Park, 17, won.',
  'The 18-year-olds can vote.',
  'Five-year-old Mia Chen sang.',
  'She is 5 years old.',
  'He has a 5-year-old sister.',
  'The 15-year-old sophomore made varsity.',
  'Volunteers read to 7-year-olds at the library.',
  'The program is open to students 14 and older.',
  'The 100-year-old oak tree fell.',
  'Students under 18 need a permission slip.',
]);

cardOnly('ages with missing hyphens', 'ap.ages', [
  'The 16 year old junior won the contest.',
  'The 16-year old junior won the contest.',
  'The 18 year olds can vote.',
  'She is five years old.',
]);

unchanged('correct counts, ordinals and sports numbers', [
  'The club has three members.',
  'The club has 12 members.',
  'The team won 10 games this season.',
  'She finished first in the 100-meter dash.',
  'She finished 1st in the 100-meter dash.',
  'The team placed 2nd at CCS.',
  'More than 200 students attended.',
  'The 5-foot-10 guard scored 22 points.',
  'The race is 5 kilometers.',
  'The team is No. 1 in the league.',
  'They went 12-3 in league play.',
  'The vote was 12 to 9.',
  'The vote was 12-9.',
  'The board voted 4 to 1.',
  'The vote was 4-1.',
  'The board voted 4-1 to approve the plan.',
  'The team won 10 to 12 games each year.',
  'The 1st Street fair is Saturday.',
  'The class ran 3 miles.',
  'Temperatures hit 90 degrees.',
  'The 400-meter relay team won.',
  'She ran the 1,600-meter race.',
  'He threw a 40-yard pass.',
  'He threw a forty-yard pass.',
  'The ball was on the 5 yard line.',
  'The team gained 9 yards.',
  'The play was a 9-yard gain.',
  'She scored 1,000 career points.',
  'She scored her 1,000th career point.',
  'The first-place team gets a trophy.',
  'The 1st place team gets a trophy.',
  'The team is the No. 3 seed.',
  'The Panthers beat Aragon 3-2 on Friday.',
  'Burlingame won 28-14 against Mills.',
  'The final score was 56-49.',
  'The Panthers won 6-0 in a shutout.',
  'The Panthers built a 21-point lead.',
  'The 4x100 relay team set a record.',
  'He made a 3-pointer at the buzzer.',
  'She went 3-for-4 at the plate.',
  'The team took a 1-0 lead.',
  'The JV team lost 2-1 in overtime.',
  'The girls water polo team won 11-9 at Menlo.',
  'Burlingame rallied from a 14-0 deficit.',
  'The relay finished in 3:42.18.',
  'The varsity team is 8-2 in league and 15-6 overall.',
  'The team scored 15 runs in the fifth inning.',
  'She hit two home runs in the sixth inning.',
  'The 21st century brought new challenges.',
  'The second half started at 8:05 p.m.',
  'The 10th annual film festival screened 14 films.',
  'About 2/3 of students voted.',
  'The average GPA was 3.75.',
  'She earned a 4.0 GPA.',
  'She batted .412 this season.',
  'The team finished with a .500 record.',
  'The recipe calls for 1 1/2 cups of flour.',
  'Nearly one-third of students take the bus.',
  'The pool is 25 yards long.',
  'The team traveled 2,400 miles to the tournament.',
  'Roughly 1,450 students attend the school.',
]);

cardOnly('small numbers that might be spelled out', 'ap.small-numbers', [
  'The club has 3 members.',
  'The club has 3 new members.',
  'The team scored 3 goals.',
]);
cardOnly('over with a number', 'house.more-than', [
  'Over 200 students attended.',
  'The ball sailed over two defenders.',
]);
cardOnly('scores written with to', 'ap.scores', [
  'The team won 28 to 14.',
  'The team won 28 to 14 on Friday.',
  'The score was 3 to 2.',
  'The Panthers beat Aragon 3 to 2.',
]);
cardOnly('rankings with #', 'ap.rank', [
  'The #1 team in the league visits Friday.',
  'The number one seed hosts the game.',
]);

// ===================================================================== ADDRESSES, ROOMS, PHONES, NAMES WITH NUMBERS

fixes('street addresses', [
  ['The office is at 400 Carolan Avenue.', 'The office is at 400 Carolan Ave.'],
  ['The house is at 12 Oak Rd.', 'The house is at 12 Oak Road.'],
  ['The house is at 12 Oak Dr. in Hillsborough.', 'The house is at 12 Oak Drive in Hillsborough.'],
  ['The house is at 12 Oak Ln.', 'The house is at 12 Oak Lane.'],
  ['The parade goes down 123 5th Ave.', 'The parade goes down 123 Fifth Ave.'],
  ['She lives at 12 1st St.', 'She lives at 12 First St.'],
  ['The cafe is on Burlingame Ave.', 'The cafe is on Burlingame Avenue.'],
  ['The fundraiser is at 1219 Howard Avenue on Saturday.', 'The fundraiser is at 1219 Howard Ave. on Saturday.'],
]);

unchanged('correct addresses, rooms, phones and numbered names', [
  'The office is at 400 Carolan Ave.',
  'The school is at 1 Mangini Way in Burlingame.',
  'The parade goes down 5th Avenue.',
  'The library is on Primrose Road.',
  'The cafe is at 1219 Burlingame Ave.',
  'The cafe is on Burlingame Avenue.',
  'She lives on First Street.',
  'She lives at 12 First St.',
  'She lives at 120 N. Main St.',
  'Class meets in A112.',
  'The meeting is in B204.',
  'Call the office at 650-558-2800.',
  'Call the office at (650) 558-2800.',
  'Call the office at 558-2800.',
  'Call 988 for help.',
  'Call 1-800-273-8255 for help.',
  'She read “Fahrenheit 451” for English class.',
  'The class watched “12 Angry Men” on Friday.',
  'The class watched “Apollo 13” on Friday.',
  'The class read Chapter 11 on Friday.',
  'Students received iPhone 15 cases.',
  'The lab upgraded to Windows 11.',
  'The district ended COVID-19 testing.',
  'The district serves K-12 students.',
  'She joined the 4-H club.',
  'The store is open 24/7.',
  'The song cracked the Top 10.',
  'Stanford plays in the Pac-12.',
  'Traffic backed up on Highway 101.',
  'Traffic backed up on Interstate 280.',
  'The class built a 3D printer.',
  'The phone has 5G service.',
  'The school follows Title IX.',
  'Voters passed Proposition 28.',
  'The 49ers practiced at Levi’s Stadium.',
  'The drive raised $3.4K.',
  'The SamTrans 292 bus stops near campus.',
  'Caltrain’s Burlingame station is a short walk away.',
  'The band played “25 or 6 to 4” at halftime.',
  'Students read “1984” in sophomore English.',
  '“We scored 3 goals in 10 minutes,” Lee said.',
  '“It was the best 90 minutes of my life,” Patel said.',
]);

cardOnly('room numbers', 'house.room-number', [
  'Class meets in Room A-112.',
  'Class meets in room 112.',
  'Room 112 is closed.',
  'The meeting is in Room 214.',
  'The meeting is in room B204.',
]);

// ===================================================================== LONGER PASSAGES

const PASSAGES = [
  'The Panthers beat Aragon 3-2 on Friday, Oct. 16, in front of more than 800 fans. Senior Maya Rios, 17, scored twice in the second half.',
  'The ASB approved a $42,000 budget at its Tuesday meeting. About 35% of the money goes to dances, and $8,500 goes to clubs.',
  'Prom is Saturday, May 15, from 8 p.m. to midnight at the Hyatt. Tickets cost $85 with an ASB card and go on sale April 19.',
  'According to a survey of 412 students, 61% said they sleep less than seven hours a night. Only 9% said they get nine hours.',
  'The school opened in 1923. In the 1960s, the district added the science wing, and in 2019 it rebuilt the theater for $12.6 million.',
  'Junior Theo Park, 16, finished first in the 1,600-meter run with a time of 4:31.07. The 4x400 relay team placed 2nd.',
  'Winter break runs Dec. 21-Jan. 1. Classes resume Monday, Jan. 4, at 8:25 a.m.',
  'Tutoring runs 3:15-4:30 p.m. Mondays through Thursdays in A112. It’s free.',
  'The board voted 4-1 on Dec. 8 to move the start time to 8:30 a.m. next fall.',
  'The robotics team needs $12,000 to travel to the world championship in Houston on April 21.',
];
unchanged('longer passages', PASSAGES);

// ===================================================================== KNOWN BUGS (engine)
// Each of these fails today. it.fails keeps the suite green; when one starts passing, vitest
// reports it so the case can move up into the regular sections.

describe('KNOWN BUGS (engine)', () => {
  const stays = (t: string) => {
    expect(fixAll(t)).toBe(t);
    expect(safeIssues(t).map((i) => `${i.ruleId}: ${i.original} -> ${i.replacement}`)).toEqual([]);
  };

  // SEVERE: a count after a month name is read as a day of the month (ap.month-abbrev, ap.ts DATE_RE).
  const MONTH_COUNTS = [
    'In August 2,000 students attended the fair.',
    'In October 1,500 fans packed the stadium.',
    'In August 15 students joined the robotics club.',
    'By January 20 teams had entered the tournament.',
    'In December 10 seniors received scholarships.',
    'In September 12 new teachers started.',
    'Since October 2 students have quit the team.',
  ];
  MONTH_COUNTS.forEach((t) => remember(t));
  it.each(MONTH_COUNTS)('month + count is not a date: %s', stays);

  // SEVERE: "By October, 2026 had ..." -- the comma isn't between a month and its year here.
  remember('By October, 2026 had already broken records.');
  it('month-year comma that belongs to the sentence', () => stays('By October, 2026 had already broken records.'));

  // SEVERE: $0.25 million becomes "25 cents million" (ap.money cents branch ignores million/billion).
  remember('The grant was $0.25 million.');
  it('cents before million', () => stays('The grant was $0.25 million.'));

  // MINOR (incomplete fix): only the first ordinal in a date range is removed.
  remember('Finals are Dec. 14th-18th.');
  it('both ordinals in a date range', () => expect(fixAll('Finals are Dec. 14th-18th.')).toBe('Finals are Dec. 14-18.'));

  // NOISE: correct addresses ending a sentence get a safe "suggestion" whose replacement equals the original.
  const NOOP_ADDRESSES = [
    'The office is at 1 Mangini Way.',
    'The house is at 12 Oak Road.',
    'The house is at 12 Oak Lane.',
  ];
  NOOP_ADDRESSES.forEach((t) => remember(t));
  it.each(NOOP_ADDRESSES)('no no-op safe issue: %s', stays);
});

describe('KNOWN NOISE (cards on correct text)', () => {
  const noCard = (t: string, ruleId: string) => expect(check(t).map((i) => i.ruleId)).not.toContain(ruleId);
  const CASES: Array<[string, string]> = [
    ['Winter break is Dec. 21-Jan. 1.', 'house.numeral-start'],
  ];
  CASES.forEach(([t]) => remember(t));
  it.fails.each(CASES)('%s (%s)', noCard);
  const FIXED: Array<[string, string]> = [
    ['She ran a 4:59 mile at the meet.', 'ap.time-no-ampm'],
    ['The pastor read John 3:16 aloud.', 'ap.time-no-ampm'],
  ];
  FIXED.forEach(([t]) => remember(t));
  it.each(FIXED)('%s (%s)', noCard);
});

// ===================================================================== INVARIANTS (every input above)

describe('invariants', () => {
  const rows = ALL_INPUTS.map(([t, s]) => [t, s] as [string, Opts]);
  it.each(rows)('%s', (text, settings) => {
    const issues = check(text, { settings });
    for (const i of issues) {
      expect(i.original, `${i.ruleId} original`).toBe(text.slice(i.start, i.end));
      expect(i.start).toBeLessThanOrEqual(i.end);
    }
    const once = fixAll(text, { settings });
    expect(fixAll(once, { settings }), 'fixAll is idempotent').toBe(once);
    const safe = issues.filter((i) => i.safe).sort((a, b) => a.start - b.start);
    for (let k = 1; k < safe.length; k++) {
      expect(safe[k].start, `${safe[k - 1].ruleId} overlaps ${safe[k].ruleId}`).toBeGreaterThanOrEqual(safe[k - 1].end);
    }
  });
});
