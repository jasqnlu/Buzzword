// Adversarial tests for word choice, punctuation, quotes and sports.
// Policy: a safe suggestion must never be wrong. A miss or a card (safe: false) beats a wrong fix.
// Word-choice rules leave the speaker's words alone inside quotes; formatting rules still apply.
// All names are made up.

import { describe, expect, it } from 'vitest';
import { check, fixAll } from '../index';
import type { Issue, Settings } from '../types';

/** Every input in this file, so the invariants at the bottom run on all of them. */
const ALL_INPUTS: string[] = [];
const track = (texts: string[]) => {
  ALL_INPUTS.push(...texts);
  return texts;
};

const ids = (text: string, settings?: Partial<Settings>) => check(text, { settings }).map((i) => i.ruleId);
const safeIssues = (text: string, settings?: Partial<Settings>) => check(text, { settings }).filter((i) => i.safe);

/** [input, expected after all safe fixes] */
type Fix = [string, string];

function fixes(name: string, cases: Fix[], settings?: Partial<Settings>) {
  track(cases.map(([input]) => input));
  describe(name, () => {
    it.each(cases)('%s', (input, expected) => {
      expect(fixAll(input, { settings })).toBe(expected);
    });
  });
}

/** Correct text: fixAll leaves it alone and nothing is offered as a safe suggestion. */
function unchanged(name: string, cases: string[], settings?: Partial<Settings>) {
  track(cases);
  describe(`${name} (must stay unchanged)`, () => {
    it.each(cases)('%s', (input) => {
      const safe = safeIssues(input, settings);
      expect(safe.map((i) => `${i.ruleId}: “${i.original}” → “${i.replacement}”`)).toEqual([]);
      expect(fixAll(input, { settings })).toBe(input);
    });
  });
}

/** Text that must not be flagged by the given rule at all. */
function clean(name: string, ruleId: string, cases: string[], settings?: Partial<Settings>) {
  track(cases);
  describe(`${name} (should not flag ${ruleId})`, () => {
    it.each(cases)('%s', (input) => {
      expect(ids(input, settings)).not.toContain(ruleId);
    });
  });
}

/** Cards: reported, but never changed automatically. */
function flags(name: string, ruleId: string, cases: string[]) {
  track(cases);
  describe(`${name} (card ${ruleId})`, () => {
    it.each(cases)('%s', (input) => {
      const issue = check(input).find((i) => i.ruleId === ruleId);
      expect(issue, `expected ${ruleId}`).toBeDefined();
      expect(issue!.safe).toBe(false);
      expect(fixAll(input)).toBe(input);
    });
  });
}

/** Hint-only questions: a card with a hint and no replacement. */
function asks(name: string, ruleId: string, cases: string[]) {
  track(cases);
  describe(`${name} (question ${ruleId})`, () => {
    it.each(cases)('%s', (input) => {
      const issue = check(input).find((i) => i.ruleId === ruleId);
      expect(issue, `expected ${ruleId}`).toBeDefined();
      expect(issue!.safe).toBe(false);
      expect(issue!.replacement).toBeNull();
      expect(issue!.hint).toBeTruthy();
    });
  });
}

// =========================================================================== WORDS

fixes('toward', [
  ['The team marched towards the end zone.', 'The team marched toward the end zone.'],
  ['Towards the end of the game, Burlingame pulled ahead.', 'Toward the end of the game, Burlingame pulled ahead.'],
  ['Money raised goes towards new uniforms.', 'Money raised goes toward new uniforms.'],
  ['The club is working towards a spring fundraiser.', 'The club is working toward a spring fundraiser.'],
  ['Her attitude towards practice changed.', 'Her attitude toward practice changed.'],
  ['The crowd surged towards the stage, and security stepped in.', 'The crowd surged toward the stage, and security stepped in.'],
]);
clean('towards inside quotes keeps the speaker’s word', 'ap.toward', track([
  '“We just kept moving towards the goal,” junior Talia Brenner said.',
  '“Towards the end, I was tired,” Brenner said.',
  '"We worked towards this all year," senior Oren Vasquez said.',
  'Brenner said the team was “moving towards something big.”',
]));
unchanged('toward already correct', [
  'The team marched toward the end zone.',
  'She leaned toward the microphone.',
  'Toward the end of the night, the band played an encore.',
  'He sang “Towards the Sun” at the showcase.',
]);

fixes('OK', [
  ['The coach said the plan was okay.', 'The coach said the plan was OK.'],
  ['The trip was okayed by the district.', 'The trip was OK’d by the district.'],
  ['Okay, so the results came in Friday.', 'OK, so the results came in Friday.'],
]);
unchanged('OK already correct and names', [
  'The plan was OK.',
  'The district OK’d the trip.',
  'They watched “Okay Computer” in class.',
  'They met at the Okay Cafe after school.',
]);

fixes('email', [
  ['Send an e-mail to the adviser.', 'Send an email to the adviser.'],
  ['She e-mailed the principal Monday.', 'She emailed the principal Monday.'],
  ['Students got e-mails about the schedule.', 'Students got emails about the schedule.'],
]);
unchanged('other e- words keep the hyphen', [
  'She read an e-book for English.',
  'The library lends e-readers.',
  'He started an e-commerce business.',
  'Students can email the adviser.',
]);

fixes('healthcare and asylum seeker', [
  ['The club raises money for health care workers.', 'The club raises money for healthcare workers.'],
  ['She wants to work in health-care.', 'She wants to work in healthcare.'],
  ['The speaker talked about asylum-seekers in the Bay Area.', 'The speaker talked about asylum seekers in the Bay Area.'],
]);
unchanged('healthcare names', ['The Affordable Health Care Act passed in 2010.']);

fixes('adviser', [
  ['Newspaper advisor Kelly Marlowe approved the issue.', 'Newspaper adviser Kelly Marlowe approved the issue.'],
  ['Each club needs an advisor.', 'Each club needs an adviser.'],
  ['The advisors met Friday.', 'The advisers met Friday.'],
]);
unchanged('adviser in a name or already right', [
  'Each club needs an adviser.',
  'She works for Pinecrest Advisors, a financial firm.',
]);

