import { describe, expect, it } from 'vitest';
import { QUIZ_INFO, RULE_INFO, check } from '../index';
import { GUIDE_RULES } from './guides';

/** [rule, wrong text, what the alert proposes (null = hint only)] */
const FLAGS: Array<[string, string, string | null]> = [
  ['ap.ages', 'The five-year-old girl ran.', '5-year-old'],
  ['ap.ages', 'A 16 year old student won.', '16-year-old'],
  ['ap.ages', 'Her son is six years old.', '6 years old'],
  ['ap.measurements', 'The wall is six feet tall.', '6'],
  ['ap.measurements', 'It was eighty degrees outside.', '80'],
  ['ap.yardage', 'He had a nine-yard gain.', '9-yard'],
  ['ap.scores', 'Burlingame won 28 to 14.', '28-14'],
  ['ap.rank', 'They beat the number one team.', 'No. 1'],
  ['ap.rank', 'She is the #2 seed.', 'No. 2'],
  ['ap.no-en-dash', 'It runs Jan. 1–4.', '-'],
  ['ap.no-en-dash', 'The play – a comedy – opened.', ' — '],
  ['ap.job-titles', 'We met Professor Sam Ortega there.', 'professor'],
  ['ap.title-after-name', 'Dana Lee, Principal of the school, spoke.', 'principal'],
  ['ap.degrees', 'She has a masters degree.', 'master’s degree'],
  ['ap.degrees', 'He has an associate’s degree.', 'associate degree'],
  ['ap.suicide', 'He committed suicide.', null],
  ['ap.acronym-parens', 'The Student Union (SU) met.', null],
  ['ap.holidays', 'School is closed for President’s Day.', 'Presidents Day'],
  ['ap.holidays', 'Plans for New Years Eve changed.', 'New Year’s'],
  ['ap.last-next-day', 'They won last Tuesday.', null],
  ['ap.street-plural', 'It is at Sixth and Seventh Streets.', 'streets'],
  ['ap.prefixes', 'Pre-season starts soon.', 'Preseason'],
  ['ap.prefixes', 'They will re-schedule it.', 'reschedule'],
  ['ap.sports-words', 'They led at half-time.', 'halftime'],
  ['ap.sports-words', 'He ran into the endzone.', 'end zone'],
  ['ap.tech-names', 'She has a youtube channel.', 'YouTube'],
  ['ap.tech-names', 'The wifi went down.', 'Wi-Fi'],
  ['ap.ly-hyphen', 'The newly-built gym opened.', 'newly '],
  ['ap.comprise', 'The band is comprised of 12 players.', 'composed of'],
  ['ap.syllabuses', 'Teachers posted syllabi.', 'syllabuses'],
  ['ap.principal', 'The vice principle spoke.', 'principal'],
  ['house.class-names', 'She teaches Biology here.', 'biology'],
  ['house.who-that', 'Students that play sports came.', 'Students who'],
  ['house.group-it', 'The team played their best.', 'its'],
  ['house.mix-ups', 'They said its a tradition.', 'it’s'],
  ['house.mix-ups', 'It will effect students.', 'affect'],
  ['ap.ages', 'The 16 year old won.', '16-year-old'],
  ['ap.ages', 'The sixteen-year-old sophomore won.', '16-year-old'],
  ['ap.degrees', 'She has a masters in biology.', 'master’s'],
  ['ap.title-after-name', 'Dana Lee, Principal, spoke.', 'principal'],
  ['ap.measurements', 'It is six\u00a0miles away.', '6'],
  ['ap.yardage', 'He kicked a nine-yard field goal.', '9-yard'],
  ['ap.scores', 'They beat Half Moon Bay 28 to 14.', '28-14'],
  ['ap.scores', 'Burlingame fell 28 to 14 on Friday.', '28-14'],
  ['ap.scores', 'The team opened with a 3 to 0 win over Carlmont.', '3-0'],
  ['ap.scores', 'They held a 14 to 7 lead at halftime.', '14-7'],
  ['ap.rank', 'She is ranked number one.', 'No. 1'],
  ['ap.rank', 'It is the #1 goal.', 'No. 1'],
  ['ap.no-en-dash', 'They won 28 – 14.', '-'],
  ['ap.no-en-dash', 'It runs Monday – Friday.', '-'],
  ['ap.no-en-dash', 'The play--a comedy--opened.', ' — '],
  ['ap.degrees', 'She earned a Masters Degree.', 'master’s degree'],
  ['ap.degrees', 'She is working on her PhD.', 'Ph.D.'],
  ['ap.holidays', 'It was the end of Daylight Savings Time.', 'daylight saving time'],
  ['ap.last-next-day', 'Next Friday, the band plays.', null],
  ['ap.prefixes', 'They re-applied for it.', 'reapplied'],
  ['ap.prefixes', 'They out-scored Aragon.', 'outscored'],
  ['ap.sports-words', 'They led at half time.', 'halftime'],
  ['ap.sports-words', 'He ran to the Endzone.', 'end zone'],
  ['ap.sports-words', 'E-sports grew.', 'Esports'],
  ['ap.tech-names', 'The WIFI went down.', 'Wi-Fi'],
  ['ap.tech-names', 'She bought a Smart Phone.', 'smartphone'],
  ['ap.ly-hyphen', 'It is environmentally-friendly.', 'environmentally '],
  ['ap.principal', 'Principle Dana Lee spoke.', 'Principal'],
  ['ap.principal', 'The principle said no.', 'principal'],
  ['house.class-names', 'Her Biology class met.', 'biology'],
  ['house.group-it', 'The choir performed their best.', 'its'],
  ['house.mix-ups', 'They bring there own lunch.', 'their'],
  ['ap.measurements', 'It was 0 degrees.', 'zero'],
  ['ap.underway', 'The project is under way.', 'underway'],
  ['ap.premiere', 'They went to the season premier.', 'premiere'],
  ['ap.premiere', 'It is a premiere program.', 'premier'],
  ['ap.farther', 'She ran 2 miles further.', 'farther'],
  ['ap.farther', 'They need farther discussion.', 'further'],
  ['ap.lay-lie', 'He was laying on the floor.', 'lying'],
  ['ap.company', 'She works for Acme, Inc.', ' '],
  ['ap.city-of', 'The City of Burlingame agreed.', 'city'],
  ['ap.city-of', 'It is near the City of San Mateo.', 'city'],
  ['ap.brackets', '“It [the gym] is new,” Lee said.', null],
  ['ap.titled', 'She wrote a book entitled “Home.”', 'titled'],
  ['ap.amid', 'He sat amongst friends.', 'among'],
  ['ap.yardage', 'The ball is on the five-yard line.', '5 yard line'],
  ['ap.yardage', 'It stopped at the 5-yard line.', '5 yard line'],
  ['ap.measurements', 'They built a 6 foot wall.', '6-foot'],
  ['ap.measurements', 'They ran a three-mile race.', '3-mile'],
  ['ap.no-en-dash', 'It runs Jan. 1 - 4.', '-'],
  ['ap.no-en-dash', 'They won 28 - 14.', '-'],
  ['ap.prefixes', 'It seemed unAmerican to Lee.', 'un-American'],
  ['ap.prefixes', 'They will co-operate.', 'cooperate'],
  ['ap.ly-hyphen', 'It is an easily-remembered rule.', 'easily '],
];

