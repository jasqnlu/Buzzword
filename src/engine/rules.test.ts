import { describe, expect, it } from 'vitest';
import { check, fixAll, RULE_INFO } from './index';
import { applySafeFixes } from './engine';
import { CORRECT_SENTENCES } from './fixtures/correct';
import { buildStoryMap } from './story';
import type { Settings } from './types';

const EMPTY_STORY = buildStoryMap('');

const ids = (text: string, settings?: Partial<Settings>) => check(text, { settings }).map((i) => i.ruleId);

/** [input, expected after all safe fixes] */
type Fix = [string, string];

function fixes(name: string, cases: Fix[], settings?: Partial<Settings>) {
  describe(name, () => {
    it.each(cases)('%s', (input, expected) => {
      expect(fixAll(input, { settings })).toBe(expected);
    });
  });
}

/** Text that must come back unchanged and unflagged by the given rule. */
function clean(name: string, ruleId: string, cases: string[], settings?: Partial<Settings>) {
  describe(`${name} (should not flag)`, () => {
    it.each(cases)('%s', (input) => {
      expect(ids(input, settings)).not.toContain(ruleId);
    });
  });
}

/** Sidebar-only flags: reported, but never changed automatically. */
function flags(name: string, ruleId: string, cases: string[]) {
  describe(`${name} (sidebar flag)`, () => {
    it.each(cases)('%s', (input) => {
      const issue = check(input).find((i) => i.ruleId === ruleId);
      expect(issue, `expected ${ruleId}`).toBeDefined();
      expect(issue!.safe).toBe(false);
    });
  });
}

// ---------------------------------------------------------------- AP: dates

fixes('months', [
  ['The game is October 5.', 'The game is Oct. 5.'],
  ['It starts on September 12, 2027, in the gym.', 'It starts on Sept. 12, 2027, in the gym.'],
  ['Applications close Mar. 3.', 'Applications close March 3.'],
  ['The dance is Sep. 5.', 'The dance is Sept. 5.'],
  ['The meeting is Jan 9.', 'The meeting is Jan. 9.'],
  ['It was Oct. 2026 when it opened.', 'It was October 2026 when it opened.'],
  ['It was October, 2026 when it opened.', 'It was October 2026 when it opened.'],
  ['Finals start Dec. 5th.', 'Finals start Dec. 5.'],
  ['Prom is May 3rd.', 'Prom is May 3.'],
  ['On August 21st we left.', 'On Aug. 21 we left.'],
]);
clean('months', 'ap.month-abbrev', ['It was a cold October.', 'October 2026 was cold.', 'Oct. 5 is the date.', 'March 3 is the date.']);
clean('ordinals that aren’t dates', 'ap.date-ordinal', [
  'The 27th Annual CSM Jazz Festival showcases 19 different performances.',
  'She was the 10th third-grader to join.',
]);
clean('May the verb', 'ap.month-spelled', ['Students may 5 times retake it.', 'They may go.']);

// ---------------------------------------------------------------- AP: numbers

fixes('percent (house: word)', [
  ['About 45% of students voted.', 'About 45 percent of students voted.'],
  ['Turnout rose 3.5 % this year.', 'Turnout rose 3.5 percent this year.'],
  ['It grew 10 per cent.', 'It grew 10 percent.'],
], { percentStyle: 'word' });
fixes('percent (AP: symbol)', [
  ['About 45 percent of students voted.', 'About 45% of students voted.'],
  ['Turnout rose 3.5 % this year.', 'Turnout rose 3.5% this year.'],
  ['It fell .6% this year.', 'It fell 0.6% this year.'],
  ['It fell .6 percent this year.', 'It fell 0.6% this year.'],
]);
clean('percent (AP: symbol)', 'ap.percent', ['45 percent of students voted.', 'About 45% of students voted.', 'It fell 0.6% this year.', 'A small percentage voted.', 'Turnout was zero percent.']);

fixes('money', [
  ['Tickets cost 5 dollars.', 'Tickets cost $5.'],
  ['The club raised $500 dollars.', 'The club raised $500.'],
  ['The bond is 4.35 million dollars.', 'The bond is $4.35 million.'],
  ['Candy costs $0.50 each.', 'Candy costs 50 cents each.'],
]);
clean('money', 'ap.money', ['Tickets cost $5.', 'It costs 5 cents.', 'Dollars are flowing.']);

// $5.00 -> $5 (decided Dec. 15, 2026): keep cents only when there are some.
fixes('no .00 on whole dollars', [
  ['Tickets cost $5.00 each.', 'Tickets cost $5 each.'],
  ['The ASB budget is $1,000.00 this year.', 'The ASB budget is $1,000 this year.'],
  ['Tickets cost $25.00.', 'Tickets cost $25.'],
  ['Shirts cost $5.00-$7.50.', 'Shirts cost $5-$7.50.'],
  ['Shirts cost $5.00-7.00.', 'Shirts cost $5-7.'],
  ['Shirts cost $5.50-$7.00.', 'Shirts cost $5.50-$7.'],
  ['Tickets cost 5.00 dollars.', 'Tickets cost $5.'],
  ['“Tickets are $5.00,” Lee said.', '“Tickets are $5,” Lee said.'],
  ['Pay $5.00 Friday.', 'Pay $5 Friday.'],
]);
clean('no .00 on whole dollars', 'ap.money', [
  'Tickets cost $5.50.', 'It costs $38.01.', 'Tickets cost $0.00 for students.', 'The bond is $5.00 million.', 'It was $5.00-7.00 million.',
  'It costs $5.001 now.', 'Got $5.00.50 back.', 'Visit example.com/$5.00 now.', 'The donation was $1,500,000.00.',
]);