fixes('website', [
  ['The schedule is on the web site.', 'The schedule is on the website.'],
  ['Web sites crashed during registration.', 'Websites crashed during registration.'],
  ['Read more at theburlingameb.org today.', 'Read more at TheBurlingameB.org today.'],
]);
unchanged('website already right', ['The schedule is on the website.', 'Read more at TheBurlingameB.org.']);

// --- more than / over: always a question, never a fix
asks('over before an amount', 'house.more-than', [
  'The team won over 20 games this season.',
  'Over 300 students signed the petition.',
  'The fundraiser raised over $1,200.',
  'She has coached for over ten years.',
  'Tickets sold out in over two hours.',
]);
unchanged('over as a place or movement (no fix)', [
  'The ball flew over the fence.',
  'He jumped over the bar on his third try.',
  'She shot over two defenders for the layup.',
  'The team celebrated a 3-2 win over Aragon.',
  'Burlingame beat Mills 4-1 over the weekend.',
  'The game is over.',
  'They argued over the call for 10 minutes.',
  'The sophomore leapt over the hurdle.',
  'Over the summer, the team trained at the beach.',
  'The plane flew over the stadium during the anthem.',
  'He looked over his notes before the debate.',
  'The fight over parking continued.',
]);
clean('over not before an amount', 'house.more-than', track([
  'The ball flew over the fence.',
  'The team celebrated a 3-2 win over Aragon.',
  'Over the summer, the team trained at the beach.',
  'Burlingame won 3-2 over Aragon.',
  'Burlingame took a 2-1 lead over Carlmont.',
  'The game went into overtime.',
  '“We won over 20 games,” coach Rae Kimura said.',
]));
unchanged('more than already right', ['The team won more than 20 games.', 'More than 300 students signed it.']);

// --- farther / further: cards in narration, skipped in quotes
flags('farther and further', 'ap.farther', [
  'She ran 2 miles further than last year.',
  'The meet was moved further down the road.',
  'Practice is canceled until farther notice.',
  'The club wants farther discussion of the budget.',
]);
unchanged('further and farther used right', [
  'Practice is canceled until further notice.',
  'The board wants further discussion of the budget.',
  'She ran 2 miles farther than last year.',
  'The team hopes to go further in the playoffs this year.',
  'Further, the club plans a second drive.',
  'To further the cause, students wrote letters.',
  'The district will look further into the complaint.',
]);
clean('further in quotes', 'ap.farther', track([
  '“I ran 2 miles further than I ever had,” junior Mina Okafor said.',
]));

// --- lay / lie
flags('laying for lying', 'ap.lay-lie', [
  'The injured player was laying on the field.',
  'Students were laying on the grass after the race.',
]);
unchanged('lay and lie used right', [
  'He lay on the field for a minute before standing up.',
  'She lay down after the race.',
  'The injured player was lying on the field.',
  'The crew was laying new turf on the field.',
  'Workers were laying bricks for the new plaza.',
  'Hens were laying eggs at the farm.',
  'He laid the trophy on the table.',
  'They lie on the grass every lunch.',
  'The problem lies with the schedule.',
]);
clean('laying in quotes', 'ap.lay-lie', track([
  '“I was laying on the floor for an hour,” senior Dex Halvorsen said.',
]));

// --- who / that
flags('that for people', 'house.who-that', [
  'Students that play sports must get a physical.',
  'Teachers that attended the training got credit.',
  'Players that want to try out should sign up.',
]);
unchanged('who and that used right', [
  'Students who play sports must get a physical.',
  'The team that won the title will be honored.',
  'The club that meets Tuesdays sells baked goods.',
  'Teams that qualify go to CCS.',
  'The band that played at halftime is from Mills.',
  'Organizations that apply get a booth.',
  'The coach told the players that practice was canceled.',
  'The school reminded students that finals start Monday.',
  'She said students that day were tired.',
  'The ASB, which runs rallies, met Monday.',
]);
clean('that-for-people in quotes', 'house.who-that', track([
  '“Students that play sports work hard,” principal Ines Calloway said.',
]));
clean('who-that not for teams', 'house.who-that', track([
  'The team that won the title will be honored.',
  'The coach told the players that practice was canceled.',
  'The school reminded students that finals start Monday.',
  'He told students that are late to check in.',
]));

// --- mix-ups
flags('its, your, there, effect', 'house.mix-ups', [
  'Its a tradition at Burlingame.',
  'The team says its been a long season.',
  'Your going to love the show.',
  'Thanks, and your welcome.',
  'Players brought there own water bottles.',
  'The new rule will effect every student.',
]);
unchanged('mix-up lookalikes used right', [
  'The team lost its first game.',
  'The club held its a cappella concert Friday.',
  'It’s a tradition at Burlingame.',
  'You’re welcome to join the club.',
  'Your locker is in the B building.',
  'There are 40 players on the roster.',
  'The new rule will affect every student.',
  'The rule had a big effect on attendance.',
  'The district hopes to effect change in the schedule.',
  'Its own members voted on the name.',
]);
clean('mix-ups: its as possessive', 'house.mix-ups', track([
  'The team lost its first game.',
  'The club held its a cappella concert Friday.',
  'The school changed its bell schedule.',
  'The district hopes to effect change in the schedule.',
]));

// --- AP word cards
flags('comprised of', 'ap.comprise', ['The band is comprised of 12 players.']);
flags('amidst and amongst', 'ap.amid', ['The vote happened amidst protests.', 'The award was split amongst three clubs.']);
flags('syllabi', 'ap.syllabuses', ['Teachers handed out syllabi.']);
flags('entitled', 'ap.titled', ['She wrote a poem entitled “Home.”']);
flags('underway', 'ap.underway', ['The project is under way.']);
flags('principle', 'ap.principal', ['The vice principle spoke at the rally.']);
unchanged('AP words already right', [
  'The band comprises 12 players.',
  'The band is composed of 12 players.',
  'The vote happened amid protests.',
  'Every student is entitled to a locker.',
  'The project is underway.',
  'The principle of fairness guided the vote.',
  'The vice principal spoke at the rally.',
]);