/** Correct sentences none of these rules may flag. */
const FINE = [
  'The 5-year-old girl ran.', 'Her son is 6 years old.', 'Five-year-old Lee ran.', 'The 16-year-old won.', 'She waited three years.', 'He earned two degrees.',
  'The wall is 6 feet tall.', 'He walked a mile.', 'Six feet is tall.', 'It passed 12 to 9.', 'Burlingame won 28-14.', 'They won 3 to 5 percent more.', 'She won two to three awards.',
  'A number of teams came.', 'They are the No. 1 team.', 'It runs Jan. 1-4.', 'The play — a comedy — opened.',
  'We met professor Sam Ortega there.', 'Principal Dana Lee spoke.', 'Student Union President Dana Lee spoke.', 'Teacher Appreciation Week began.', 'Dana Lee, principal of the school, spoke.',
  'She has a master’s degree.', 'She earned a Master of Science.', 'He has an associate degree.', 'The Associated Student Body (ASB) met.', 'The score (12-9) stood.',
  'Presidents Day is Monday.', 'The president’s day was long.', 'New Year’s Eve is near.', 'Two new years passed.', 'They won Tuesday.', 'The last day was Tuesday.', 'It is at Sixth and Seventh streets.',
  'Preseason starts soon.', 'She teaches pre-K.', 'He will re-sign with the team.', 'They led at halftime.', 'She works half time.', 'He will play off the bench.', 'The end zone was muddy.', 'They kick off at noon.',
  'She has a YouTube channel.', 'The Wi-Fi went down.', 'See youtube.com for it.', 'The newly built gym opened.', 'It is a family-owned shop.', 'An early-season win helped.',
  'The band comprises 12 players.', 'The school principal spoke.', 'It was the principle of the thing.',
  'She teaches AP Statistics here.', 'He takes AP Biology.', 'She studies Spanish.', 'He joined the History Club.', 'The History of Burlingame opened.',
  'Students who play sports came.', 'The game that won was fun.', 'They told students that teachers were ready.', 'The team played its best.', 'Team members played their best.',
  'The school and its teachers met.', 'Bring your own lunch.', 'There are two teams.', 'It will affect students.', 'The new coach will effect change.', 'It had an effect on students.',
  // Found by an independent check on Nov. 30, 2026.
  'No one team dominated the league.', 'There is no one reason for it.', 'No one player can win.', 'He won the “Number One Player Award.”',
  'We elected Associated Student Body President Maya Cole.', 'The Student Leadership Council met.', 'They held the Teacher Appreciation Week Breakfast.', 'The Student Activities Office closed.', 'They read “The Librarian Saves Christmas.”',
  'Sixteen-year-old Lee won.', 'The masters in the gallery are famous.', 'She has a master’s in biology.', 'The twenty-five-year-old coach spoke.', 'She is thirty-two years old.', 'They ran twenty-six miles.', 'It is one hundred five yards long.', 'He had a twenty-five-yard run.', 'The Five-Year-Old Club met.',
  'It went the whole nine yards.', 'She stood on her own two feet.', 'They watched “Three Miles High.”', 'It had ten degrees of difficulty.',
  'They won 10 to 12 games each season.', 'He lost 10 to 15 pounds.', 'They won 4 to 5 sets.', 'It means winning 5 to 10 dollars.',
  'The equation 5 – 3 was easy.', 'Dana Lee (MVP) spoke.', 'UC Santa Barbara (UCSB) won.', 'He shops at Amazon Web Services (AWS).', 'He lives in Burlingame (CA).', '“Merry Xmas,” Lee said.',
  'It is the last Friday of each month.', 'It was the seniors’ last Friday on campus.', 'The next Saturday, the team won.', 'The Safe and Healthy Streets Act passed.', 'The Bridges and Local Roads Program began.',
  'It was a post-Warriors life.', 'It is a pre-Gamestop idea.', 'They will kick-off the season.', 'They play-off the tie.', 'He has a half-time job.', 'He got his quarter back.', 'A hole in one of the walls leaked.', 'It was a goal-line stand.', 'The Burlingame eSports Club met.',
  'They use next-gen AI tools.', 'Email wifi@example.com.', 'See youtube.be/abc.', 'Follow @youtube and #youtube.', '“Gen AI is cool,” Lee said.', 'The Gen AI Club met.', 'The syllabi’s dates changed.',
  'The curly-haired dog ran.', 'An Italy-based group came.', 'It was butterfly-shaped.', 'The ugly-looking hat won.', 'Philly-inspired food sold out.',
  'Respect is a school principle.', 'Other high school principles matter.', 'He attended the London School of Economics.', 'The Department of Psychology met.', 'She starred in Chemistry, a play.',
  'She told students that work was due Monday.', 'He reminded players that play would resume.', 'He told parents that need-based aid ended.',
  'The band played as parents took their seats.', 'The team won after players raised their level.', 'The club is for students and their families.', 'The team was cheered by fans waving their flags.',
  'Its a cappella group sang.', 'Its not-for-profit arm grew.', 'Open your welcome packet.', 'People there own cars.', 'When they got there teachers were waiting.', 'They can effect real change.', 'It could effect lasting reform.', 'It is a 16-year-old tradition.',
  'It was zero degrees.', 'It fell to 10 degrees.', 'The ball is on the 5 yard line.', 'She met Professor Emeritus Dana Lee.',
  'The project is underway.', 'They are under way too much stress.', 'They went to the season premiere.', 'The Premier League began.', 'The premier spoke.', 'It is a premier program.',
  'She ran 2 miles farther.', 'They need further discussion.', 'She is laying the book on the floor.', 'He was lying on the floor.', 'They are laying down rules.',
  'She works for Acme Inc.', 'The city of Burlingame agreed.', 'They watched “The City of Angels.”', 'The City of Burlingame Parks Department met.', 'Redwood City won.', 'The [draft] is due.',
  'She is entitled to a break.', 'She wrote a book titled “Home.”', 'He sat among friends.', '“He sat amongst friends,” Lee said.',
  'They built a 6-foot wall.', 'He is 6 feet tall.', 'They ran a 3-mile race.', 'It is a 6 foot and 2 inch board.', 'A small-business owner spoke.', 'It seemed un-American to Lee.', 'It used an anti-inflation plan.',
  'The board voted 4 to 1 for the plan.', 'It passed on a 4 to 1 vote.', 'Kids ages 5 to 12 can join.', 'It was a 10 to 15 minute walk.',
  'It is a sub-subparagraph.', 'They cooperate.', 'It is an easily remembered rule.', 'The problem 5 - 3 was easy.', 'She is 5 years old.',
];

describe('guide rules', () => {
  it.each(FLAGS)('%s flags: %s', (id, text, want) => {
    const hit = check(text).find((i) => i.ruleId === id);
    expect(hit, 'no alert').toBeDefined();
    expect(hit!.safe).toBe(false);
    expect(hit!.replacement).toBe(want);
    if (want === null) expect(hit!.hint).toBeTruthy();
  });
  it.each(FINE)('leaves alone: %s', (text) => {
    const mine = new Set(GUIDE_RULES.map((r) => r.id));
    expect(check(text).filter((i) => mine.has(i.ruleId)).map((i) => `${i.ruleId}: ${i.original}`)).toEqual([]);
  });
  it('has a test for every rule and is never a suggestion', () => {
    for (const r of GUIDE_RULES) {
      expect(FLAGS.some(([id]) => id === r.id), r.id).toBe(true);
      expect(RULE_INFO[r.id].safe).toBe(false);
    }
  });
});