// ---------------------------------------------------------------- AP: heights (hand lookup, Dec. 15, 2026)

flags('heights', 'ap.heights', [
  'The center is 6\'2" tall.', 'She is 5′11″.', 'He is 6’2”.', 'He is 6\' 2" tall.', 'He is 6\'2 and fast.',
  'The 6\' wall fell.', 'Lee, who is 6’, blocked it.', '“He’s 6’4”,” Lee said.', 'He is 5\'7.5".',
]);
clean('heights', 'ap.heights', [
  'The center is 6 feet, 2 inches tall.', 'The 6-foot-2-inch center scored.', 'The ’90s were great.', 'It was a hit in the 1990s.',
  'They played rock ’n’ roll.', 'They played rock \'n\' roll.', 'It\'s fine.', 'Class of ’26 won.', '“We scored 6,” she said.',
  '“We scored 6.”', 'He bought a 55" TV.', 'The 49ers\' win was big.', 'She said ‘We need 6’ before the game.', 'She ran 3\' 26" in the mile.',
  'The dance starts at 4:30 p.m.', 'Grades 9-12 voted.',
]);
describe('heights cards', () => {
  it('builds the hint from the numbers and offers no fix', () => {
    const i = check('The center is 6\'2" tall.').find((x) => x.ruleId === 'ap.heights')!;
    expect(i.replacement).toBeNull();
    expect(i.hint).toBe('Is this a height? Write it out: “6 feet, 2 inches tall,” or “a 6-foot-2-inch player” before a noun.');
    expect(check('A 1\' gap.').find((x) => x.ruleId === 'ap.heights')!.hint).toContain('“1 foot tall,” or “a 1-foot player”');
  });
  it('leaves the inch mark alone for the comma rule', () => {
    expect(fixAll('He is 6’2”, Lee said.')).toBe('He is 6’2”, Lee said.');
    expect(fixAll('He is 6\'2", Lee said.')).toBe('He is 6\'2", Lee said.');
  });
});

// ---------------------------------------------------------------- AP: vice titles (hand lookup, Dec. 15, 2026)

fixes('vice titles', [
  ['Sam Ortega was elected vice-president on Friday.', 'Sam Ortega was elected vice president on Friday.'],
  ['Vice-President Maya Chen spoke.', 'Vice President Maya Chen spoke.'],
  ['The two vice-presidents met.', 'The two vice presidents met.'],
  ['The vice-chair and the Vice-Chairman met.', 'The vice chair and the Vice Chairman met.'],
  ['She is the vice-chairwoman.', 'She is the vice chairwoman.'],
  ['The Vice-Chancellor visited.', 'The Vice Chancellor visited.'],
  ['The vice-principal spoke.', 'The vice principal spoke.'],
  ['“Our vice-president rocks,” Lee said.', '“Our vice president rocks,” Lee said.'],
]);
clean('vice titles', 'ap.vice', [
  'The vice principal spoke.', 'Vice Principal Sam Ortega spoke.', 'The vice president spoke.', 'It works vice-versa.', 'It works vice versa.',
  'She held it in a vice-like grip.', 'Gambling was his vice.', 'The ex-vice-president spoke.', 'Read vice-president.com today.',
  'Follow @vice-president now.', 'The vice-presidential race is close.',
]);

// ---------------------------------------------------------------- AP: times

fixes('times', [
  ['The first performance starts at 8:30 a.m., and performances run until 6pm.', 'The first performance starts at 8:30 a.m., and performances run until 6 p.m.'],
  ['Doors open at 3:00 PM.', 'Doors open at 3 p.m.'],
  ['Doors open at 3:30 PM today.', 'Doors open at 3:30 p.m. today.'],
  ['It ends at 9 AM sharp.', 'It ends at 9 a.m. sharp.'],
  ['Lunch is at 12 p.m. on Friday.', 'Lunch is at noon on Friday.'],
  ['Lunch is at 12:00 PM.', 'Lunch is at noon.'],
  ['Meet at 12 noon.', 'Meet at noon.'],
]);
clean('times', 'ap.times', ['It starts at 3 p.m. and ends at 4:30 p.m.', 'It ran 9 a.m. to 5 p.m.', 'I am 5 feet tall.']);
flags('time with no a.m./p.m.', 'ap.time-no-ampm', ['The first performance starts at 8:30, and runs late.']);
clean('time with no a.m./p.m.', 'ap.time-no-ampm', ['It starts at 8:30 a.m.', 'It ran 9:30-11 a.m.', 'Her mile time was 5:32.4 on Friday.']);
flags('redundant time', 'ap.time-redundant', ['The rally is at 10 a.m. this morning.']);

// ---------------------------------------------------------------- AP: places

clean('state not needed: real information stays', 'ap.state-not-needed', [
  'Students came from Oregon, California and Nevada.',
  'Teams from Arizona, California, Texas and Utah came.',
  'The crash was reported by Officer Ana Ruiz, California Highway Patrol spokesperson.',
  'She grew up in Cleveland, Tennessee, and moved here.',
  'They live in Phoenix, Oregon, now.',
  'He moved to North Las Vegas, Nevada, in May.',
  'The bridge to East St. Louis, Illinois, was closed.',
  'They flew to Seattle, Washington and Oregon.',
]);
fixes('state names after a look-alike city', [
  ['She grew up in Cleveland, Tenn., and moved here.', 'She grew up in Cleveland, Tennessee, and moved here.'],
]);
clean('state not needed in quotes', 'ap.state-not-needed', ['“I grew up in Fresno, California,” Brooks said.']);
clean('state not needed elsewhere', 'ap.state-not-needed', ['She moved to Reno, Nevada.', 'Thanks, OK, we will.']);
clean('state names', 'ap.state-names', ['Thanks, OK, we will.', 'He said, IN THE END, it worked.', 'She moved to Fresno, Calif., last year.']);