// =========================================================================== PUNCTUATION

// --- Oxford comma: question only, never a fix; never flag a comma that's there
asks('missing Oxford comma', 'house.oxford-comma', [
  'They wore red, white and blue shirts.',
  'The volunteers sorted, boxed and delivered the cans.',
  'They met senior Maya Brooks, junior Sam Ortega and coach Dana Lee.',
]);
unchanged('Oxford comma lists (never a fix)', [
  'They wore red, white and blue shirts.',
  'The volunteers sorted, boxed and delivered the cans.',
  'The club sells cookies, brownies and lemonade.',
]);
clean('Oxford comma already there', 'house.oxford-comma', track([
  'They wore red, white, and blue shirts.',
  'The volunteers sorted, boxed, and delivered the cans.',
  'The club sells cookies, brownies, and lemonade.',
  'They met senior Maya Brooks, junior Sam Ortega, and coach Dana Lee.',
  'Students can choose soccer, tennis, or swimming.',
]));
clean('two-item phrases that aren’t lists', 'house.oxford-comma', track([
  'The chef added salt and pepper.',
  'She took black and white photos.',
  'She took large, black and white photos.',
  'The team ate macaroni and cheese after the game.',
  'They ran back and forth across the field.',
  'Rock and roll filled the gym.',
  'The game was a back-and-forth battle.',
  'After practice, players and coaches left.',
  'On Friday, seniors and juniors met.',
  'Maya Brooks, a junior and captain, scored twice.',
  'Ortega, however, and the coach disagreed.',
  'She moved from Reno, Nevada and loved it.',
  'Loud, proud and ready, the fans arrived.',
]));
unchanged('series of adjectives', [
  'It was a long, cold night.',
  'The tall, quiet sophomore scored twice.',
  'It was a hot, humid, exhausting practice.',
  'The bright red jerseys arrived Monday.',
]);
unchanged('commas everywhere, all correct', [
  'Burlingame, which won 3-1, faces Aragon next.',
  'If it rains, the game moves to Monday.',
  'The senior, who transferred last year, scored twice.',
  'Yes, the dance is still on.',
  'Well, that was close.',
]);

// --- hyphens and dashes
flags('en dash or double hyphen', 'ap.no-en-dash', [
  'The play – a comedy – opened Friday.',
  'The play--a comedy--opened Friday.',
  'Burlingame won 28 – 14.',
  'The fair runs Monday – Friday.',
]);
unchanged('dashes and hyphens done right', [
  'The play — a comedy — opened Friday.',
  'Burlingame won 28-14.',
  'The fair runs Monday-Friday.',
  'It runs 9-11 a.m. in the gym.',
  'The fair runs Jan. 5-9.',
  'She is a well-known coach.',
  'It is a family-owned shop.',
  'He is a part-time worker.',
  'The 5-year-old sang the anthem.',
  'The vote was 12 to 9.',
  'She is co-captain of the team.',
  'The re-sign deadline is Friday.',
  'The anti-vaping club met.',
  'The pre-K class visited.',
  'The game was a nail-biter.',
  'A first-year teacher led the club.',
  'He scored in the 89th minute — the latest goal of the season.',
]);
flags('-ly hyphen', 'ap.ly-hyphen', ['The newly-built gym opened.', 'It was a highly-anticipated game.']);
unchanged('-ly words that aren’t adverbs', [
  'It is a family-owned shop.',
  'She went to a friendly match.',
  'The newly built gym opened.',
  'The early-morning practice starts at 6 a.m.',
  'The holy-day schedule was posted.',
]);
flags('prefix hyphen', 'ap.prefixes', ['Pre-season starts Monday.', 'They will re-schedule the game.', 'The post-game interview ran long.']);
unchanged('prefixes already closed or kept', [
  'Preseason starts Monday.',
  'They will reschedule the game.',
  'The postgame interview ran long.',
  'He was re-signed by the league.',
  'The un-American comment drew boos.',
]);

// --- apostrophes
fixes('decades', [
  ['Music came from the 1960’s.', 'Music came from the 1960s.'],
  ['It was popular in the 1970’s and the 1980’s.', 'It was popular in the 1970s and the 1980s.'],
  ['The theme was the ’90’s.', 'The theme was the ’90s.'],
  ['The band played songs from the 1980\'s.', 'The band played songs from the 1980s.'],
]);
unchanged('apostrophes that aren’t quotes', [
  'The theme was the ’90s.',
  'The theme was the \'90s.',
  'The band played rock ’n’ roll all night.',
  'The band played rock \'n\' roll all night.',
  'Students wore ’80s outfits for spirit week.',
  'She graduated in ’19.',
  'The team’s season ended Friday.',
  'The players’ parents cheered.',
  'The women’s team won.',
  'It’s the class of ’27’s turn.',
  'The ASB’s budget grew.',
  'They visited many UCs.',
  'He got two A’s and a B.',
  'The ’Til Tuesday cover band played.',
  'Burlingame’s mascot is the Blue Devil.',
]);
// Mid-sentence, a decade can be possessive (“the 1960’s biggest hit”), so it stays a card.
flags('decade apostrophe mid-sentence', 'house.decades', ['Music from the 1960’s played.', 'The 1960\'s were wild.']);
flags('acronym plural or possessive', 'house.acronym-plural', ['He applied to many UC’s.']);
clean('possessive acronyms in quotes', 'house.acronym-plural', track(['“The ASB’s budget is tight,” Kimura said.']));

