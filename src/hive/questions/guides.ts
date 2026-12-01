// Questions for the alert rules in src/engine/rules/guides.ts. %c becomes a club name.

import { pick } from '../rng';
import type { QuestionSource } from './types';
import { CLUBS, question, slot } from './words';

type Row = [before: string, wrong: string, right: string, other: string, after: string];

const ROWS: Record<string, Row[]> = {
  'ap.ages': [
    ['The %c met a ', 'five-year-old', '5-year-old', '5 year old', ' reader.'], ['A ', 'nine-year-old', '9-year-old', '9 year old', ' visitor joined the %c.'],
    ['The %c helped a ', '6 year old', '6-year-old', 'six-year-old', ' swimmer.'], ['The %c adviser has a ', 'seven-year-old', '7-year-old', '7 year old', ' dog.'], ['The %c leader is ', 'sixteen years old', '16 years old', 'sixteen-years-old', '.'],
  ],
  'ap.measurements': [
    ['The %c built a ', '6 foot', '6-foot', '6 feet', ' wall.'],
    ['The %c ran a ', 'three-mile', '3-mile', '3 miles', ' race.'],
    ['The %c carried a ', '9 pound', '9-pound', '9 pounds', ' box.'],
    ['The %c banner is ', 'six', '6', 'Six', ' feet long.'], ['The %c walked ', 'three', '3', 'Three', ' miles.'], ['The %c collected ', 'nine', '9', 'Nine', ' pounds of cans.'],
    ['It was ', 'eighty', '80', 'Eighty', ' degrees when the %c met.'], ['It was ', '0', 'zero', '00', ' degrees on the %c trip.'],
  ],
  'ap.yardage': [
    ['The %c watched the ball land on the ', 'nine-yard', '9 yard', '9-yard', ' line.'],
    ['The %c photographed the ', '5-yard', '5 yard', 'five-yard', ' line.'],
    ['The %c cheered a ', 'nine-yard', '9-yard', '9 yards', ' gain.'], ['The %c filmed a ', 'five-yard', '5-yard', '5 yards', ' run.'], ['A ', 'six-yard', '6-yard', '6 yards', ' pass thrilled the %c.'],
    ['The %c photographed an ', 'eight-yard', '8-yard', '8 yards', ' touchdown.'], ['The team lost ground on a ', 'four-yard', '4-yard', '4 yards', ' loss as the %c watched.'],
  ],
  'ap.scores': [
    ['Burlingame won ', '28 to 14', '28-14', '28 and 14', ' on the day the %c met.'], ['The %c lost ', '5 to 2', '5-2', '5 and 2', '.'], ['Burlingame fell ', '21 to 7', '21-7', '21 and 7', ', the %c said.'],
    ['The %c won ', '3 to 1', '3-1', '3 and 1', '.'], ['The final score was ', '48 to 45', '48-45', '48 and 45', ', the %c reported.'],
  ],
  'ap.rank': [
    ['The %c beat the ', 'number one', 'No. 1', '#1', ' team.'], ['The %c is the ', '#2', 'No. 2', 'number two', ' seed.'], ['Time is the ', 'number one', 'No. 1', '#1', ' reason people leave the %c.'],
    ['It was the %c’s ', 'number three', 'No. 3', '#3', ' song.'], ['Safety is the %c’s ', '#1', 'No. 1', 'number one', ' priority.'],
  ],
  'ap.no-en-dash': [
    ['The %c won ', '21 - 7', '21-7', '21 -7', '.'],
    ['The %c festival runs March ', '3 - 5', '3-5', '3 -5', '.'],
    ['The %c event runs Jan. ', '1–4', '1-4', '1 – 4', '.'], ['The %c meets from ', '9–11', '9-11', '9 – 11', ' a.m.'], ['The %c won ', '28–14', '28-14', '28 – 14', '.'],
    ['The %c trip is Feb. ', '6–8', '6-8', '6 – 8', '.'], ['Read pages ', '20–25', '20-25', '20 – 25', ' before the %c meets.'],
  ],
  'ap.job-titles': [
    ['The %c met ', 'Professor', 'professor', 'PROFESSOR', ' Maya Cole.'], ['The %c thanked ', 'Librarian', 'librarian', 'LIBRARIAN', ' Dana Ruiz.'], ['The %c spoke with ', 'Counselor', 'counselor', 'COUNSELOR', ' Sam Ortega.'],
    ['The %c honored ', 'Custodian', 'custodian', 'CUSTODIAN', ' Alex Moreno.'], ['The %c wrote to ', 'Teacher', 'teacher', 'TEACHER', ' Maya Brooks.'],
  ],
  'ap.title-after-name': [
    ['Maya Cole, ', 'President', 'president', 'PRESIDENT', ' of the %c, spoke.'], ['Dana Ruiz, ', 'Director', 'director', 'DIRECTOR', ' of the %c, agreed.'], ['Sam Ortega, ', 'Captain', 'captain', 'CAPTAIN', ' of the team, joined the %c.'],
    ['Alex Moreno, ', 'Principal', 'principal', 'PRINCIPAL', ' of the school, met the %c.'], ['Maya Brooks, ', 'Mayor', 'mayor', 'MAYOR', ' of the city, thanked the %c.'],
  ],
  'ap.degrees': [
    ['The %c adviser has a ', 'masters degree', 'master’s degree', 'masters’ degree', '.'], ['The %c adviser earned a ', 'bachelors degree', 'bachelor’s degree', 'bachelors’ degree', '.'], ['The %c founder has an ', 'associate’s degree', 'associate degree', 'associates degree', '.'],
    ['The %c coach finished a ', 'bachelor degree', 'bachelor’s degree', 'bachelors degree', '.'], ['The %c guest earned a ', 'master degree', 'master’s degree', 'masters degree', '.'],
  ],
  'ap.acronym-parens': [
    ['The %c joined the ', 'Student Leadership Council (SLC)', 'Student Leadership Council', 'SLC', '.'], ['The %c met the ', 'Parent Teacher Group (PTG)', 'Parent Teacher Group', 'PTG', '.'], ['The ', 'Music Boosters (MB)', 'Music Boosters', 'MB', ' helped the %c.'],
    ['The %c wrote to the ', 'Green Schools Network (GSN)', 'Green Schools Network', 'GSN', '.'], ['The ', 'Bay Debate League (BDL)', 'Bay Debate League', 'BDL', ' hosted the %c.'],
  ],
  'ap.holidays': [
    ['The %c will not meet on ', 'President’s Day', 'Presidents Day', 'Presidents’ Day', '.'], ['The %c planned a ', 'New Years Eve', 'New Year’s Eve', 'New Years’ Eve', ' party.'], ['The %c met on ', 'Indigenous People’s Day', 'Indigenous Peoples Day', 'Indigenous Peoples’ Day', '.'],
    ['The %c pulled a prank on ', 'April Fool’s Day', 'April Fools’ Day', 'April Fools Day', '.'], ['The %c marked ', 'black history month', 'Black History Month', 'Black history month', '.'],
  ],
  'ap.last-next-day': ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map((d, i): Row =>
    (i % 2 ? ['The %c met ', `last ${d}`, d, `last ${d.toLowerCase()}`, '.'] : ['The %c will meet ', `next ${d}`, d, `next ${d.toLowerCase()}`, '.'])),
  'ap.street-plural': [
    ['The %c met at Sixth and Seventh ', 'Streets', 'streets', 'STREETS', '.'], ['The %c parade crossed Oak and Elm ', 'Streets', 'streets', 'STREETS', '.'], ['The %c cleaned Park and Bloom ', 'Avenues', 'avenues', 'AVENUES', '.'],
    ['The %c walked along Pine and Cedar ', 'Roads', 'roads', 'ROADS', '.'], ['The %c met near Lake and Hill ', 'Drives', 'drives', 'DRIVES', '.'],
  ],
  'ap.prefixes': [
    ['The %c asked everyone to ', 'co-operate', 'cooperate', 'co operate', '.'],
    ['The %c invited a ', 'pre-eminent', 'preeminent', 'pre eminent', ' scientist.'],
    ['The %c called the rule ', 'unAmerican', 'un-American', 'unamerican', '.'],
    ['The %c held a ', 'pre-season', 'preseason', 'pre season', ' meeting.'], ['The %c will ', 're-schedule', 'reschedule', 're schedule', ' it.'], ['The %c hosted a ', 'post-game', 'postgame', 'post game', ' meal.'],
    ['Members hope to ', 're-elect', 'reelect', 're elect', ' the %c president.'], ['The %c had to ', 're-write', 'rewrite', 're write', ' its rules.'],
  ],
  'ap.sports-words': [
    ['The %c performed at ', 'half-time', 'halftime', 'half time', '.'], ['The %c painted the ', 'endzone', 'end zone', 'End-Zone', '.'], ['The %c interviewed the ', 'quarter-back', 'quarterback', 'quarter back', '.'],
    ['The %c plays ', 'e-sports', 'esports', 'eSports', ' on Fridays.'], ['The %c watched the ', 'play-off', 'playoff', 'play off', ' game.'],
  ],
  'ap.tech-names': [
    ['The %c has a ', 'youtube', 'YouTube', 'Youtube', ' channel.'], ['The %c lost its ', 'wifi', 'Wi-Fi', 'WiFi', ' connection.'], ['The %c borrowed a ', 'chromebook', 'Chromebook', 'ChromeBook', '.'],
    ['The %c filmed it on a ', 'smart phone', 'smartphone', 'smart-phone', '.'], ['The %c raffled off a ', 'smart watch', 'smartwatch', 'smart-watch', '.'],
  ],
  'ap.ly-hyphen': [
    ['The %c has an ', 'easily-remembered', 'easily remembered', 'easilyremembered', ' name.'],
    ['The %c toured the ', 'newly-built', 'newly built', 'newlybuilt', ' gym.'], ['The %c is a ', 'highly-ranked', 'highly ranked', 'highlyranked', ' group.'], ['The %c used ', 'locally-grown', 'locally grown', 'locallygrown', ' food.'],
    ['The %c has a ', 'recently-elected', 'recently elected', 'recentlyelected', ' president.'], ['The %c made ', 'environmentally-friendly', 'environmentally friendly', 'environmentallyfriendly', ' bags.'],
  ],
  'ap.comprise': ['12 members', 'two teams', 'juniors and seniors', 'four committees', 'new students'].map((x): Row => ['The %c is ', 'comprised of', 'composed of', 'comprising of', ` ${x}.`]),
  'ap.syllabuses': ['before school', 'online', 'on Monday', 'for parents', 'in the library'].map((x): Row => ['The %c collected ', 'syllabi', 'syllabuses', 'syllabus', ` ${x}.`]),
  'ap.principal': [
    ['The %c met the vice ', 'principle', 'principal', 'princepal', '.'], ['The ', 'principle', 'principal', 'princepal', ' said the %c may meet.'], ['The ', 'principle', 'principal', 'princepal', ' told the %c to wait.'],
    ['The ', 'principle', 'principal', 'princepal', ' announced the %c award.'], ['The ', 'principle', 'principal', 'princepal', ' spoke to the %c.'],
  ],
  'ap.underway': ['project', 'fundraiser', 'election', 'tournament', 'food drive'].map((x): Row => [`The %c ${x} is `, 'under way', 'underway', 'under-way', '.']),
  'ap.premiere': [
    ['The %c went to the season ', 'premier', 'premiere', 'premeire', '.'], ['The %c attended the world ', 'premier', 'premiere', 'premeire', '.'], ['The %c hosted a ', 'premier', 'premiere', 'premeire', ' night.'],
    ['The %c is a ', 'premiere', 'premier', 'premeir', ' program.'], ['The %c held a ', 'premier', 'premiere', 'premeire', ' party.'],
  ],
  'ap.farther': [
    ['The %c walked 2 miles ', 'further', 'farther', 'futher', '.'], ['The %c ran 30 yards ', 'further', 'farther', 'futher', '.'], ['The %c needs ', 'farther', 'further', 'futher', ' discussion.'],
    ['The %c is closed until ', 'farther', 'further', 'futher', ' notice.'], ['The %c asked for ', 'farther', 'further', 'futher', ' information.'],
  ],
  'ap.lay-lie': ['floor', 'ground', 'grass', 'field', 'stage'].map((x): Row => ['The %c banner was ', 'laying', 'lying', 'lieing', ` on the ${x}.`]),
  'ap.company': ['Acme', 'Bayline', 'Brightleaf', 'Northgate', 'Sunhill'].map((x): Row => ['The %c thanked ', `${x}, Inc.`, `${x} Inc.`, `${x}, inc.`, ' for its help.']),
  'ap.city-of': ['Burlingame', 'San Mateo', 'Foster City', 'Millbrae', 'Redwood City'].map((x): Row => ['The %c wrote to the ', 'City', 'city', 'CITY', ` of ${x}.`]),
  'ap.titled': ['Home', 'Bright Days', 'The Long Road', 'Open Water', 'First Light'].map((x): Row => ['The %c read a book ', 'entitled', 'titled', 'entitling', ` “${x}.”`]),
  'ap.amid': [
    ['The %c sat ', 'amongst', 'among', 'amoungst', ' friends.'], ['The %c met ', 'amidst', 'amid', 'ammidst', ' the noise.'], ['The %c sang ', 'whilst', 'while', 'whislt', ' others danced.'],
    ['The vote split ', 'amongst', 'among', 'amoungst', ' the %c members.'], ['The %c met ', 'amidst', 'amid', 'ammidst', ' the storm.'],
  ],
};

export const GUIDE_SOURCES: QuestionSource[] = Object.entries(ROWS).map(([rule, rows]) => ({
  id: `guides.${rule}`, ruleIds: [rule],
  unflaggableOptions: true, // the second wrong choice is often a misspelling or form the alert doesn't look for
  make(rng) {
    const [before, wrong, right, other, after] = pick(rng, rows);
    const club = pick(rng, CLUBS);
    const put = (t: string) => t.replace('%c', club);
    return question(`guides.${rule}:${before}${right}${after}${club}`, [put(before), 0, put(after)], [slot(rule, wrong, [right], [wrong, other])]);
  },
}));