fixes('addresses', [
  ['The shop is at 123 Main Street.', 'The shop is at 123 Main St.'],
  ['The shop is at 123 Main Street in town.', 'The shop is at 123 Main St. in town.'],
  ['It is at 12 Oak Rd. near the park.', 'It is at 12 Oak Road near the park.'],
  ['It is at 12 Oak Rd.', 'It is at 12 Oak Road.'],
  ['The office is at 7 5th Avenue.', 'The office is at 7 Fifth Ave.'],
  ['Go to 222 East 42nd Street.', 'Go to 222 E. 42nd St.'],
  ['Parking is on El Camino Real and Howard Ave. today.', 'Parking is on El Camino Real and Howard Avenue today.'],
]);
clean('addresses', 'ap.addresses', ['The shop is on Main Street.', 'The shop is at 123 Main St.', 'They visited St. Louis.', 'It is at 9 Morningside Circle.']);

// ---------------------------------------------------------------- AP: words and punctuation

fixes('word list', [
  ['That is okay with us.', 'That is OK with us.'],
  ['Okay, the plan changed.', 'OK, the plan changed.'],
  ['They walked towards the gym.', 'They walked toward the gym.'],
  ['Send an e-mail to the editor.', 'Send an email to the editor.'],
  ['Health care costs rose.', 'Healthcare costs rose.'],
  ['The asylum-seekers arrived.', 'The asylum seekers arrived.'],
]);
clean('towards inside a quote', 'ap.toward', ['“We moved towards the goal,” Brooks said.']);
clean('e-book keeps its hyphen', 'ap.email', ['She read an e-book.']);

fixes('ellipsis', [
  ['“Having a perspective of jazz performance is quite essential as a musician…You can compare yourself,” Delgado said.',
   '“Having a perspective of jazz performance is quite essential as a musician ... You can compare yourself,” Delgado said.'],
  ['It was long...but fun.', 'It was long ... but fun.'],
]);
clean('ellipsis', 'ap.ellipsis', ['It was long ... but fun.', 'It was long. ... But fun.']);

// ---------------------------------------------------------------- AP: 58th edition additions