// --- punctuation inside quotes
fixes('comma and period inside quotes', [
  ['“It was great”, she said.', '“It was great,” she said.'],
  ['He called it “devastating”.', 'He called it “devastating.”'],
  ['"We were ready", junior Ada Fenwick said.', '"We were ready," junior Ada Fenwick said.'],
  ['The play is called “Rumors”.', 'The play is called “Rumors.”'],
  ['They sang “Seasons of Love”, “Defying Gravity” and “Tomorrow”.', 'They sang “Seasons of Love,” “Defying Gravity” and “Tomorrow.”'],
]);
unchanged('punctuation already inside quotes', [
  '“It was great,” she said.',
  'He called it “devastating.”',
  'Did he really say “we quit”?',
  'Who wrote “Hamlet”?',
  'He yelled, “Go!”',
  '“Are you ready?” coach Rae Kimura asked.',
  'The sign read “closed”; nobody came.',
  'She called it “fine”: not great, not bad.',
]);

// --- spaces and ellipses
fixes('one space', [
  ['The game ended.  Fans cheered.', 'The game ended. Fans cheered.'],
  ['Burlingame  won.', 'Burlingame won.'],
]);
fixes('ellipsis spacing', [
  ['It was long...but fun.', 'It was long ... but fun.'],
  ['“We tried…we really did,” Fenwick said.', '“We tried ... we really did,” Fenwick said.'],
]);
unchanged('ellipsis spacing already right', ['It was long ... but fun.', 'It was long. ... But fun.']);
flags('ellipsis at quote edge', 'ap.quote-ellipsis-edge', ['He said the game was “... the best of my life.”']);

// --- exclamation marks: card outside quotes, nothing inside
flags('exclamation in narration', 'house.exclamation', ['The team won the title!']);
clean('exclamation in a quote', 'house.exclamation', track(['“We did it!” junior Ada Fenwick said.', 'He yelled, “Go!”']));

// =========================================================================== QUOTES

// --- said verbs
fixes('plain speech verbs become said', [
  ['“It’s due Friday,” Brown explained.', '“It’s due Friday,” Brown said.'],
  ['“We won,” junior Sam Ortega noted.', '“We won,” junior Sam Ortega said.'],
  ['“The bus leaves at 6,” coach Rae Kimura stated.', '“The bus leaves at 6,” coach Rae Kimura said.'],
  ['“I think so,” Fenwick replied.', '“I think so,” Fenwick said.'],
  ['“It was a team effort,” senior Oren Vasquez commented.', '“It was a team effort,” senior Oren Vasquez said.'],
  ['“We need more practice,” Vasquez mentioned.', '“We need more practice,” Vasquez said.'],
  ['“Not yet,” Kimura responded.', '“Not yet,” Kimura said.'],
  ['"It\'s due Friday," Brown explained.', '"It\'s due Friday," Brown said.'],
]);
flags('loaded speech verbs stay cards', 'house.said-verbs', [
  '“We were robbed,” Vasquez claimed.',
  '“That’s the plan,” Kimura laughed.',
  '“I was nervous,” Fenwick admitted.',
  '“We’ll be back,” Ortega insisted.',
  '“It was fun,” Brenner joked.',
]);
fixes('said order', [
  ['“I hate the world,” said Lee.', '“I hate the world,” Lee said.'],
  ['“We were ready,” said senior Tomas Reyna.', '“We were ready,” senior Tomas Reyna said.'],
  ['“It was close,” said coach Rae Kimura.', '“It was close,” coach Rae Kimura said.'],
  ['“Practice starts at 3,” said biology teacher Hana Liddell.', '“Practice starts at 3,” biology teacher Hana Liddell said.'],
  ['“We won,” said Lee; the team cheered.', '“We won,” Lee said; the team cheered.'],
]);
unchanged('said order already right or long title', [
  '“I hate the world,” Lee said.',
  '“I love people,” said Queen of All Things Rad Kacey Hsu.',
  '“We were ready,” senior Tomas Reyna said.',
]);
unchanged('speech verbs inside the quote are the speaker’s words', [
  '“She explained it twice,” Brooks said.',
  '“He noted every mistake,” Reyna said.',
  '“I replied to every email,” Fenwick said.',
  '“Coach stated the rules,” Vasquez said.',
]);
unchanged('speech verbs not after a quote', [
  'Brooks explained the new schedule to parents.',
  'The coach noted that attendance was up.',
  'Reyna replied to the email Monday.',
  'She laughed when the buzzer sounded.',
  'Kimura confirmed the date Tuesday.',
]);
unchanged('quote mark styles', [
  '“It was great,” she said.',
  '"It was great," she said.',
  '“It was ‘amazing,’ honestly,” Fenwick said.',
  '“Coach told us, ‘Keep your head up,’ and we did,” Reyna said.',
  '"Coach told us, \'Keep your head up,\' and we did," Reyna said.',
  'She said the crowd was “electric.”',
  '“We practiced every day.\n\n“And it paid off,” Reyna said.',
  '“We practiced every day. We ran every morning.\n\n“By May, we were ready,” senior Tomas Reyna said.',
  '“Yes,” she said. “We did.”',
]);

// --- says: always a question unless the story is present tense
asks('says in a past-tense story', 'house.says', [
  '“It’s a big deal,” Brooks says.',
  '“We won,” Reyna said. “It was close,” Kimura says.',
]);
unchanged('says never auto-fixed', [
  '“It’s a big deal,” Brooks says.',
  '“We won,” Reyna said. “It was close,” Kimura says.',
]);
clean('says in a present-tense feature', 'house.says', track([
  'Every Wednesday, the courtyard turns into a store. “It’s my favorite day,” Rivers says. “I sell out by noon,” Rivers says.',
  '“It’s a big deal,” Brooks says. Every week she sews. “We won,” Lee says.',
]));
fixes('said order keeps says', [['“It’s a big deal,” says Brooks.', '“It’s a big deal,” Brooks says.']]);