flags('small numbers', 'ap.small-numbers', ['They perform for 3 adjudicators.', 'The club added 5 new members.', 'It took the crew 6 weeks.']);
clean('small numbers', 'ap.small-numbers', [
  'The club added 12 members.', 'She ran 5 miles.', 'He is 5 years old.', 'They won 3-2.', 'Tickets cost $5 each.', 'About 13 students came.',
  'It took 2.5 weeks.', 'The No. 3 team won.', 'From 2 to 4 students came.', 'They ranked among 1,005 schools.', 'The club won 3 to 5 games a year.',
]);
fixes('millions', [
  ['The bond is $4,000,000.', 'The bond is $4 million.'],
  ['About 2,500,000 people watched.', 'About 2.5 million people watched.'],
  ['It cost $3,000,000,000 in all.', 'It cost $3 billion in all.'],
]);
clean('millions', 'ap.millions', ['It cost $4,350,000.', 'It cost $400,000.', 'It cost $12,000.', 'It was 1,000,000.5 exactly.']);
fixes('grade hyphens', [
  ['The first-graders sang.', 'The first graders sang.'],
  ['Her fifth-grade class came.', 'Her fifth grade class came.'],
]);
clean('grade hyphens', 'ap.grade-hyphen', ['The first graders sang.', 'It is an eighth-grade-level text.']);
flags('Oxford comma', 'house.oxford-comma', ['The flag is red, white and blue.', 'Bring pens, paper or pencils.', 'Bring pens, tape, paper and pencils.', 'She thanked Ortega, Brooks and Moreno.', 'The team was tired, hungry and ready.']);
clean('Oxford comma', 'house.oxford-comma', [
  'The flag is red, white, and blue.', 'After practice, players and coaches left.', 'However, players and coaches left.', 'On Friday, Brooks and Moreno.', 'Today, Brooks and Moreno.',
  'Maya Brooks, freshman and captain, spoke.', 'He left, smiling and waving.', 'The band, which sang and danced.', 'She likes pens and paper.', 'They visited Reno, Nevada and Boise.', 'Honestly, players and coaches.',
]);
/** An Oxford comma alert asks a question and has no fix. Add the comma where its hint says. */
function withHintedComma(text: string, i: ReturnType<typeof check>[number]): string {
  expect(i.safe).toBe(false);
  expect(i.replacement).toBeNull();
  const item = /after “(.+)\.”$/.exec(i.hint ?? '')![1];
  expect(i.hint).toMatch(/^Does this need an Oxford comma\? If it’s a list, add a comma after “/);
  expect(text.slice(i.start, i.start + item.length)).toBe(item);
  expect(text.slice(i.start + item.length, i.end)).toMatch(/^[ \u00a0](?:and|or)[ \u00a0]/);
  const at = i.start + item.length;
  return `${text.slice(0, at)},${text.slice(at)}`;
}
describe('Oxford comma in a list that keeps going', () => {
  const oxford = (text: string) => check(text).filter((i) => i.ruleId === 'house.oxford-comma');
  it.each([
    ['Volunteers sorted, boxed and delivered the cans to three pantries.', 'Volunteers sorted, boxed, and delivered the cans to three pantries.'],
    ['Now he washes, tags and hangs about 80 pieces a week.', 'Now he washes, tags, and hangs about 80 pieces a week.'],
    ['Pouches, lockers and lectures cannot replace trust.', 'Pouches, lockers, and lectures cannot replace trust.'],
    ['The program includes scenes, songs and a short film made by students.', 'The program includes scenes, songs, and a short film made by students.'],
    ['The winning class will get a pizza lunch, a movie day and a trophy made from a soup can.', 'The winning class will get a pizza lunch, a movie day, and a trophy made from a soup can.'],
    ['Racks of denim, flannel and corduroy line the fence.', 'Racks of denim, flannel, and corduroy line the fence.'],
    ['Lee sings, dances and acts in the play.', 'Lee sings, dances, and acts in the play.'],
  ])('%s', (text, fixed) => {
    const found = oxford(text);
    expect(found).toHaveLength(1);
    expect(withHintedComma(text, found[0])).toBe(fixed);
  });
});
clean('Oxford comma in a list that keeps going', 'house.oxford-comma', [
  'Sometimes, players and coaches stay late.', 'Besides, fans and players stayed.', 'Asked about the rules, students and teachers disagreed.',
  'Given the rules, students and teachers agreed.', 'Across the bay, schools and districts closed.', 'Unless it rains, fans and players will stay.',
  'Two years ago, students and teachers walked out.', 'Since it opened, students and teachers have used it.', 'Where the field floods, coaches and players wait.',
  'Inside the gyms, fans and players cheered.', 'After the games, fans and players cheered.', 'Even so, fans and players stayed.',
  'For the seniors, teachers and parents planned a party.', 'Of the 40 runners, girls and boys ran together.', 'The bell rang, students and teachers left.',
  'Students who finished, parents and teachers ate lunch.', 'With the goals, Lee and Ruiz celebrated.', 'At the end of the games, fans and players cheered.',
  'He left early, and fans and players stayed.', 'Racks of denim, which sells fast, and corduroy line the fence.',
  'In time, a junior and a senior will lead the club.', 'Most of the time, students and teachers agree.',
  'Thanks to donations, students and teachers got laptops.', 'Days after the games, fans and players rested.', 'Minutes into the games, fans and players left.',
]);
describe('Oxford comma before a noun and between people', () => {
  const oxford = (text: string) => check(text).filter((i) => i.ruleId === 'house.oxford-comma');
  it.each([
    ['They wore red, white and blue shirts.', 'They wore red, white, and blue shirts.'],
    ['It rained. Players wore black, gold and white armbands in memory of him.', 'It rained. Players wore black, gold, and white armbands in memory of him.'],
    ['They wore black, red, white and blue shirts.', 'They wore black, red, white, and blue shirts.'],
    ['They wore red,\u00a0white and\u00a0blue shirts.', 'They wore red,\u00a0white, and\u00a0blue shirts.'],
    ['The junior class sold some small, medium or large shirts.', 'The junior class sold some small, medium, or large shirts.'],
    ['They met senior Maya Brooks, junior Sam Ortega and coach Dana Lee.', 'They met senior Maya Brooks, junior Sam Ortega, and coach Dana Lee.'],
    ['They met senior Maya Brooks, junior Sam Ortega or co-captain Dana Lee there.', 'They met senior Maya Brooks, junior Sam Ortega, or co-captain Dana Lee there.'],
    ['The team had also thanked senior Maya Brooks, junior Sam Ortega and coach Dana Lee.', 'The team had also thanked senior Maya Brooks, junior Sam Ortega, and coach Dana Lee.'],
    ['The team also honored senior Maya Brooks, teacher Ana Ruiz, junior Sam Ortega and coach Dana Lee.', 'The team also honored senior Maya Brooks, teacher Ana Ruiz, junior Sam Ortega, and coach Dana Lee.'],
  ])('%s', (text, fixed) => {
    const found = oxford(text);
    expect(found).toHaveLength(1);
    expect(withHintedComma(text, found[0])).toBe(fixed);
  });
  it('stays quick on a long paragraph', () => {
    const text = 'They wore red, white and blue shirts. '.repeat(2200);
    const start = performance.now();
    expect(oxford(text)).toHaveLength(2200);
    expect(performance.now() - start).toBeLessThan(1000);
  });
  it('works without a story map', () => {
    const text = 'They met senior Maya Brooks, junior Sam Ortega and coach Dana Lee.';
    expect(check(text, { story: EMPTY_STORY }).map((i) => i.ruleId)).toContain('house.oxford-comma');
  });
});
clean('Oxford comma before a noun and between people', 'house.oxford-comma', [
  'Behind senior Maya Brooks, junior Sam Ortega and sophomore Dana Lee finished second and third.',
  'Just like senior Maya Brooks, junior Sam Ortega and sophomore Dana Lee joined the team late.',
  'Aside from senior Maya Brooks, junior Sam Ortega and sophomore Dana Lee are the only returners.',
  'Written by senior Maya Brooks, junior Sam Ortega and sophomore Dana Lee perform it.',
  'But with senior Maya Brooks, junior Sam Ortega and sophomore Dana Lee won.',
  'Even without senior Maya Brooks, junior Sam Ortega and sophomore Dana Lee won.',
  'The team lost, but behind senior Maya Brooks, junior Sam Ortega and sophomore Dana Lee won.',
  'Rather than red, white and blue shirts filled the stands.', 'Besides red, white and blue shirts sold.',
  'When, on Friday, they met senior Maya Brooks, junior Sam Ortega and coach Dana Lee won.',
  'The day they met senior Maya Brooks, junior Sam Ortega and coach Dana Lee won.', 'The day players wore red, white and blue shirts sold.',
  'Having met senior Maya Brooks, junior Sam Ortega and coach Dana Lee won.', 'Had players met senior Maya Brooks, junior Sam Ortega and coach Dana Lee would have won.',
  'When Rev. Brooks met senior Maya Brooks, junior Sam Ortega and coach Dana Lee left.', 'When “the game” players wore red, white and blue shirts sold.',
  'They wore red, black and white shirts.', 'They bought small, black and white photos.',
  'Red and blue shirts sold.', 'They wore red, white, and blue shirts.', 'At the game, fans and loud parents cheered.',
  'When the flag is red, white and blue shirts sell.', 'When on Dec. 5 it was red, white and blue shirts sold.', 'When Mr. Lee met senior Maya Brooks, junior Sam Ortega and coach Dana Lee left.', 'They saw Dana Brown, red and blue shirts.', 'They said that if it is small, medium and large shirts fit.',
  'She took large, black and white photos.', 'The flag, red and blue stripes included, flew.', 'They wore warm, red and blue shirts.',
  'They met senior Maya Brooks, junior Sam Ortega, and coach Dana Lee.', 'They met senior Maya Brooks, a junior and coach.', 'They met senior Maya Brooks, junior and captain.',
  'They met senior Maya Brooks and coach Dana Lee.', 'They met senior Maya Brooks, Sam Ortega and coach Dana Lee today.',
  'After they met senior Maya Brooks, junior Sam Ortega and coach Dana Lee spoke.', 'On Friday, led by senior Maya Brooks, junior Sam Ortega and coach Dana Lee won.',
  'According to senior Maya Brooks, junior Sam Ortega and coach Dana Lee left.', 'Thanks to senior Maya Brooks, junior Sam Ortega and coach Dana Lee won.',
]);
flags('seasons', 'ap.seasons', ['It opens in the Fall.', 'It opens in Spring 2027.']);
clean('seasons', 'ap.seasons', ['It opens in the fall.', 'She watched the Winter Olympics.', 'Tickets for the Winter Formal sold out.', 'Fall is here.']);
// Cards only until each one is checked in the Stylebook (docs/ap-rule-notes.md).
describe('closed-up words and spellings (cards)', () => {
  it.each([
    ['ap.childcare', 'Child care costs rose.', 'Childcare'],
    ['ap.childcare', 'The day-care center closed.', 'daycare'],
    ['ap.spelling', 'She said it was alright.', 'all right'],
    ['ap.spelling', 'They visited the farmer’s market.', 'farmers market'],
    ['ap.spelling', 'He found it on the Internet.', 'internet'],
    ['ap.spelling', 'Put away your cell phones.', 'cellphone'],
    ['ap.spelling', 'They sold t-shirts.', 'T-shirt'],
    ['ap.spelling', 'They sold barbeque.', 'barbecue'],
  ])('%s: %s', (id, text, replacement) => {
    expect(check(text).find((i) => i.ruleId === id)).toMatchObject({ safe: false, replacement });
  });
});
clean('spelling', 'ap.spelling', ['They sold T-shirts.', 'She studies the Internet Archive.', 'All right, we will go.', 'Internet access is free.']);