// --- fillers: deleted from quotes (house), only when sure
fixes('fillers deleted from quotes', [
  ['“Um, so we practiced a lot,” Brooks said.', '“So we practiced a lot,” Brooks said.'],
  ['“I think, um, we did well,” Brooks said.', '“I think we did well,” Brooks said.'],
  ['“We were, uh, really tired,” Reyna said.', '“We were really tired,” Reyna said.'],
  ['“Uh, it was a long game,” Kimura said.', '“It was a long game,” Kimura said.'],
  ['“Ummm, I don’t know,” Fenwick said.', '“I don’t know,” Fenwick said.'],
  ['“Uhh, we lost,” Vasquez said.', '“We lost,” Vasquez said.'],
  ['"Um, so we practiced a lot," Brooks said.', '"So we practiced a lot," Brooks said.'],
  ['“It was, um, the best game of the year,” Reyna said.', '“It was the best game of the year,” Reyna said.'],
]);
fixes('fillers as ellipsis (AP setting)', [
  ['“I think, um, we did well,” Brooks said.', '“I think ... we did well,” Brooks said.'],
  ['“We were, uh, really tired,” Reyna said.', '“We were ... really tired,” Reyna said.'],
], { fillerStyle: 'ellipsis' });
unchanged('um and uh inside other words', [
  'Bring an umbrella to the game.',
  'The band released its first album.',
  'Umberto Salas scored twice.',
  'The drummer’s new album drops Friday.',
  'Humidity was high at the meet.',
  'The museum opens at 10 a.m.',
  'A chess club alum returned to coach.',
  'Uh-oh, the scoreboard went dark.',
  'The crowd chanted “uh-oh” after the miss.',
  '“The umpire made the call,” Kimura said.',
  '“Humility matters,” Kimura said.',
  '“Our album is called ‘Umbra,’” Fenwick said.',
  '“Summer is coming,” Fenwick said.',
  '“I bought an umbrella,” Fenwick said.',
]);
clean('fillers outside quotes are left alone', 'house.fillers', track([
  'Uh, this is narration.',
  'The um-brella stand broke.',
]));
unchanged('filler-like words that are not safe to remove', [
  '“I was, like, so nervous,” Fenwick said.',
  '“It was like a dream,” Fenwick said.',
  '“I would say that that was our best game,” Reyna said.',
  '“He said ‘um’ every time,” Reyna said.',
  'Students said “um” 40 times in the speech.',
  '“Hmm, let me think,” Kimura said.',
]);
flags('stutters are cards', 'house.stutter', ['“I-I didn’t know,” Brooks said.', '“The the the bus was late,” Brooks said.']);
unchanged('stutter lookalikes', [
  '“I would say that that was our best game,” Reyna said.',
  '“It was so-so,” Reyna said.',
  '“Bye-bye, season,” Reyna said.',
  '“We had had enough,” Reyna said.',
]);
flags('spoken spellings in quotes are cards', 'ap.slang-spelling', ['“We’re gonna win,” Reyna said.', '“I kinda knew,” Reyna said.']);

// --- word-choice rules skip quotes; formatting rules apply
fixes('formatting still applies inside quotes', [
  ['“The game is October 5,” Kimura said.', '“The game is Oct. 5,” Kimura said.'],
  ['“Send me an e-mail,” Kimura said.', '“Send me an email,” Kimura said.'],
  ['“It was okay,” Kimura said.', '“It was OK,” Kimura said.'],
  ['“We won.  Then we celebrated,” Kimura said.', '“We won. Then we celebrated,” Kimura said.'],
]);
unchanged('word choice kept inside quotes', [
  '“We moved towards the goal,” Brooks said.',
  '“Students that play sports work hard,” Kimura said.',
  '“I was laying on the floor,” Halvorsen said.',
  '“We ran further than ever,” Okafor said.',
  '“We won over 20 games,” Kimura said.',
  '“Its been a long season,” Kimura said.',
  '“The team played their best,” Kimura said.',
  '“The band is comprised of great kids,” Kimura said.',
  '“Amongst all of us, she’s the best,” Kimura said.',
]);

// =========================================================================== SPORTS

fixes('JV and varsity', [
  ['The junior varsity team won Friday.', 'The JV team won Friday.'],
  ['The jv team won Friday.', 'The JV team won Friday.'],
  ['Junior varsity tryouts start Monday.', 'JV tryouts start Monday.'],
]);
// Capitalized mid-sentence, these could be part of a name (J.V. Okafor, Varsity Theatre), so they stay cards.
flags('J.V. and capital Varsity', 'house.jv', ['The J.V. squad lost 2-1.', 'She made the Varsity team as a freshman.']);
unchanged('JV and varsity already right', [
  'The JV team won Friday.',
  'She made the varsity team as a freshman.',
  'Varsity tryouts start Monday.',
]);
fixes('coach is lowercase', [
  ['The team thanked Head Coach Rae Kimura.', 'The team thanked head coach Rae Kimura.'],
  ['“We were ready,” baseball Head Coach Dan Ortiz said.', '“We were ready,” baseball head coach Dan Ortiz said.'],
  ['Players gave Assistant Coach Lena Park a card.', 'Players gave assistant coach Lena Park a card.'],
]);
unchanged('coach already lowercase or a name', [
  'The team thanked head coach Rae Kimura.',
  'Coach Kimura called a timeout.',
  'Head coach Rae Kimura called a timeout.',
]);
fixes('Blue Devils', [
  ['The blue Devils won 3-1.', 'The Blue Devils won 3-1.'],
  ['Fans cheered for the Blue devils.', 'Fans cheered for the Blue Devils.'],
]);
flags('all-lowercase blue devils', 'house.blue-devils', ['The blue devils won 3-1.']);
unchanged('Blue Devils already right', [
  'The Blue Devils won 3-1.',
  'The Devils scored late.',
  'The Blue Devils’ coach was proud.',
]);
flags('Blue Devil’s plural', 'house.blue-devils', ['The Blue Devil’s won 3-1.']);
flags('boys and girls teams', 'house.mens-womens', ['The girls soccer team won.', 'The boys basketball team lost.', 'The girl’s volleyball team won.']);
unchanged('men’s and women’s already right, and boys not a team', [
  'The women’s soccer team won.',
  'The men’s basketball team lost.',
  'The boys left early.',
  'The girls cheered from the stands.',
]);
flags('PR and SB', 'house.pr-sb', ['She set a PR in the mile.', 'He ran an SB at the meet.']);

// --- yardage: 5 yard line, no hyphen (settled)
unchanged('yard lines and gains', [
  'He scored from the 5 yard line.',
  'The ball was spotted at the 20 yard line.',
  'He had a 9-yard gain on the play.',
  'She kicked a 32-yard field goal.',
  'He ran for 112 yards.',
  'The team was flagged for a 15-yard penalty.',
]);
flags('yard line with a hyphen', 'ap.yardage', ['He scored from the 5-yard line.', 'He had a nine-yard gain.']);
clean('yard line with no hyphen is right', 'ap.yardage', track(['He scored from the 5 yard line.', 'The ball sat at the 50 yard line.']));

// --- scores
flags('scores with to', 'ap.scores', ['Burlingame won 28 to 14.', 'The team opened with a 3 to 0 win over Carlmont.', 'They beat Half Moon Bay 28 to 14.']);
unchanged('scores already right, and to that isn’t a score', [
  'Burlingame won 28-14.',
  'The Blue Devils beat Aragon 3-1 on Friday.',
  'They lost 2-1 in overtime.',
  'The council voted 12 to 9.',
  'The club won 3 to 5 games a year.',
  'Burlingame took a 21-7 lead into halftime.',
  'The final score was 3-2.',
  'Practice runs from 3 to 5 p.m.',
]);
clean('votes and ranges are not scores', 'ap.scores', track([
  'The council voted 12 to 9.',
  'The club won 3 to 5 games a year.',
  'Practice runs from 3 to 5 p.m.',
  'The board approved it 4 to 1.',
]));

// --- sports words and group-it
flags('sports spellings', 'ap.sports-words', ['They led at half-time.', 'He ran into the endzone.', 'The quarter-back threw two touchdowns.']);
unchanged('sports spellings already right', [
  'They led at halftime.',
  'He ran into the end zone.',
  'The quarterback threw two touchdowns.',
  'The team will play off the bench.',
  'He made a hole-in-one at the course.',
  'She plays esports after school.',
]);
flags('team as it', 'house.group-it', ['The team played their best.']);
unchanged('team already it', ['The team played its best.', 'Team members played their best.', 'The players gave their best.']);
unchanged('ranks', ['The No. 1 team visits Friday.', 'She is the No. 2 seed.']);
flags('ranks spelled out', 'ap.rank', ['They beat the number one team.', 'She is the #2 seed.']);

// =========================================================================== FULL PARAGRAPHS

unchanged('realistic correct stories', [
  'The Blue Devils beat Aragon 3-1 on Friday, Oct. 9. Senior Tomas Reyna scored twice. “We wanted it more,” Reyna said. “The defense held up, and the crowd was loud.”',
  'Junior Ada Fenwick has run cross country for three years. “I love the hills,” Fenwick said. She ran 3 miles farther than last season and set a personal record.',
  'The JV team lost 2-1 in overtime. Head coach Rae Kimura said the team played its best. “We just ran out of time,” Kimura said.',
  'The ball flew over the fence in the seventh inning. Burlingame won 5-4 over Mills, and the dugout emptied.',
  'Practice is canceled until further notice, the district said in an email Tuesday.',
  'Students who want to join can email adviser Kelly Marlowe. The club, which meets Thursdays in A112, sells cookies, brownies, and lemonade.',
  'Music from the ’80s filled the gym, and students danced to rock ’n’ roll until 10 p.m.',
  '“It was, honestly, the best night of my life,” senior Oren Vasquez said.',
  'The team that won the league title will be honored at the rally.',
  'He lay on the field for a minute, then stood up and waved to the crowd.',
  'The quarterback scored from the 5 yard line with two minutes left.',
  'Brenner said the crowd was “electric” and the band was “unreal.”',
  'The theater department’s production of “Rumors” runs Thursday through Saturday.',
]);

// =========================================================================== MORE EDGE CASES