// ---------------------------------------------------------------- House: people

fixes('class years', [
  ['The 10th graders won.', 'The sophomores won.'],
  ['Every 12th grader voted.', 'Every senior voted.'],
  ['Ninth graders arrive first.', 'Freshmen arrive first.'],
]);
clean('class years', 'house.grade-names', [
  'Sophomore Vice President Ana Ruiz spoke.',
  'Tickets for Senior Night sold out.',
  'Seniors voted first.',
  'junior Sam Ortega said',
]);

clean('class years in a named group', 'house.grade-names', ['She joined the Junior League.', 'He led the Tenth Grader Club.']);
clean('class years starting a group name', 'house.grade-names', [
  'A group from the Junior Devils, a youth soccer club, watched.',
  'The Sophomore Stitchers, a sewing group, donated 40 scarves.',
  'The Freshman Parent Coalition argues that phones help.',
  'Members of the Senior Citizens Club came.',
  'She volunteers with Junior Achievement.',
  'She sang at the Senior Showcase.',
  'Tickets for the Freshman Mixer, which starts at 7 p.m., are $5.',
]);
clean('job titles in a named group', 'ap.job-titles', ['He went to the Teacher Maya Brooks Center.']);
describe('class years and job titles near names', () => {
  it.each([
    ['house.grade-names', 'We met Junior Sam Ortega there.', 'junior'],
    ['house.grade-names', 'They met Junior Sam Ortega there.', 'junior'],
    ['house.grade-names', 'We saw the Freshman Football team.', 'freshman'],
    ['house.grade-names', 'They met Junior Sam Ortega at the Junior League.', 'junior'],
    ['house.grade-names', 'Senior Maya Brooks runs the stand. “It’s fun,” Brooks said. Later, they gave the award to Senior Brooks.', 'senior'],
    ['ap.job-titles', 'They met Teacher Maya Brooks at the Teacher Maya Brooks Center.', 'teacher'],
  ])('%s: %s', (id, text, replacement) => {
    const found = check(text).filter((i) => i.ruleId === id);
    expect(found).toHaveLength(1);
    // A capitalized class year is a question; a job title keeps its fix.
    if (id === 'house.grade-names') expect(found[0]).toMatchObject({ safe: false, replacement: null, hint: expect.stringContaining(`If not, use “${replacement}.”`) });
    else expect(found[0]).toMatchObject({ safe: false, replacement });
  });
  it.each([
    ['house.grade-names', 'She went to the Junior Spring Festival.'],
    ['ap.job-titles', 'He went to the Teacher Maya Brooks Center.'],
  ])('%s looks in the whole story', (id, text) => {
    const before = 'They met on Friday. ';
    const story = buildStoryMap(before + text);
    const at = (storyOffset: number) => check(text, { story, storyOffset }).filter((i) => i.ruleId === id);
    expect(at(before.length)).toEqual([]);
    expect(at(before.length + 200)).toHaveLength(1);
    expect(check(text, { story: EMPTY_STORY }).filter((i) => i.ruleId === id)).toHaveLength(1);
  });
});