fixes('more fillers the engine is sure of', [
  ['“Umm... I guess,” Brenner said.', '“I guess,” Brenner said.'],
  ['“We were, um... tired,” Brenner said.', '“We were tired,” Brenner said.'],
  ['“I, uh, think so,” Brenner said.', '“I think so,” Brenner said.'],
  ['“Why? Um, because we can,” Brenner said.', '“Why? Because we can,” Brenner said.'],
  ['“We won, um.” Brenner smiled.', '“We won.” Brenner smiled.'],
  ['“Um, Umberto scored first,” Brenner said.', '“Umberto scored first,” Brenner said.'],
]);
// Not in ALL_INPUTS: in the ellipsis setting this one is a known bug (see the bottom).
describe('two fillers in a row (default setting)', () => {
  it('“Uh, um, I think so,” Talia Brenner said.', () => {
    expect(fixAll('“Uh, um, I think so,” Talia Brenner said.')).toBe('“I think so,” Talia Brenner said.');
    expect(fixAll('“I think, um, uh, we won,” Brenner said.')).toBe('“I think we won,” Brenner said.');
  });
});
unchanged('filler lookalikes that must stay', [
  '“Uh huh,” Brenner said.',
  '“Uh-huh,” Brenner said.',
  '“Mm-hmm,” Brenner said.',
  '“Hmm, maybe,” Brenner said.',
  '“Erm, we lost,” Brenner said.',
  '“We won,” he said, um, quietly.',
  '“The umpire was fair,” Brenner said.',
  '“I play the tuba and the drum,” Brenner said.',
  '“Uhura is my favorite character,” Brenner said.',
  'The yearbook theme was “Umbrella Academy.”',
]);
fixes('ellipses at quote edges get spacing only', [
  ['"We won..." Lee said.', '"We won ..." Lee said.'],
  ['“We tried…we really did.”', '“We tried ... we really did.”'],
]);
unchanged('more said cases that stay', [
  '“We won,” said Kimura, Thursday.',
  '“We won,” said Kimura Thursday night.',
  'The flyer read “Free food,” and students responded in droves.',
  'She sang “Hallelujah,” then answered questions.',
  '“Done,” Kimura said, and Fenwick noted the time.',
  '“It started small,” said Crane, who started the project.',
  '“Ready?” said the coach.',
  '“We’re done,” said Lee and Park.',
  '“We won,” Kimura said. “Explained simply, we hustled.”',
]);
fixes('said verbs after the quote, then the name moves', [
  ['“Why?” replied Lee.', '“Why?” Lee said.'],
  ['“Because,” answered Fenwick.', '“Because,” Fenwick said.'],
]);
unchanged('quote across a line break inside one paragraph', ['“We moved towards it,” Lee said. “Then we\nmoved again.”']);
unchanged('nested single quotes', [
  '“She told us, ‘Play like it’s your last game,’ and we did,” Reyna said.',
  '“The sign said ‘No running,’” Reyna said.',
  'Reyna said the coach’s message was “‘Win the day.’”',
]);
unchanged('sports scores and records', [
  'Burlingame improved to 12-3 overall and 6-1 in league.',
  'The Blue Devils (8-2) host Mills on Friday.',
  'She won the 100-meter dash in 12.4 seconds.',
  'He threw for 245 yards and three touchdowns.',
  'The team scored 21 points in the fourth quarter.',
  'Burlingame won the set 25-23.',
  'The relay team finished in 3:42.',
  'She went 3-for-4 with two RBIs.',
  'The 4x100 relay team broke the school record.',
  'Burlingame lost 56-49 in double overtime.',
]);
unchanged('hyphenated sports compounds', [
  'It was a come-from-behind win.',
  'The two-time league champion returns.',
  'She hit a walk-off single.',
  'He is a three-sport athlete.',
  'The 6-foot-2 senior blocked four shots.',
  'It was a must-win game.',
]);
unchanged('more apostrophes', [
  'The Devils’ defense held.',
  'The coaches’ meeting ran long.',
  'Fans waited outside the boys’ locker room.',
  'It’s the team’s third win.',
  'Students can’t park there.',
  'The ’70s-themed dance sold out.',
  'Y’all came out tonight.',
]);
unchanged('quotes in headlines and titles', [
  'The class read “Of Mice and Men” in October.',
  'She starred in “Into the Woods,” the spring musical.',
  'The band covered “Don’t Stop Believin’” at the rally.',
]);

// =========================================================================== INVARIANTS (every input above)

/** Rules that change a speaker's words; a safe fix from one of these inside a quote rewrites the quote. */
const WORD_CHOICE_RULES = new Set([
  'ap.toward', 'ap.farther', 'ap.lay-lie', 'ap.comprise', 'ap.amid', 'ap.syllabuses', 'ap.titled', 'house.who-that',
  'house.mix-ups', 'house.group-it', 'house.more-than', 'house.said-verbs', 'house.said-order', 'house.says',
  'house.adviser', 'house.jv', 'house.grade-names', 'house.vice-principal', 'house.mens-womens', 'house.pr-sb',
  'house.honorifics', 'house.school-name', 'house.ucsc', 'house.exclamation', 'house.stutter', 'ap.slang-spelling',
]);

const SETTINGS_VARIANTS: Array<[string, Partial<Settings>]> = [
  ['default', {}],
  ['ellipsis fillers, word percent', { fillerStyle: 'ellipsis', percentStyle: 'word' }],
];

function overlaps(issues: Issue[]): string[] {
  const safe = issues.filter((i) => i.safe).sort((a, b) => a.start - b.start);
  const out: string[] = [];
  for (let k = 1; k < safe.length; k++) {
    if (safe[k].start < safe[k - 1].end) out.push(`${safe[k - 1].ruleId} / ${safe[k].ruleId}`);
  }
  return out;
}

describe('invariants on every input', () => {
  const inputs = [...new Set(ALL_INPUTS)];
  for (const [label, settings] of SETTINGS_VARIANTS) {
    describe(label, () => {
      it.each(inputs)('%s', (text) => {
        const issues = check(text, { settings });
        for (const i of issues) {
          expect(i.original, i.ruleId).toBe(text.slice(i.start, i.end));
          expect(i.end, i.ruleId).toBeGreaterThan(i.start);
          if (i.safe) expect(typeof i.replacement, i.ruleId).toBe('string');
          if (i.safe && i.inQuote) expect(WORD_CHOICE_RULES.has(i.ruleId), `safe ${i.ruleId} inside a quote`).toBe(false);
        }
        expect(overlaps(issues)).toEqual([]);
        const once = fixAll(text, { settings });
        expect(fixAll(once, { settings })).toBe(once);
        expect(check(once, { settings }).filter((i) => i.safe)).toEqual([]);
      });
    });
  }
});

// =========================================================================== KNOWN BUGS (engine)
// Each of these fails today. it.fails keeps the suite green; when one starts passing, the engine was fixed.

/** The output must be one of these (the first is always "leave it alone"). */
function knownBug(name: string, cases: Array<[string, string[]]>, settings?: Partial<Settings>, missOnly = false, fixed = false) {
  describe(name, () => {
    (fixed ? it.each(cases) : it.fails.each(cases))('%s', (input, allowed) => {
      expect(missOnly ? allowed : [input, ...allowed]).toContain(fixAll(input, { settings }));
    });
  });
}