fixes('vice principal, adviser, website', [
  ['Ask the vice-principal.', 'Ask the vice principal.'],
  ['The Vice-Principal said no.', 'The vice principal said no.'],
  ['Vice-principal hours start Monday.', 'Vice principal hours start Monday.'],
  ['Vice-Principal Dana Lee spoke.', 'Vice Principal Dana Lee spoke.'],
  ['The Vice Principal said no.', 'The vice principal said no.'],
  ['Our Vice Principal, Dana Lee, spoke.', 'Our vice principal, Dana Lee, spoke.'],
  ['Dana Lee, the Vice Principal, spoke.', 'Dana Lee, the vice principal, spoke.'],
  ['Ask the Vice Principal.', 'Ask the vice principal.'],
  ['The Vice Principal’s office is closed.', 'The vice principal’s office is closed.'],
  ['“We won,” said Vice Principal Dana Lee.', '“We won,” Vice Principal Dana Lee said.'],
  ['“We won,” said Principal Jane Doe.', '“We won,” Principal Jane Doe said.'],
  ['“We won,” said Principal Jane Doe Smith.', '“We won,” Principal Jane Doe Smith said.'],
  ['Our advisor approved it.', 'Our adviser approved it.'],
  ['Check the web site.', 'Check the website.'],
  ['Visit theburlingameb.org today.', 'Visit TheBurlingameB.org today.'],
  ['They toured UCSC.', 'They toured UC Santa Cruz.'],
]);
// Decided Dec. 15, 2026: follow AP. A title right before a name is capitalized.
describe('vice principal before a name', () => {
  it.each([
    'Vice Principal Dana Lee spoke.', 'The assembly opened with Vice Principal Sam Ortega.', 'Vice Principals Dana Lee and Sam Ortega spoke.',
    'Dana Lee, the vice principal, spoke.', 'The vice principal said no.', 'We met the vice principal Monday.',
  ])('no rule flags %s', (text) => expect(check(text)).toEqual([]));
  it.each([
    ['The phone policy was written by vice principal Sam Ortega.', 'vice principal', 'Is this a title right before a name? If so, capitalize it: “Vice Principal Sam Ortega.” Lowercase it after a name or with no name: “Sam Ortega, the vice principal.”'],
    ['Vice principal Dana Lee spoke.', 'Vice principal', 'Is this a title right before a name? If so, capitalize it: “Vice Principal Dana Lee.” Lowercase it after a name or with no name: “Dana Lee, the vice principal.”'],
    ['The Vice Principal Office is closed.', 'Vice Principal', 'Is “Vice Principal” part of a name here, like an award or an office? If not, lowercase it: “vice principal.” Capitalize it only right before a person’s name: “Vice Principal Dana Lee.”'],
    ['The Vice Principal’s Office is closed.', 'Vice Principal', 'Is “Vice Principal” part of a name here, like an award or an office? If not, lowercase it: “vice principal.” Capitalize it only right before a person’s name: “Vice Principal Dana Lee.”'],
  ])('asks about %s', (text, original, hint) => {
    const found = check(text).filter((i) => i.ruleId === 'house.vice-principal');
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ safe: false, replacement: null, original, hint });
    expect(fixAll(text)).toBe(text);
  });
  it('keeps an assistant principal fix as an alert, capitalized before a name', () => {
    expect(check('Assistant Principal Sam Ortega spoke.').find((i) => i.ruleId === 'house.vice-principal')).toMatchObject({ safe: false, replacement: 'Vice Principal' });
  });
});
flags('Mr. and Mrs.', 'house.honorifics', ['Mr. Smith teaches math.']);
flags('school name', 'house.school-name', ['Burlingame High School graduate Alex Moreno performed.']);
flags('room number', 'house.room-number', ['The club meets in Room A-112.']);

// ---------------------------------------------------------------- House: sports

fixes('sports', [
  ['The junior varsity team won.', 'The JV team won.'],
  ['“We were ready,” baseball Head Coach Dan Ariola said.', '“We were ready,” baseball head coach Dan Ariola said.'],
]);
flags('PR and SB', 'house.pr-sb', ['She set a PR in the mile.']);

// ---------------------------------------------------------------- House: quotes

fixes('said', [
  ['“I hate the world,” said Lee.', '“I hate the world,” Lee said.'],
  ['“I love people,” said senior Will Bodendorfer.', '“I love people,” senior Will Bodendorfer said.'],
  ['“I am failing everybody,” said journalism teacher Kelly Wilkerson.', '“I am failing everybody,” journalism teacher Kelly Wilkerson said.'],
  ['“It’s due Friday,” Brown explained.', '“It’s due Friday,” Brown said.'],
  ['“We won,” junior Sam Ortega noted.', '“We won,” junior Sam Ortega said.'],
  ['“It was great”, she said.', '“It was great,” she said.'],
  ['He called it “devastating”.', 'He called it “devastating.”'],
]);
clean('long title may come first', 'house.said-order', ['“I love people,” said Queen of All Things Rad Kacey Hsu.']);
fixes('said order keeps says and semicolons', [
  ['“It’s a big deal,” says Brooks.', '“It’s a big deal,” Brooks says.'],
  ['“We won,” said Lee; the team cheered.', '“We won,” Lee said; the team cheered.'],
]);
// Text after a comma can belong to the name ("said Crane, who ..."), so moving the name could break the sentence.
describe('said order with a comma after the name', () => {
  it.each([
    '“It started small,” said Crane, who started the project.',
    '“We won,” said senior Maya Brooks, a captain, after the game.',
    '“It’s fun,” said Lee, 17.',
    '“It’s fun,” says Lee, adding that she loves it.',
  ])('%s', (text) => {
    const hits = check(text).filter((i) => i.ruleId === 'house.said-order');
    expect(hits).toHaveLength(1);
    expect(hits[0].safe).toBe(false);
    expect(hits[0].replacement).toBeNull();
    expect(hits[0].hint).toBe('Move the name before said, and keep the words after the comma with it');
    expect(fixAll(text)).toBe(text);
  });
});
clean('said inside a quote', 'house.said-verbs', ['“She explained it twice,” Brooks said.']);
flags('says', 'house.says', [
  '“It’s a big deal,” Brooks says.',
  '“It’s a big deal,” Brooks says. “We won,” Lee says. “I agree,” Ruiz said.',
]);
clean('says in a present-tense feature', 'house.says', [
  '“It’s a big deal,” Brooks says. Every week she sews. “We won,” Lee says.',
]);

fixes('fillers in quotes', [
  ['“Um, so we practiced a lot,” Brooks said.', '“So we practiced a lot,” Brooks said.'],
  ['“I think, um, we did well,” Brooks said.', '“I think we did well,” Brooks said.'],
]);
fixes('fillers as ellipsis (AP)', [
  ['“I think, um, we did well,” Brooks said.', '“I think ... we did well,” Brooks said.'],
], { fillerStyle: 'ellipsis' });
clean('filler outside quotes is left alone', 'house.fillers', ['The um-brella stand broke.', 'Uh, this is narration.']);
clean('“that that” is real English', 'house.stutter', ['“I would say that that was one of our best performances,” junior Sam Ortega said.']);
flags('stutter', 'house.stutter', ['“I-I didn’t know,” Brooks said.']);

// ---------------------------------------------------------------- House: numbers, dates, formatting

fixes('numbers and dates', [
  ['She lived in the 1960’s.', 'She lived in the 1960s.'],
  ['It was a hit in the ’90’s.', 'It was a hit in the ’90s.'],
  ['The game ended.  Then we left.', 'The game ended. Then we left.'],
]);
clean('over without a number', 'house.more-than', ['They won 3-2 over Aragon.', 'The ball flew over the fence.']);
describe('alerts that ask instead of fixing', () => {
  it.each([
    ['house.more-than', 'The team won over 20 games.', 'over 20', 'Is 20 an amount here? If so, use “more than” instead of “over.”'],
    ['house.more-than', 'Marcus shoots over two defenders.', 'over two', 'Is two an amount here? If so, use “more than” instead of “over.”'],
    ['house.more-than', 'Over $1,200 was raised.', 'Over $1,200', 'Is $1,200 an amount here? If so, use “More than” instead of “Over.”'],
    ['house.says', '“It’s a big deal,” Brooks says.', 'says', 'Is the whole story told in present tense? If not, use “said.”'],
    ['house.grade-names', 'The award went to Junior Sam Ortega.', 'Junior', 'Is “Junior” part of a title or a group’s name here, like Junior Class President or the Junior League? If not, use “junior.”'],
  ])('%s: %s', (id, text, original, hint) => {
    const found = check(text).filter((i) => i.ruleId === id);
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ safe: false, replacement: null, original, hint });
  });
  it('keeps the fix for a numbered class year', () => {
    expect(check('The 10th graders won.').find((i) => i.ruleId === 'house.grade-names')).toMatchObject({ replacement: 'sophomores' });
  });
});
flags('numeral starts a sentence', 'house.numeral-start', ['The vote was close. 30 teachers went.']);
clean('year may start a sentence', 'house.numeral-start', ['2001 was the year it changed.', 'The 27th Annual CSM Jazz Festival is here.']);
flags('exclamation', 'house.exclamation', ['We won the title!']);
clean('exclamation inside a quote', 'house.exclamation', ['“We won!” Brooks said.']);

// ---------------------------------------------------------------- Alerts, not suggestions