describe('KNOWN BUGS (engine)', () => {
  // SEVERE: house.said-verbs treats any plain-speech verb after a closing quote as attribution (house.ts:239-240).
  knownBug('said-verbs rewrites verbs that are not attribution', [
    ['The team sang “Sweet Caroline,” and the crowd responded.', []],
    ['The coach yelled “Go!” and the players responded.', []],
    ['The crowd chanted “Let’s go Devils,” and the team responded.', []],
    ['Her essay, “Why We Run,” noted the cost of shoes.', []],
    ['The report, “Safe Schools,” mentioned three incidents.', []],
    ['Senior Ada Fenwick, who wrote “Blue,” explained the plot.', []],
  ], undefined, false, true);
  // SEVERE: house.said-order's SPEAKER takes any capitalized word after the name (house.ts:257, 265).
  knownBug('said-order swallows a day, a month or an abbreviation into the name', [
    ['“We’re ready,” said Kimura Friday.', ['“We’re ready,” Kimura said Friday.']],
    ['“It was fun,” said Lena Park Saturday.', ['“It was fun,” Lena Park said Saturday.']],
    ['“We won,” said Kimura Oct. 3.', ['“We won,” Kimura said Oct. 3.']],
    ['“Hi,” said Tomas Reyna Jr.', ['“Hi,” Tomas Reyna Jr. said.']],
    ['“Hi,” said Ines St. Clair.', ['“Hi,” Ines St. Clair said.']],
  ], undefined, false, true);
  // SEVERE: house.coach-lower lowercases Head/Assistant Coach before any capital, even inside a name (house.ts:171).
  knownBug('coach-lower breaks award and committee names', [
    ['She won the Head Coach Award.', []],
    ['The school’s Head Coach Search Committee met.', []],
    ['Players celebrated Assistant Coach Appreciation Day.', []],
  ], undefined, false, true);
  // SEVERE: house.punct-inside-quotes reads an inch mark after a digit as a closing quote (house.ts:285).
  knownBug('punct-inside-quotes moves punctuation into inch marks', [
    ['The TV is 55", and it was cheap.', []],
    ['He is 6\'2".', ['He is 6-foot-2.']],
  ], undefined, false, true);
  // Fixed: ap.ellipsis no longer adds a space before a comma or question mark.
  describe('ellipsis spacing before punctuation', () => {
    it.each([
      ['We tried…, and failed.', ['We tried ..., and failed.']],
      ['Really...?', ['Really ...?']],
    ] as Array<[string, string[]]>)('%s', (input, allowed) => {
      expect([input, ...allowed]).toContain(fixAll(input));
    });
  });
  // SEVERE: house.fillers deletes both commas around the filler, even when one belongs to the sentence (house.ts:307).
  knownBug('fillers take a needed comma with them', [
    ['“I was, like, um, nervous,” Fenwick said.', ['“I was, like, nervous,” Fenwick said.']],
    ['“Like, um, we tried,” Fenwick said.', ['“Like, we tried,” Fenwick said.']],
    ['“When we lost, um, it hurt,” Fenwick said.', ['“When we lost, it hurt,” Fenwick said.']],
    ['“We had pizza, um, salad and soda,” Fenwick said.', ['“We had pizza, salad and soda,” Fenwick said.']],
    ['“If you want, um, we can go,” Fenwick said.', ['“If you want, we can go,” Fenwick said.']],
    ['“Uh, yeah, um, we won,” Fenwick said.', ['“Yeah, we won,” Fenwick said.']],
    // Worst: the comma before the closing quote is lost and a space is left behind: “We won ” Lee said.
    ['“We won, um,” Lee said.', ['“We won,” Lee said.']],
  ], undefined, false, true);
  // SEVERE (AP filler setting): the ellipsis form ignores the quote's edges (house.ts:300).
  knownBug('ellipsis fillers at a quote edge', [
    // Makes a quote start with an ellipsis, which ap.quote-ellipsis-edge itself flags.
    ['“Um, so we practiced a lot,” Brooks said.', ['“So we practiced a lot,” Brooks said.']],
    ['“Um... we won,” Lee said.', ['“We won,” Lee said.']],
  ], { fillerStyle: 'ellipsis' }, false, true);
  // Fixed: a filler before a closing quote keeps the comma, and fillers in a row become one ellipsis.
  knownBug('ellipsis fillers before a closing quote and in a row (fixed)', [
    ['“We won, um,” Lee said.', ['“We won,” Lee said.']],
    ['“I think, um, uh, we won,” Lee said.', ['“I think ... we won,” Lee said.']],
  ], { fillerStyle: 'ellipsis' }, false, true);
  // SEVERE (AP filler setting): two fillers in a row become two ellipses, “I think ...  ... we won,” and then
  // ap.ellipsis and house.one-space keep offering safe fixes that never settle (house.ts:300).
  knownBug('ellipsis fillers, two in a row', [
    ['“Uh, um, I think so,” Lee said.', ['“I think so,” Lee said.']],
  ], { fillerStyle: 'ellipsis' }, false, true);
  // FIXED (last argument): findQuoteSpans used to end every quote at a line break, so a multi-paragraph quote's
  // first paragraph (no closing mark, by convention) is treated as narration and word-choice fixes run on it.
  knownBug('word choice changed inside a quote that runs across paragraphs', [
    ['“We moved towards the goal.\n\n“And we got there,” Lee said.', []],
    ['“We practiced every day, and towards the end we got better.\n\n“It paid off,” Reyna said.', []],
  ], undefined, false, true);
  // FIXED (last argument): same cause, so fillers in that first paragraph were not removed.
  knownBug('filler missed in the first paragraph of a long quote', [
    ['“Um, it was hard.\n\n“But we won,” Reyna said.', ['“It was hard.\n\n“But we won,” Reyna said.']],
  ], undefined, true, true);
  // MINOR (miss): only double quotes are handled; a comma after a closing single quote is left outside (house.ts:285).
  describe('comma outside a nested single quote', () => {
    it('“It was ‘amazing’,” Fenwick said.', () => {
      expect(check('“It was ‘amazing’,” Fenwick said.').map((i) => i.ruleId)).toContain('house.punct-inside-quotes');
    });
  });
});