// Likely fixes that could be wrong in another sentence: still flagged with the fix, never added to the doc.
describe('alerts with a likely fix', () => {
  it.each([
  ['The lock-in ends at 12 a.m.', 'The lock-in ends at midnight.'],
  ['She moved to Reno, NV last year.', 'She moved to Reno, Nevada last year.'],
  ['He lives in Portland, Ore. He likes it.', 'He lives in Portland, Oregon. He likes it.'],
  ['The trip went to Austin, TX.', 'The trip went to Austin, Texas.'],
  ['The meet was held in Santa Clara, Calif., on Saturday.', 'The meet was held in Santa Clara on Saturday.'],
  ['She moved to Fresno, CA last year.', 'She moved to Fresno last year.'],
  ['Burlingame, California, is close.', 'Burlingame is close.'],
  ['It is in Santa Clara, Calif. Burlingame is one of 24 teams.', 'It is in Santa Clara. Burlingame is one of 24 teams.'],
  ['He moved to Chicago, Ill., in June.', 'He moved to Chicago in June.'],
  ['They flew to Seattle, Washington.', 'They flew to Seattle.'],
  ['They moved to St. Louis, Mo., in May.', 'They moved to St. Louis in May.'],
  ['The assistant principal spoke.', 'The vice principal spoke.'],
  ['The J.V. team won.', 'The JV team won.'],
  ['She made the Varsity team.', 'She made the varsity team.'],
  ['The Blue Devil’s won again.', 'The Blue Devils won again.'],
  ['The blue devils won again.', 'The Blue Devils won again.'],
  ['The girls soccer team won.', 'The women’s soccer team won.'],
  ['The boys basketball team lost.', 'The men’s basketball team lost.'],
  ['“It was uh really fun,” Brooks said.', '“It was really fun,” Brooks said.'],
  ])('%s', (input, expected) => {
    expect(fixAll(input)).toBe(input);
    const issues = check(input).filter((i) => i.replacement !== null);
    expect(applySafeFixes(input, issues.map((i) => ({ ...i, safe: true })))).toBe(expected);
  });
});

describe('fixes offered on alerts', () => {
  const midnight = (text: string) => check(text).filter((i) => i.ruleId === 'house.noon-midnight');
  it.each([
    'The lock-in ends at 12 a.m. Monday.',
    'It ends at 12 a.m. Dec. 5.',
    'It ends at 12 a.m. on Monday.',
    'It ends at 12 a.m., Dec. 5.',
    'It ends at 12:00 AM Saturday, May 8.',
  ])('asks which night: %s', (text) => {
    expect(midnight(text)).toMatchObject([
      { safe: false, replacement: null, hint: 'Say which night: 11:59 p.m. or 12:01 a.m. and the day' },
    ]);
  });
  it.each([
    'It ends at 12 a.m.',
    'It ends at 12 a.m.\nMonday is a holiday.',
    'It ends at 12 a.m. Marching starts later.',
  ])('still offers midnight: %s', (text) => {
    expect(midnight(text)).toHaveLength(1);
    expect(midnight(text)[0].replacement).toMatch(/^midnight/);
  });
  // An alert, as before: the period after p.m. could end the sentence.
  it('12 p.m. Monday still becomes noon', () => {
    const text = 'Lunch is at 12 p.m. Monday.';
    const issues = midnight(text);
    expect(applySafeFixes(text, issues.map((i) => ({ ...i, safe: true })))).toBe('Lunch is at noon Monday.');
  });
});

describe('correct sentences never get a suggestion', () => {
  it.each(CORRECT_SENTENCES)('%s', (text) => {
    expect(check(text).filter((i) => i.safe).map((i) => `${i.ruleId}: ${i.original} -> ${i.replacement}`)).toEqual([]);
  });
});

// The B keeps the day of the week with the date (decided 2026-12-01).
describe('day of the week with a date', () => {
  it.each([
    'The game is on Tuesday, Dec. 8.',
    'On Tuesday, Dec. 8, they won.',
    'Tuesday, Dec. 8, is the game.',
    'It opens this Friday, Dec. 4.',
    'The game is next Tuesday, Dec. 8.',
    'Black Friday, Nov. 27, is busy.',
    'Every Friday, Dec. 4 included, is busy.',
  ])('%s', (text) => expect(check(text)).toEqual([]));
  it('keeps the day when the date itself needs a fix', () => {
    expect(fixAll('The game is on Tuesday, December 8th.')).toBe('The game is on Tuesday, Dec. 8.');
  });
  it('is not in the engine or the Hive', () => {
    expect(RULE_INFO['house.weekday-with-date']).toBeUndefined();
  });
});

// ---------------------------------------------------------------- Engine behavior

describe('engine', () => {
  it('every reported rule id has metadata', () => {
    const sample = 'On Tuesday, October 5th at 3:00 PM, 45% of the 10th graders e-mailed Mr. Smith in Fresno, CA!';
    for (const issue of check(sample)) expect(RULE_INFO[issue.ruleId]).toBeDefined();
  });

  it('safe fixes never overlap', () => {
    const issues = check('Lunch is at 12:00 PM on October 5th, 2026.').filter((i) => i.safe);
    const sorted = [...issues].sort((a, b) => a.start - b.start);
    for (let i = 1; i < sorted.length; i++) expect(sorted[i].start).toBeGreaterThanOrEqual(sorted[i - 1].end);
  });

  it('cleans the jazz festival paragraph without touching correct text', () => {
    const before = 'The first performance starts at 8:30, and performances run until 6pm. Burlingame has returned to this festival for all eight years Director of Music Dana Whitfield has worked at Burlingame.';
    expect(fixAll(before)).toBe(before.replace('6pm.', '6 p.m.'));
    expect(ids(before)).toContain('ap.time-no-ampm');
  });
});
