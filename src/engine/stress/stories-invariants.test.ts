// Whole-story behavior and engine invariants, written as an adversarial suite.
// 1. Full-length B stories in correct AP + house style must come back untouched.
// 2. Dirty copies of a few of them must come back exactly clean.
// 3. A seeded fuzzer builds thousands of inputs and checks the engine's promises on each.
// 4. Odd inputs (empty, huge, emoji, \r\n, zero-width, URLs...) and every settings combination.
// Real engine bugs live in describe('KNOWN BUGS') as it.fails, so the suite stays green until they're fixed.

import { describe, expect, it } from 'vitest';
import { applySafeFixes, check, fixAll, RULE_INFO } from '../index';
import type { Issue, Settings } from '../index';
import { CORRECT_SENTENCES } from '../fixtures/correct';
import { STORIES } from '../fixtures/stories';
import { HELD_STORIES } from '../fixtures/stories-held';
import { JAZZ_DRAFT } from '../fixtures/jazz';
import { SAMPLE_DRAFT } from '../fixtures/sample';

// ---------------------------------------------------------------- helpers

/** mulberry32: small, fast, deterministic. */
function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SETTINGS: Array<Partial<Settings>> = [
  {},
  { percentStyle: 'symbol', fillerStyle: 'delete' },
  { percentStyle: 'symbol', fillerStyle: 'ellipsis' },
  { percentStyle: 'word', fillerStyle: 'delete' },
  { percentStyle: 'word', fillerStyle: 'ellipsis' },
];

const show = (text: string, settings?: Partial<Settings>) =>
  check(text, { settings }).map((i) => `${i.safe ? 'SAFE' : 'card'} ${i.ruleId} | ${i.original} -> ${i.replacement ?? '(flag)'}`);
const safeOf = (text: string, settings?: Partial<Settings>) => check(text, { settings }).filter((i) => i.safe);
const idsOf = (text: string, settings?: Partial<Settings>) => check(text, { settings }).map((i) => i.ruleId);

/** Split into sentences, roughly: good enough to build fuzz input. */
const ABBREV_END = /(?:\b(?:a\.m|p\.m|Jan|Feb|Aug|Sept|Oct|Nov|Dec|No|St|Ave|Blvd|Mr|Mrs|Ms|Dr|Rev|Jr|vs)|\b[A-Z]|\.[A-Z])\.$/;
const sentences = (text: string) =>
  text.split(/\r?\n/).flatMap((p) => {
    const out: string[] = [];
    for (const piece of p.split(/(?<=[.!?][”"’)]*)\s+(?=[“"‘A-Z0-9])/)) {
      if (out.length && ABBREV_END.test(out[out.length - 1])) out[out.length - 1] += ` ${piece}`;
      else out.push(piece);
    }
    return out;
  }).map((s) => s.trim()).filter(Boolean);
const paragraphs = (text: string) => text.split('\n').filter((p) => p.trim());

/**
 * Every promise check() and fixAll() make, for one input. Returns broken promises as strings.
 * `known` lets a documented bug through so the fuzzer can keep running; each one has an it.fails below.
 */
function brokenPromises(text: string, settings: Partial<Settings>, known: (kind: string, i?: Issue) => boolean = knownBug): string[] {
  const out: string[] = [];
  const say = (kind: string, i?: Issue) => {
    if (!known(kind, i)) out.push(`${kind}${i ? ` [${i.ruleId} "${i.original}" -> "${i.replacement}"]` : ''} in ${JSON.stringify(text)}`);
  };
  let issues: Issue[];
  try {
    issues = check(text, { settings });
  } catch (e) {
    return [`check threw ${String(e)} on ${JSON.stringify(text)}`];
  }
  for (const i of issues) {
    if (!(Number.isInteger(i.start) && Number.isInteger(i.end))) say('non-integer offsets', i);
    if (!(i.start >= 0 && i.start < i.end && i.end <= text.length)) say('out of bounds', i);
    if (text.slice(i.start, i.end) !== i.original) say('original != text.slice(start, end)', i);
    const info = RULE_INFO[i.ruleId];
    if (!info) { say('unknown ruleId', i); continue; }
    if (info.pack !== i.pack || info.category !== i.category || info.title !== i.title) say('metadata differs from RULE_INFO', i);
    if (i.safe && !info.safe) say('safe issue from an alert-only rule', i);
    if (i.safe && typeof i.replacement !== 'string') say('safe issue without a replacement', i);
    if (i.replacement !== null && i.replacement === i.original) say('replacement equals original', i);
    if (info.inQuotes === 'skip' && i.inQuote) say('quote-skipping rule fired inside a quote', i);
    if (info.inQuotes === 'only' && !i.inQuote) say('quote-only rule fired outside a quote', i);
  }
  for (let a = 1; a < issues.length; a++) if (issues[a].start < issues[a - 1].start) say('issues not sorted');
  const safe = issues.filter((i) => i.safe);
  for (let a = 0; a < safe.length; a++) {
    for (let b = a + 1; b < safe.length; b++) {
      if (safe[a].start < safe[b].end && safe[b].start < safe[a].end) say('safe issues overlap', safe[b]);
    }
  }
  // Unsafe issues are never applied: text outside every safe range survives one pass, in order.
  const once = applySafeFixes(text, issues);
  let expected = '';
  let at = 0;
  for (const s of [...safe].sort((x, y) => x.start - y.start)) {
    expected += text.slice(at, s.start) + s.replacement;
    at = s.end;
  }
  expected += text.slice(at);
  if (once !== expected) say('applySafeFixes changed something besides the safe ranges');
  let fixed: string;
  try {
    fixed = fixAll(text, { settings });
  } catch (e) {
    return [...out, `fixAll threw ${String(e)} on ${JSON.stringify(text)}`];
  }
  if (fixAll(fixed, { settings }) !== fixed) say('fixAll not idempotent');
  for (const left of check(fixed, { settings }).filter((i) => i.safe)) say('safe issue left after fixAll', left);
  if ((fixed.match(/\n/g) ?? []).length !== (text.match(/\n/g) ?? []).length) {
    for (const s of safe.filter((i) => i.original.includes('\n'))) say('safe fix removes a paragraph break', s);
    if (!safe.some((i) => i.original.includes('\n'))) say('fixAll changed the paragraph count');
  }
  return out;
}

const DATE_RULES = new Set(['ap.month-abbrev', 'ap.month-spelled', 'ap.month-year', 'ap.date-ordinal']);
/** Bugs with an it.fails in KNOWN BUGS. The fuzzer lets exactly these through. */
function knownBug(kind: string, i?: Issue): boolean {
  if (!i) return false;
  // BUG 1: "in March. 15 seniors" -> "March 15 seniors" (a full month's sentence period is read as an abbreviation).
  if (DATE_RULES.has(i.ruleId) && /^[A-Z][a-z]{2,}\.\s/.test(i.original) && !/^(?:Jan|Feb|Aug|Sept?|Oct|Nov|Dec)\./.test(i.original)) return true;
  // BUG 2: dates join across a paragraph break ("October\n5"). plan.ts refuses to suggest these, so it's a card in Docs.
  if (DATE_RULES.has(i.ruleId) && i.original.includes('\n')) return true;
  // BUG 3: "45 Oak Road." -> "45 Oak Road." (no-op fix for four-letter-or-shorter street words at a sentence end).
  if (i.ruleId === 'ap.addresses' && i.replacement === i.original) return true;
  // BUG 4: two ellipses in a row never settle ("a … … b" keeps a double space).
  if ((i.ruleId === 'ap.ellipsis' || i.ruleId === 'house.one-space') && kind === 'safe issue left after fixAll') return true;
  return false;
}
// Fourteen made-up B stories in correct AP + house style. Every name, team and event is fictional.
export const ARTICLES: Record<string, { kind: string; text: string }> = {
  board: { kind: 'news', text: `School board approves later start time for next fall
The San Mateo Union High School District board voted 4-1 on Thursday, Dec. 10, to push the first bell at Burlingame to 8:30 a.m. starting in August 2027.
The change follows a state law that requires high schools to start no earlier than 8:30 a.m. Burlingame now starts at 8 a.m., and zero period begins at 7 a.m.
Board president Lorena Whitfield said the district spent most of the fall surveying families and teachers before the vote.
“We heard from almost 3,000 people, and the message was clear,” Whitfield said. “Students want to sleep, and parents want a schedule that works.”
About 62% of the students who answered the survey said they get less than seven hours of sleep on a school night. Only 18% said they get eight hours or more.
Senior class president Dashiell Marrow spoke during public comment and asked the board to keep zero period for students who work after school.
“I have a job at a grocery store, and I need to be out by 2:30 p.m.,” Marrow said. “If zero period goes away, I lose that shift.”
The board agreed to keep zero period for one more year while the district studies bus routes. Trustee Imogen Castellanos cast the only vote against the plan.
“I support the idea, but the bus contract is not ready,” Castellanos said. “We are asking families to change their mornings before we know how kids will get here.”
Principal Renata Okafor said the school will release a draft bell schedule in February. Teachers will vote on the new schedule in the spring, and the final version will be posted on the school website.
Okafor said she expects the later start to change after-school sports as well. Games that now begin at 3:15 p.m. may move to 3:45 p.m., and some practices may run until 6:30 p.m.
Athletic director Bertrand Quayle said coaches have already started talking with other schools in the league about the change.
“Every school in the county has to do this, so we are all in the same boat,” Quayle said. “The hard part is the gym. We only have one, and five teams want it at the same time.”
The district will hold a town hall about the schedule at 7 p.m. Wednesday, Jan. 13, in the Burlingame library. Families can also send questions by email to the district office.` },
  soccer: { kind: 'sports', text: `Women’s soccer beats Aragon in overtime
The Blue Devils beat Aragon 2-1 in overtime on Friday, Dec. 4, after junior forward Tamsin Oduya scored from 20 yards out in the 87th minute.
The win moves Burlingame to 6-2 in league play, one game behind first-place Carlmont. The two teams meet again at 3:30 p.m. Tuesday, Dec. 15, at Carlmont.
Aragon scored first. A long throw-in bounced off a defender and into the net in the 12th minute, and the Blue Devils spent most of the first half chasing the ball.
“We were flat for 20 minutes,” head coach Marisol Vantongeren said. “I told them at halftime that we were playing not to lose, and that is no way to play.”
Burlingame tied the game in the 51st minute. Senior midfielder Greta Lindqvist sent a corner kick to the far post, where sophomore defender Noor Haddad headed it in.
Haddad, who moved up from the JV team this season, said it was her first varsity goal.
“I didn’t even see it go in,” Haddad said. “I just heard everyone screaming, and then I was on the ground under five people.”
Neither team scored for the rest of regulation. Aragon goalkeeper Pilar Estrada made eight saves, including a diving stop on a penalty kick in the 74th minute.
In the first overtime period, Oduya picked up a loose ball near midfield, dribbled past two defenders and shot from the top of the box. The ball curled over Estrada’s hands and dropped under the crossbar.
“I wasn’t going to pass it,” Oduya said. “I had been thinking about that shot all week.”
Oduya leads the team with 11 goals this season. Lindqvist has seven assists.
Vantongeren said the team will spend the week working on defending set pieces before the Carlmont game.
“They beat us on a corner last time,” Vantongeren said. “We are not going to let that happen twice.”
The game will be streamed on the Burlingame athletics YouTube channel.` },
  custodian: { kind: 'feature', text: `Custodian turns hallway into a gallery
When the last bell rings, most people head for the parking lot. Custodian Efraín Bustamante heads for the paint closet.
For the past three years, Bustamante has spent his breaks painting murals on the walls of the C building. His latest, a 40-foot ocean scene outside the science rooms, took him most of the summer.
“I used to paint houses in Guadalajara before I came here,” Bustamante said. “When I saw these walls, I thought they looked sad. So I asked if I could fix them.”
Bustamante first asked Principal Renata Okafor for permission in 2023. She said yes on one condition: the art department had to help.
Art teacher Philippa Strand said her students now help plan every mural. They sketch ideas in class, vote on the best ones, and help Bustamante mix colors.
“He treats my students like real artists,” Strand said. “He asks what they think, and he actually listens.”
Junior Hollis Abernathy, who painted the jellyfish in the ocean mural, said working with Bustamante changed how she thinks about art.
“In class you have a week, and then you turn it in,” Abernathy said. “He spent two days on one wave. He kept saying it wasn’t right yet.”
The murals have become a stop on campus tours for new families. Bustamante said he likes to stand nearby and listen to what people say.
“Little kids always want to touch the octopus,” he said. “That is the best review.”
Bustamante paints with donated house paint from a hardware store in San Mateo. The Parent Teacher Association pays for brushes, tape, and sealant, which cost about $400 a year.
His next project is the stairwell in the A building. He wants to paint the Bay Area at night, with the lights of the bridges and the hills of San Bruno Mountain.
Bustamante said he has no plans to stop.
“My wife says I paint more here than I do at home,” he said. “She is right. But at home nobody walks by and smiles.”` },
  phones: { kind: 'opinion', text: `Opinion: The new phone policy treats students like suspects
Starting in January, every student will have to lock their phone in a pouch at the start of the school day. The pouches will open only at the front gate after the last bell.
The goal is a good one. Phones are distracting, and nobody learns much while scrolling through videos under the desk. But the pouch plan solves the wrong problem, and it creates new ones.
First, it punishes everyone for what some students do. Most of us already put our phones away when a teacher asks. The current rule, which lets each teacher decide, works in most classrooms. Where it doesn’t work, the answer is better enforcement, not a lock.
Second, the pouches cost money the school does not have. The district plans to spend about $38,000 on pouches and unlocking stations this year. That money could pay for a part-time counselor, new lab equipment, or a few hundred library books.
Third, phones are how many students reach their families. Students with younger siblings, part-time jobs, or health conditions often need to answer a call or a text during lunch. A locked pouch makes that impossible without a trip to the office.
Supporters of the plan point to schools where test scores rose after phones were banned. That research is worth taking seriously. But those schools also changed their schedules, hired staff, and added tutoring at the same time. It is hard to know how much the pouches alone did.
There is a better way. The school could ban phones during class while letting students use them at brunch and lunch. Teachers could keep a basket at the front of each room. Students who break the rule could lose phone privileges for a week.
That plan would cost almost nothing. It would also treat students as people who can learn to manage a tool they will use for the rest of their lives.
High school is supposed to prepare us for college and work. Nobody will lock our phones in a pouch when we get there. We should practice using them responsibly now, while the stakes are low and the adults around us can help.
The school board will discuss the plan at its meeting Thursday, Jan. 7. Students who want to speak can sign up on the district website. We hope many of them do.` },
  crucible: { kind: 'arts', text: `Review: ‘The Crucible’ fills the theater with dread
The Burlingame drama department opened its fall play, Arthur Miller’s “The Crucible,” on Friday, Nov. 13, and the result is the most gripping student production in years.
Director Anneliese Kowalczyk set the play in a bare black box, with only a few wooden chairs and a single hanging lamp. The lighting does most of the work. When the girls of Salem begin to accuse their neighbors, the lamp swings slowly over the stage, and the shadows seem to move on their own.
Senior Caspian Okonkwo plays John Proctor, the farmer who refuses to lie to save himself. Okonkwo is quiet in the first act, almost shy, which makes his explosion in the courtroom scene even more shocking. On opening night, the audience was so silent during his final speech that you could hear the lamp creak.
Junior Wren Halvorsen is chilling as Abigail Williams. She never raises her voice. Instead, she smiles, and the smile is worse than any scream.
“Abigail thinks she is the hero of the story,” Halvorsen said after the show. “I had to believe that too, or it wouldn’t work.”
The supporting cast is strong. Sophomore Theo Brannigan brings a nervous energy to Reverend Hale, and freshman Ottilie Marchetti, in her first high school play, steals several scenes as the frightened servant Mary Warren.
Not everything works. The second act drags, and a few of the costumes look like they came from a different century. Some actors rush their lines in the big crowd scenes, and the words get lost.
But those are small complaints. Kowalczyk said she chose the play because she wanted students to think about how fear spreads through a community.
“It was written in the 1950s, but it could have been written last week,” Kowalczyk said. “Everyone in this cast has seen a rumor take over a school.”
The production runs about two hours and 40 minutes, with one intermission. The remaining shows are at 7 p.m. Friday, Nov. 20, and Saturday, Nov. 21, with a 2 p.m. matinee on Sunday, Nov. 22. Tickets cost $10 for students and $15 for adults and are sold at the door.
Go see it. Bring a sweater, and maybe a friend to hold onto.` },
  asbBudget: { kind: 'news', text: `ASB plans to spend more on clubs next year
The Associated Student Body (ASB) will give clubs about $12,500 next year, nearly double this year’s amount, under a budget the student council approved Monday, Nov. 30.
ASB treasurer Lucinda Faraday said the increase comes from a jump in sales of student body cards. About 1,400 students bought a card this year, up from about 1,100 last year.
“We finally have money to give back,” Faraday said. “Clubs have been asking for help for years, and now we can actually say yes.”
Under the new budget, each registered club can apply for up to $500. Clubs must explain how they will spend the money and present a short report at the end of the year.
The budget also sets aside $3,000 for the winter formal, $2,200 for spirit week, and $1,800 for new sound equipment in the quad.
Junior Ezekiel Pomeroy, president of the Robotics Club, said the extra money could pay for a trip to a competition in Sacramento in March.
“Right now, our members pay for gas and hotel rooms themselves,” Pomeroy said. “A lot of people just can’t go.”
Not everyone on the council supported the plan. Sophomore representative Beatrix Underhill voted against it, saying the council should save more money for emergencies.
“We had a good year, but we might not have another one,” Underhill said. “I want us to keep a cushion.”
ASB adviser Gideon Achterberg said the council will keep about $6,000 in reserve, which he called a safe amount.
Clubs can apply for money starting in January. Applications are due Friday, Feb. 12, and ASB will announce the awards in early March.
Faraday said the council plans to post the full budget online so students can see where their money goes.
“It is their money,” Faraday said. “They should know what we are doing with it.”` },
  crossCountry: { kind: 'sports', text: `Cross country runners head to state meet
For the first time since 2014, the Burlingame cross country team will send runners to the state championship meet in Fresno.
Senior Maribel Ostrowski and junior Kenji Valdivieso both qualified at the Central Coast Section finals on Saturday, Nov. 21, at Crystal Springs. Ostrowski finished the 5K course in 18 minutes, 12 seconds, the fastest time by a Burlingame girl in 10 years.
“I looked at the clock at the end, and I thought it was broken,” Ostrowski said. “I had never run under 18:40 before.”
Valdivieso placed ninth in the boys race with a time of 16:03. He had missed most of last season with a stress fracture in his foot.
“There were days I didn’t know if I would race again,” Valdivieso said. “So this one means a lot.”
Head coach Abelard Thistlewood said both runners have improved because they trained through the summer. The team met at 6:30 a.m. three times a week in July and August to run the trails above Burlingame.
“They did the work when nobody was watching,” Thistlewood said. “That is why they are going to Fresno.”
The state meet will be held Saturday, Nov. 28, at Woodward Park. Ostrowski said her goal is to finish in the top 50.
The rest of the team finished 11th in the section, a big jump from 19th last year. Thistlewood said the team has 14 freshmen this season, the most he has ever coached.
“The future is bright,” Thistlewood said. “These kids show up, and they push each other.”
Valdivieso said he plans to enjoy the trip no matter what happens.
“I want to run fast, but I also want to have fun,” he said. “We worked really hard to get here.”
The team will hold a car wash at the school parking lot from 10 a.m. to 2 p.m. Sunday, Nov. 22, to help pay for the trip.` },
  bakery: { kind: 'feature', text: `Every morning, the bakery club opens before dawn
It is 6:45 a.m., and the kitchen in the F building already smells like cinnamon.
Senior Rosalind Achebe stands at the counter, rolling out dough for the day’s batch of morning buns. Around her, a dozen students in flour-covered aprons crack eggs, measure sugar, and argue about music.
This is the Bakery Club, and every Wednesday it sells about 150 pastries before first period. The money goes to a different charity each month.
“People think we are crazy for being here this early,” Achebe says. “But it is the best part of my week. Nobody is tired once the oven is on.”
Achebe started the club as a sophomore with three friends and a borrowed mixer. Now it has 31 members and a waiting list.
Culinary teacher Florentino Ybarra lets the club use his kitchen and checks on the students as they work. He says he rarely has to step in.
“They run it like a real business,” Ybarra says. “They track costs, they plan the menu, and they clean up better than my classes do.”
Each week, members vote on what to bake. Morning buns are always on the list. This month, the club is also trying cardamom knots, a recipe that junior Thaddeus Mirabelli found while visiting his grandmother in Sweden.
Mirabelli says the first batch came out flat.
“We made them four times before they looked right,” Mirabelli says. “Now people ask for them by name.”
At 7:50 a.m., the doors open, and a line stretches down the hallway. Pastries cost $2 each, and most are gone within 15 minutes.
This month’s money goes to a food bank in San Mateo. Last year, the club raised about $4,000.
Achebe graduates in June, and she wants the club to keep going without her. She is training two juniors to take over.
“I want to come back in 10 years and still smell cinnamon in this hallway,” she says.` },
  pool: { kind: 'news', text: `Pool construction delayed until summer
Construction on Burlingame’s new aquatic center will not finish until July 2027, about six months later than planned, district officials said Tuesday, Dec. 1.
The delay means the swim and water polo teams will practice at the Burlingame Aquatic Center on the other side of town for the rest of the school year.
District facilities director Horatio Vasquez-Lin said heavy rain in November flooded the site and damaged part of the foundation. Crews also found an old water line that was not on any of the district’s maps.
“Every project has surprises,” Vasquez-Lin said. “This one had two big ones at the same time.”
The new pool will be 50 meters long and will include a separate diving well. The project is expected to cost about $14.5 million, paid for by a bond measure voters approved in 2022.
Water polo head coach Cordelia Fairweather said the delay has made scheduling hard. Her teams share the city pool with a youth club and a masters program, so practices often start at 5:30 a.m. or run past 8 p.m.
“The kids have been amazing about it,” Fairweather said. “But it is hard to ask a 14-year-old to be in the water before sunrise and then sit through a full day of classes.”
The district will pay for a bus to take athletes between the school and the city pool. Vasquez-Lin said the bus will leave the front of the school at 3:20 p.m. every weekday.
Senior swimmer Anouk Delacroix said she is disappointed she will never race in the new pool.
“I have been hearing about this pool since I was a freshman,” Delacroix said. “I am happy for the people who get to use it, but I wish it were me.”
Vasquez-Lin said the district will hold a ribbon-cutting ceremony when the pool opens and plans to invite former swimmers.
Families can track the project on the district website, which posts photos of the site every Friday.
The old pool, built in 1964, was torn down in the spring of 2025. Vasquez-Lin said parts of its tile wall were saved and will be set into the entrance of the new building.
“A lot of people learned to swim in that pool,” Vasquez-Lin said. “We wanted to keep a piece of it.”` },
  jazz: { kind: 'arts', text: `Jazz band brings home top prize from Reno
The Burlingame jazz band won first place in its division at the Reno Jazz Festival in Reno, Nevada, on Saturday, April 18.
The band, directed by music teacher Cornelius Abernethy-Price, played three pieces in front of a panel of judges and about 400 people at the University of Nevada, Reno.
“Our rhythm section was locked in from the first note,” Abernethy-Price said. “When that happens, everything else gets easy.”
The band’s set included a Duke Ellington standard, a Latin piece and an original song written by senior pianist Seraphina Mbeki.
Mbeki said she wrote the song over winter break after listening to old recordings her grandfather left her.
“He used to play these records every Sunday,” Mbeki said. “I wanted to write something he would have danced to.”
Judges gave special awards to two Burlingame students. Junior trumpet player Lysander Quintero won an outstanding soloist award, and Mbeki won the award for best original composition.
Quintero said he was surprised when they called his name.
“I cracked a note in the middle of my solo,” Quintero said. “I thought that was the end of it.”
The trip cost about $18,000, which the band raised through concerts, a car wash, and a dinner at a restaurant in Millbrae. Students rode a charter bus to Reno on Thursday, April 16, and returned Sunday, April 19.
It was the band’s first trip to the festival since 2019. Abernethy-Price said he hopes to make the trip every year.
“These kids heard bands from all over the West,” he said. “They came home wanting to practice more. You can’t buy that.”
The band will play its spring concert at 7 p.m. Thursday, May 14, in the Burlingame theater. Admission is free.
Mbeki will study music at a college in Boston next fall. She said she plans to keep writing songs for the band and mail them back to Burlingame.
“I want to hear them play my music after I’m gone,” Mbeki said. “That would be the best gift.”` },
  apClasses: { kind: 'opinion', text: `Opinion: Take the AP class, but take care of yourself
Every spring, students line up outside the counseling office with the same question: How many Advanced Placement classes should I take?
The honest answer is fewer than you think.
AP classes can be great. They challenge students, they can earn college credit, and they look good on applications. But at Burlingame, the pressure to stack them has gone too far. Some juniors now take five or six at once, along with sports, jobs, and clubs.
That pace is not healthy. In a survey by the student wellness committee this fall, 71% of juniors said they feel stressed most days, and 44% said they sleep less than six hours a night.
Colleges say they want to see students take the hardest classes available. But they also say they look at the whole student. A junior with three AP classes and a passion for something outside school is not at a disadvantage against one with six AP classes and no free time.
Teachers notice the cost too. Several told the editorial board that students in heavy schedules often fall behind by October and spend the rest of the year catching up.
The school can help. Counselors should be honest with families about what colleges actually expect, and the school should cap the number of AP classes a student can take in one year without a meeting.
Students can help themselves too. Choose AP classes in subjects you love, not the ones you think will impress someone. Leave room in your schedule to sleep, eat dinner with your family, and do something just for fun.
High school is four years long. It is not a race to collect as many scores as possible before graduation. Take the class, if you want it. Then go home and get some rest.
Parents can help as well. Ask your kids how they are sleeping, not just what grades they are getting. Ask what they do for fun, and listen to the answer.
The best schedule is not the one with the most AP classes. It is the one a student can finish in June still curious, still healthy, and still glad to be in school.` },
  basketball: { kind: 'sports', text: `Varsity basketball looks to defend league title
The Burlingame men’s basketball team opens its season Tuesday, Dec. 1, against Mills, looking to repeat as league champions after a 22-6 season.
The Blue Devils lost four starters to graduation, but head coach Desmond Achterhof said he is not worried.
“We have guys who waited their turn,” Achterhof said. “They know the system, and they are hungry.”
The team will lean on senior guard Isaiah Brightwater, the only returning starter. Brightwater averaged 14 points a game last season and was named to the all-league second team.
“Last year I could hide behind the seniors,” Brightwater said. “This year I have to talk more and lead more. That is the hard part.”
Junior center Oskar Lindgren, who is 6 feet 7 inches tall, moves up from the JV team. Achterhof said Lindgren has grown about 3 inches since last season.
“He is still learning how to use his size,” Achterhof said. “But nobody works harder in practice.”
The varsity team will play 10 nonleague games before league play starts in January. The biggest test comes Dec. 18, when the Blue Devils host Serra, which reached the state semifinals last year.
The JV team, coached by Wendell Marchbanks, has 14 players, including six freshmen.
Home games start at 7 p.m. in the main gym. Student tickets cost $5, or free with a student body card.
Brightwater said he hopes students fill the stands.
“When the gym is loud, we play better,” he said. “Come out and see us.”
The team will also play in the Peninsula Holiday Classic, a four-day tournament at Menlo-Atherton that starts Dec. 26. Achterhof said the tournament gives younger players a chance to see real minutes against good teams.
“You learn more in one close game in December than in a month of practice,” Achterhof said.` },
  library: { kind: 'news', text: `Library reopens after summer renovation
The Burlingame library reopened Monday, Aug. 17, after a $2.3 million renovation that added study rooms, a recording studio, and about 2,000 new books.
Librarian Marguerite Okonjo said the old library felt like a storage room. The new one has big windows, standing desks, and quiet rooms that students can reserve online.
“I wanted a place where students actually want to be,” Okonjo said. “On the first day, we had a line at the door at 7:15 a.m.”
The recording studio, in C104, has two microphones, a mixing board, and soundproof walls. Students can book it for 45 minutes at a time for podcasts, music, or class projects.
Junior Leopold Varga, who hosts a podcast about local history, was one of the first to use it.
“Before this, I recorded in my closet,” Varga said. “Now it actually sounds like a real show.”
The project was paid for by a bond measure that voters approved in November 2020. Construction began in June and finished two weeks early, according to the district.
The library also has a new name for its reading room. It is now called the Harriet Calloway Reading Room, after a Burlingame teacher who taught English for 34 years and died in 2023.
Calloway’s daughter, Josephine Calloway-Reyes, spoke at the reopening ceremony. She said her mother would have loved the windows.
“She always said a library should be the brightest room in the school,” Calloway-Reyes said. “Now it is.”
The library is open from 7:15 a.m. to 5 p.m. Monday through Thursday and until 4 p.m. on Friday. Students need a school ID to check out books or reserve a room.
Okonjo said she plans to host author visits, poetry nights, and a monthly book club for students and teachers this year.
“The building is done, but the work is just starting,” she said.
The district also plans to renovate the library at Mills next summer. Okonjo said librarians from several schools have already visited to see what worked.` },
  exchange: { kind: 'feature', text: `Exchange student finds a second home on the Peninsula
When Haruki Tanabe stepped off the plane at San Francisco International Airport in August, he had never seen a school bus, eaten a burrito, or heard of the Blue Devils.
Four months later, he plays on the tennis team, eats burritos at least twice a week, and has a seat in the student section at every home football game.
"Everything is bigger here," Tanabe said. "The cars, the food, the school. On my first day, I got lost three times."
Tanabe, 16, is spending the year at Burlingame through an exchange program. He lives with the family of junior Clementine Ashworth in a house near Washington Park.
Ashworth said her family signed up to host after her older brother spent a year in Germany.
"We wanted to give someone the same chance he had," Ashworth said. "Now I have a brother who beats me at every video game."
At home in Sendai, Japan, Tanabe goes to a school where students clean their own classrooms and stay with the same group of classmates all day. At Burlingame, he moves between rooms and picks his own classes.
"I like choosing," he said. "But I miss eating lunch with my class. Here, everyone goes in different directions."
Tanabe said his favorite class is U.S. history, taught by Augustin Delacroix-Moore. He had studied American history in Japan, but only from a textbook.
Delacroix-Moore said Tanabe asks some of the best questions in the class.
"He sees things the rest of us take for granted," Delacroix-Moore said. "When we talked about the Constitution, he asked why it is so hard to change. Nobody else had thought about that."
Tanabe will return to Japan in June. He said he plans to visit Burlingame again after he finishes high school.
"I have two families now," he said. "I don't want to lose either one."` },
};

// ---------------------------------------------------------------- 1. correct stories

const ALL_ARTICLES = Object.entries(ARTICLES);

describe('correct full-length B stories', () => {
  it('has at least 12 stories across news, sports, features, opinion and arts, 300-800 words each', () => {
    expect(ALL_ARTICLES.length).toBeGreaterThanOrEqual(12);
    expect(new Set(ALL_ARTICLES.map(([, a]) => a.kind))).toEqual(new Set(['news', 'sports', 'feature', 'opinion', 'arts']));
    for (const [name, { text }] of ALL_ARTICLES) {
      const words = text.split(/\s+/).filter(Boolean).length;
      expect(words, name).toBeGreaterThanOrEqual(300);
      expect(words, name).toBeLessThanOrEqual(800);
    }
  });

  describe.each(ALL_ARTICLES)('%s', (_name, { text }) => {
    it('gives no safe issues and fixAll returns it unchanged', () => {
      expect(safeOf(text).map((i) => `${i.ruleId} | ${i.original}`)).toEqual([]);
      expect(fixAll(text)).toBe(text);
    });
    it('gives no cards either (no false alarms)', () => {
      expect(show(text)).toEqual([]);
    });
    it('keeps every promise', () => {
      for (const s of SETTINGS) expect(brokenPromises(text, s)).toEqual([]);
    });
    it('stays unchanged under every settings combination, except % becoming "percent" in word mode', () => {
      for (const s of SETTINGS) {
        const want = s.percentStyle === 'word' ? text.replace(/(\d)%/g, '$1 percent') : text;
        expect(fixAll(text, { settings: s })).toBe(want);
      }
    });
    it('gives no safe issues for any paragraph or sentence read alone', () => {
      for (const piece of [...paragraphs(text), ...sentences(text)]) {
        expect(safeOf(piece).map((i) => `${i.ruleId} | ${i.original} | ${piece}`)).toEqual([]);
      }
    });
    it('is unchanged with \\r\\n line ends, blank lines between paragraphs, or nonbreaking spaces after periods', () => {
      expect(fixAll(text.replace(/\n/g, '\r\n'))).toBe(text.replace(/\n/g, '\r\n'));
      expect(fixAll(text.replace(/\n/g, '\n\n'))).toBe(text.replace(/\n/g, '\n\n'));
      expect(safeOf(text.replace(/\n/g, '\n\n')).length).toBe(0);
    });
  });

  it('stays clean when every story is pasted into one long document', () => {
    const all = ALL_ARTICLES.map(([, a]) => a.text).join('\n');
    expect(safeOf(all).map((i) => `${i.ruleId} | ${i.original}`)).toEqual([]);
    expect(fixAll(all)).toBe(all);
  });
});

// ---------------------------------------------------------------- 2. dirty copies

/** Apply [clean, dirty] swaps to a clean story; each clean phrase must exist exactly once. */
function dirty(text: string, swaps: Array<[string, string]>): string {
  let out = text;
  for (const [from, to] of swaps) {
    expect(out.split(from).length - 1, `"${from}" should appear once`).toBe(1);
    out = out.replace(from, to);
  }
  return out;
}

describe('dirty copies of correct stories', () => {
  it('sports: every safe mistake is fixed and the story comes back exactly clean', () => {
    const clean = ARTICLES.soccer.text;
    const draft = dirty(clean, [
      ['on Friday, Dec. 4, after', 'on Friday, December 4th, after'],
      ['at 3:30 p.m. Tuesday, Dec. 15, at Carlmont', 'at 3:30 PM Tuesday, December 15, at Carlmont'],
      ['head coach Marisol Vantongeren said', 'Head Coach Marisol Vantongeren said'],
      ['from the JV team', 'from the junior varsity team'],
      ['and the Blue Devils spent', 'and the Blue devils spent'],
      ['“I wasn’t going to pass it,” Oduya said.', '“I wasn’t going to pass it”, Oduya explained.'],
      ['“I didn’t even see it go in,”', '“I, um, didn’t even see it go in,”'],
      ['Lindqvist has seven assists.', 'Lindqvist  has seven assists.'],
    ]);
    expect(safeOf(draft).length).toBe(9); // "explained" is fixed on the second pass, after the comma moves inside
    expect(fixAll(draft)).toBe(clean);
    expect(brokenPromises(draft, {})).toEqual([]);
  });

  it('sports: all-lowercase "blue devils" and a capitalized "Varsity" mid-sentence stay cards (could be a painting or Varsity Tutors)', () => {
    const clean = ARTICLES.soccer.text;
    const draft = dirty(clean, [
      ['her first varsity goal', 'her first Varsity goal'],
      ['and the Blue Devils spent', 'and the blue devils spent'],
    ]);
    expect(fixAll(draft)).toBe(draft);
    expect(check(draft).map((i) => [i.ruleId, i.original, i.safe])).toEqual([
      ['house.blue-devils', 'blue devils', false],
      ['house.jv', 'Varsity', false],
    ]);
  });

  it('news: times, months, percent, email, website and said-order all fixed', () => {
    const clean = ARTICLES.board.text;
    const draft = dirty(clean, [
      ['to 8:30 a.m. starting in August 2027', 'to 8:30am starting in Aug. 2027'],
      ['About 62% of the students', 'About 62 percent of the students'],
      ['at 7 p.m. Wednesday, Jan. 13, in', 'at 7:00 PM Wednesday, January 13th, in'],
      ['by email to', 'by e-mail to'],
      ['the school website', 'the school web site'],
      ['clear,” Whitfield said. “Students', 'clear,” said Whitfield. “Students'],
      ['out by 2:30 p.m.,”', 'out by 2:30pm,”'],
      ['begin at 3:15 p.m. may move to 3:45 p.m.', 'begin at 3:15 pm may move to 3:45 P.M.'],
    ]);
    expect(fixAll(draft)).toBe(clean);
    expect(fixAll(draft, { settings: { percentStyle: 'word' } })).toBe(clean.replace('62%', '62 percent').replace('18%', '18 percent'));
    expect(brokenPromises(draft, {})).toEqual([]);
  });

  it('arts: addresses-free review with fillers and ordinals, under both filler settings', () => {
    const clean = ARTICLES.crucible.text;
    const draft = dirty(clean, [
      ['on Friday, Nov. 13, and', 'on Friday, Nov. 13th, and'],
      ['“Abigail thinks she is the hero', '“Abigail, um, thinks she is the hero'],
      ['the 1950s, but', 'the 1950’s, but'],
      ['at 7 p.m. Friday, Nov. 20,', 'at 7pm Friday, November 20,'],
    ]);
    expect(fixAll(draft)).toBe(clean);
    expect(fixAll(draft, { settings: { fillerStyle: 'ellipsis' } })).toBe(clean.replace('“Abigail thinks', '“Abigail ... thinks'));
  });

  it('opinion: alert-only mistakes stay in the text as cards, and nothing is changed', () => {
    const clean = ARTICLES.phones.text;
    const draft = dirty(clean, [
      ['about $38,000 on pouches', 'over $38,000 on pouches'],
      ['Phones are distracting, and', 'Phones are distracting! And'],
      ['Students who want to speak', 'Students that want to speak'],
    ]);
    expect(fixAll(draft)).toBe(draft);
    expect(idsOf(draft).sort()).toEqual(['house.exclamation', 'house.more-than', 'house.who-that']);
  });

  it('feature: cards for honorifics, Dr. and the school name, still no safe changes', () => {
    const clean = ARTICLES.custodian.text;
    const draft = dirty(clean, [
      ['Bustamante first asked Principal Renata Okafor', 'Mr. Bustamante first asked Principal Renata Okafor'],
      ['Art teacher Philippa Strand said', 'Art teacher Dr. Philippa Strand said'],
      ['the walls of the C building', 'the walls of Burlingame High School'],
    ]);
    expect(fixAll(draft)).toBe(draft);
    expect(idsOf(draft)).toEqual(expect.arrayContaining(['house.honorifics', 'house.doctor', 'house.school-name']));
    expect(safeOf(draft)).toEqual([]);
  });

  it('news: name rules alert on a repeated full name and an unexplained ASB, without editing', () => {
    const clean = ARTICLES.asbBudget.text;
    const draft = dirty(clean, [
      ['The Associated Student Body (ASB) will give', 'ASB will give'],
      ['Faraday said the council plans', 'Lucinda Faraday said the council plans'],
    ]);
    expect(fixAll(draft)).toBe(draft);
    const cards = check(draft).map((i) => [i.ruleId, i.original, i.safe]);
    expect(cards).toEqual([
      ['house.asb-first', 'ASB', false],
      ['house.last-name-after', 'Lucinda Faraday', false],
    ]);
  });

  it('feature: one stray “said” in a present-tense story turns every “says” into a question card', () => {
    const clean = ARTICLES.bakery.text;
    expect(idsOf(clean)).not.toContain('house.says');
    const draft = dirty(clean, [['Mirabelli says the first batch', 'Mirabelli said the first batch']]);
    const says = check(draft).filter((i) => i.ruleId === 'house.says');
    // Only "says" right after a closing quote is checked: Achebe, Ybarra, Mirabelli and the last quote.
    expect(says.length).toBe(4);
    expect(says.every((i) => !i.safe && i.original === 'says')).toBe(true);
    expect(fixAll(draft)).toBe(draft);
  });

  it('a repeated full name in a later paragraph is an alert, never a fix', () => {
    const text = 'Senior Ana Ruiz led the team. “We worked hard,” Ruiz said.\nAna Ruiz scored twice. “It felt good,” Ruiz said.';
    const issues = check(text);
    expect(issues.map((i) => i.ruleId)).toEqual(['house.last-name-after']);
    expect(issues[0].safe).toBe(false);
    expect(fixAll(text)).toBe(text);
  });
});

// ---------------------------------------------------------------- 3. property / fuzz

const STORY_TEXTS = [...STORIES, ...HELD_STORIES].map((s) => s.text);
const ARTICLE_SENTENCES = ALL_ARTICLES.flatMap(([, a]) => sentences(a.text));
const POOL = [
  ...CORRECT_SENTENCES,
  ...STORY_TEXTS.flatMap(sentences),
  ...sentences(JAZZ_DRAFT),
  ...sentences(SAMPLE_DRAFT),
  ...ARTICLE_SENTENCES,
];
/** Known-correct sentences: suggestions on these would be wrong. */
const CORRECT_POOL = [...CORRECT_SENTENCES, ...ARTICLE_SENTENCES];

/** Typical draft mistakes, odd characters, and things that look like mistakes but aren't. */
const SNIPPETS = [
  'Oct. 5th', 'October 5', 'Sep. 12', 'Jan. 2027', 'March, 2026', 'May 3rd', '6pm', '6 PM', '12 p.m.', '12am', '3:00 PM', '8:30',
  '10 a.m. this morning', '12 noon', '45 percent', '.6%', '3.5 %', '10 per cent', '5 dollars', '$0.50', '$4,000,000', '2,500,000',
  'towards', 'okay', 'Okay', 'e-mail', 'health care', 'asylum-seeker', 'child care', 'alright', 'web site', 'cell phone', 'UCSC',
  'Fresno, Calif.', 'Reno, NV', 'Reno, Nev.', 'Chicago, Illinois', 'St. Louis, Mo.', 'Washington, D.C.', '123 Main Street', '45 Oak Rd.',
  '7 Fifth Avenue', 'Howard Ave.', 'Room 112', 'room A-112', 'junior varsity', 'J.V.', 'Varsity', 'Head Coach Dana Lee', 'Coach Lee',
  'blue devils', 'Blue Devil’s', 'girls soccer', 'boys’ basketball', 'PR', 'SBs', 'um,', ', uh,', 'Um, ', 'hmm', 'I-I', 'the the the',
  'gonna', 'over 30', 'Over $1,200', '1960’s', "'90's", 'ASB’s', 'ASB', 'Associated Student Body (ASB)', '10th grader', 'Sophomore',
  'Mr. Lee', 'Dr. Ortega', 'said Lee', 'explained', 'says', '5 students', 'in the Fall', '3rd-grader', 'assistant principal',
  'Vice-Principal', 'advisor', 'nine-year-old', 'number one team', 'won 28 to 14', 'Pre-season', 'newly-built', 'comprised of',
  'Burlingame High School', 'BHS', 'Maya Brooks', 'Brooks', 'red, white and blue', 'last Tuesday', 'Tuesday, Dec. 8',
  '  ', '!', '!!', '...', '…', '“', '”', '"', "'", '‘', '’', '—', '--', ' – ', '(', ')', ',', ';', ':',
  ' ', '​', '﻿', '\t', '\r\n', '\n', '\n\n', '🏀', '👍🏽', '東京', 'Ñúñez', 'مرحبا', '￼',
  'https://example.com/towards/okay?date=Oct-5th', 'lee@school.org', 'www.TheBurlingameB.org', '@youtube', '#wifi',
];

function generator(seed: number) {
  const r = rng(seed);
  const pick = <T,>(a: readonly T[]): T => a[Math.floor(r() * a.length)];
  return {
    pick,
    r,
    /** 1-4 pool sentences joined by spaces or breaks, then 0-4 random mutations. */
    input(): string {
      const n = 1 + Math.floor(r() * 4);
      let t = '';
      for (let i = 0; i < n; i++) t += (i ? pick([' ', ' ', ' ', '\n', '\n\n', '\r\n']) : '') + pick(POOL);
      const muts = Math.floor(r() * 5);
      for (let k = 0; k < muts; k++) {
        const spaces = [...t.matchAll(/ /g)].map((m) => m.index!);
        const at = spaces.length ? pick(spaces) : t.length;
        const op = r();
        if (op < 0.45) t = `${t.slice(0, at)} ${pick(SNIPPETS)}${t.slice(at)}`;
        else if (op < 0.6) t = t.slice(0, at) + pick(SNIPPETS) + t.slice(at);
        else if (op < 0.7) t = t.slice(0, at) + pick(['  ', ' ', '\t', '​ ', ' \n', '']) + t.slice(at + 1);
        else if (op < 0.78) t = `“${t}${pick([',” Lee said.', '”', '', '," Lee said.', '” said Lee.'])}`;
        else if (op < 0.82) t = t.toUpperCase();
        else if (op < 0.9) t = t.replace(/[“”]/g, '"').replace(/’/g, "'");
        else if (op < 0.95) t = t.slice(0, Math.floor(r() * t.length)); // cut anywhere, even mid-quote
        else t = t.replace(/\n/g, '\r\n');
      }
      return t;
    },
  };
}

describe('fuzz: engine promises hold on generated input', () => {
  const BATCHES = 8;
  const PER_BATCH = 250;
  it.each(Array.from({ length: BATCHES }, (_, b) => b + 1))('batch %i (250 inputs, default + one random settings combo)', (seed) => {
    const g = generator(seed * 7919);
    const broken: string[] = [];
    for (let n = 0; n < PER_BATCH; n++) {
      const text = g.input();
      broken.push(...brokenPromises(text, {}));
      broken.push(...brokenPromises(text, g.pick(SETTINGS)));
    }
    expect([...new Set(broken)].slice(0, 10)).toEqual([]);
  });

  it('combinations of known-correct sentences come back unchanged (1,500 inputs)', () => {
    const g = generator(424242);
    const changed: string[] = [];
    for (let n = 0; n < 1500; n++) {
      const k = 1 + Math.floor(g.r() * 3);
      let t = '';
      for (let i = 0; i < k; i++) t += (i ? g.pick([' ', '\n', '\n\n']) : '') + g.pick(CORRECT_POOL);
      const f = fixAll(t);
      // Joining "in June." and "22." trips BUG 1/2 (see KNOWN BUGS); anything else is new.
      if (f !== t && !check(t).every((i) => !i.safe || knownBug('', i))) changed.push(`${JSON.stringify(t)} -> ${JSON.stringify(f)}`);
    }
    expect(changed.slice(0, 10)).toEqual([]);
  });

  it('every CORRECT_SENTENCE is unchanged under every settings combination, wrapped in a quote or not', () => {
    for (const s of CORRECT_SENTENCES) {
      for (const settings of SETTINGS) {
        if (settings.percentStyle === 'word' && /\d%/.test(s)) continue;
        expect(fixAll(s, { settings }), s).toBe(s);
        expect(brokenPromises(s, settings)).toEqual([]);
      }
    }
  });

  it('every pool sentence keeps every promise on its own (all fixtures and stories)', () => {
    const broken = POOL.flatMap((s) => brokenPromises(s, {}));
    expect(broken.slice(0, 10)).toEqual([]);
  });

  it('the fuzzer is deterministic', () => {
    const a = generator(99);
    const b = generator(99);
    for (let i = 0; i < 50; i++) expect(a.input()).toBe(b.input());
  });

  it('fixAll converges: no safe issue remains for every snippet alone and inside a sentence', () => {
    const broken: string[] = [];
    for (const s of SNIPPETS) {
      broken.push(...brokenPromises(s, {}));
      broken.push(...brokenPromises(`The club met ${s} after school.`, {}));
      broken.push(...brokenPromises(`“We met ${s} after school,” Lee said.`, {}));
      broken.push(...brokenPromises(`${s}`.toUpperCase(), {}));
    }
    expect(broken.slice(0, 10)).toEqual([]);
  });
});

// ---------------------------------------------------------------- 4. edge inputs

describe('edge inputs', () => {
  it.each([
    ['empty', ''],
    ['one space', ' '],
    ['spaces', '     '],
    ['tabs', '\t\t\t'],
    ['newlines', '\n\n\n'],
    ['\\r\\n only', '\r\n\r\n'],
    ['nonbreaking spaces', '  '],
    ['zero-width space', '​'],
    ['byte order mark', '﻿'],
    ['object replacement', '￼￼'],
    ['one curly open quote', '“'],
    ['one curly close quote', '”'],
    ['one straight quote', '"'],
    ['two straight quotes', '""'],
    ['empty curly quote', '“”'],
    ['nested quotes only', '“““”””'],
    ['single quotes only', "''‘’"],
    ['a period', '.'],
    ['three periods', '.....'],
    ['a dash', '—'],
    ['emoji only', '🏀🏈⚽️👍🏽'],
    ['non-Latin only', '東京の試合は月曜日です。'],
    ['Arabic', 'مرحبا بالعالم'],
    ['lone surrogate', '\ud83c'],
  ])('%s: no crash, no issues that break promises, nothing to fix', (_name, text) => {
    expect(() => check(text)).not.toThrow();
    for (const s of SETTINGS) expect(brokenPromises(text, s)).toEqual([]);
    expect(safeOf(text).filter((i) => i.ruleId !== 'ap.ellipsis')).toEqual([]);
  });

  it('a lone ellipsis is the only edge input that changes', () => {
    expect(fixAll('...')).toBe('... ');
    expect(fixAll('…')).toBe('... ');
  });

  describe('very long text', () => {
    const long = ALL_ARTICLES.map(([, a]) => a.text).join('\n').repeat(3).slice(0, 50_000);
    it('50,000 characters of real stories check in under 1 second', () => {
      expect(long.length).toBe(50_000);
      const t0 = performance.now();
      const issues = check(long);
      expect(performance.now() - t0).toBeLessThan(1000);
      expect(issues.filter((i) => i.safe)).toEqual([]);
    });
    it('50,000 characters of dirty draft text check and fix in under 2 seconds and keep every promise', () => {
      const dirtyLong = (SAMPLE_DRAFT + '\n' + JAZZ_DRAFT + '\n').repeat(30).slice(0, 50_000);
      const t0 = performance.now();
      const broken = brokenPromises(dirtyLong, {});
      expect(performance.now() - t0).toBeLessThan(2000);
      expect(broken).toEqual([]);
    });
    it('one 50,000-character word or one 50,000-character paragraph with no breaks', () => {
      const t0 = performance.now();
      expect(check('a'.repeat(50_000))).toEqual([]);
      expect(brokenPromises('The club met at 6pm. '.repeat(2400), {})).toEqual([]);
      expect(performance.now() - t0).toBeLessThan(1500);
    });
  });

  describe('quotes and apostrophes', () => {
    it('curly and straight quotes both protect word choice', () => {
      expect(fixAll('“We went towards the gym,” Lee said.')).toBe('“We went towards the gym,” Lee said.');
      expect(fixAll('"We went towards the gym," Lee said.')).toBe('"We went towards the gym," Lee said.');
      expect(fixAll('We went towards the gym.')).toBe('We went toward the gym.');
    });
    it('curly and straight quotes both get fillers removed', () => {
      expect(fixAll('“I think, um, we won,” Lee said.')).toBe('“I think we won,” Lee said.');
      expect(fixAll('"I think, um, we won," Lee said.')).toBe('"I think we won," Lee said.');
      expect(fixAll('“Um, so we won,” Lee said.')).toBe('“So we won,” Lee said.');
      expect(fixAll('"Uh, so we won," Lee said.')).toBe('"So we won," Lee said.');
    });
    it('fillers outside quotes are left alone', () => {
      expect(fixAll('I think, um, we won.')).toBe('I think, um, we won.');
    });
    it('straight and curly apostrophes in plurals of decades are both fixed', () => {
      expect(fixAll('It was the 1960’s, then.')).toBe('It was the 1960s, then.');
      expect(fixAll("It was the 1960's, then.")).toBe('It was the 1960s, then.');
    });
    it('an unclosed quote does not swallow the next paragraph', () => {
      const text = '“We left early, um, before the rain.\nWe went towards the gym.';
      expect(fixAll(text)).toBe('“We left early, um, before the rain.\nWe went toward the gym.');
    });
    it('punctuation goes inside both kinds of closing quotes', () => {
      expect(fixAll('She called it “great”, then left.')).toBe('She called it “great,” then left.');
      expect(fixAll('She called it "great", then left.')).toBe('She called it "great," then left.');
    });
    it('quote marks alone around a title do not turn on quote-only rules', () => {
      expect(fixAll('They sang “Um” at the show.')).toBe('They sang “Um” at the show.');
    });
  });

  describe('line breaks, tabs and odd spaces', () => {
    it('\\r\\n and \\n give the same issues at the same places', () => {
      const lf = 'The game is October 5.\nIt starts at 6pm.\nTickets cost 5 dollars.';
      const crlf = lf.replace(/\n/g, '\r\n');
      const shape = (t: string) => check(t).map((i) => [i.ruleId, i.original, i.replacement]);
      expect(shape(crlf)).toEqual(shape(lf));
      expect(fixAll(crlf)).toBe('The game is Oct. 5.\r\nIt starts at 6 p.m.\r\nTickets cost $5.');
    });
    it('blank lines between paragraphs are kept', () => {
      expect(fixAll('The game is October 5.\n\nIt starts at 6pm.')).toBe('The game is Oct. 5.\n\nIt starts at 6 p.m.');
    });
    it('tabs are not doubled spaces and are not removed', () => {
      expect(fixAll('Doors open\tat 6 p.m.')).toBe('Doors open\tat 6 p.m.');
      expect(fixAll('\tThe game is Oct. 5.')).toBe('\tThe game is Oct. 5.');
    });
    it('a nonbreaking space counts as a space', () => {
      expect(fixAll('It starts at 6 pm.')).toBe('It starts at 6 p.m.');
      expect(fixAll('Tickets cost 5 dollars.')).toBe('Tickets cost $5.');
      expect(fixAll('The club met.  Then it left.')).toBe('The club met. Then it left.');
    });
    it('zero-width characters never cause a wrong fix', () => {
      expect(fixAll('It starts at 6​pm.')).toBe('It starts at 6​pm.'); // a miss beats a guess
      expect(fixAll('​The game is at 6pm.')).toBe('​The game is at 6 p.m.');
      expect(fixAll('The​ game​ is​ Oct.​ 5.')).toBe('The​ game​ is​ Oct.​ 5.');
    });
    it('a lone \\r does not break anything', () => {
      expect(brokenPromises('The game is October 5.\rIt starts at 6pm.', {})).toEqual([]);
    });
  });

  describe('emoji and non-Latin text', () => {
    it('offsets stay right after surrogate pairs', () => {
      const text = '🏀🏈 The game is October 5 at 6pm. 👍🏽';
      for (const i of check(text)) expect(text.slice(i.start, i.end)).toBe(i.original);
      expect(fixAll(text)).toBe('🏀🏈 The game is Oct. 5 at 6 p.m. 👍🏽');
    });
    it('accented names are read as names', () => {
      expect(fixAll('José Núñez said the game is at 6pm.')).toBe('José Núñez said the game is at 6 p.m.');
    });
    it('non-Latin text around a fix is untouched', () => {
      expect(fixAll('東京の試合は October 5 です。')).toBe('東京の試合は Oct. 5 です。');
      expect(fixAll('Москва и Oct. 5th.')).toBe('Москва и Oct. 5.');
    });
  });

  describe('URLs and emails', () => {
    // Addresses that happen to look like style mistakes, where the engine already holds back.
    it.each([
      'Email jlee@burlingame.org or visit www.TheBurlingameB.org today.',
      'Email her at maya.brooks@gmail.com for details.',
      'Follow @youtube and #wifi on social media.',
      'Visit https://youtube.com/@BurlingameBlueDevils now.',
      'Read https://example.com/25-percent-of-students now.',
      'Read https://example.com/5-dollars now.',
      'Send it to lee@school.org. Then leave.',
    ])('%s is not changed', (text) => {
      expect(fixAll(text)).toBe(text);
    });
  });

  describe('all-caps headlines', () => {
    it.each([
      'BLUE DEVILS WIN LEAGUE TITLE',
      'ASSISTANT PRINCIPAL RETIRES AFTER 30 YEARS',
      'JUNIOR VARSITY TEAM GOES UNDEFEATED',
      'SENIORS PLAN PROM AT THE OKAY CAFE',
      'TEACHER EXPLAINED NEW RULES TOWARDS SAFETY',
      'OCTOBER 5TH GAME CANCELED',
    ])('%s gets no safe change', (text) => {
      expect(safeOf(text)).toEqual([]);
    });
  });
});

// ---------------------------------------------------------------- 5. settings combinations

describe('settings: every percentStyle x fillerStyle combination', () => {
  const INPUT = 'About 45 percent of students and 3.5 % of teachers voted. “I think, um, we won,” Lee said. “Uh, it was close,” Ortega said.';
  const expected: Record<string, string> = {
    'symbol/delete': 'About 45% of students and 3.5% of teachers voted. “I think we won,” Lee said. “It was close,” Ortega said.',
    'symbol/ellipsis': 'About 45% of students and 3.5% of teachers voted. “I think ... we won,” Lee said. “It was close,” Ortega said.',
    'word/delete': 'About 45 percent of students and 3.5 percent of teachers voted. “I think we won,” Lee said. “It was close,” Ortega said.',
    'word/ellipsis': 'About 45 percent of students and 3.5 percent of teachers voted. “I think ... we won,” Lee said. “It was close,” Ortega said.',
  };
  for (const percentStyle of ['symbol', 'word'] as const) {
    for (const fillerStyle of ['delete', 'ellipsis'] as const) {
      const key = `${percentStyle}/${fillerStyle}`;
      describe(key, () => {
        const settings = { percentStyle, fillerStyle };
        it('fixes percent and fillers the chosen way', () => {
          expect(fixAll(INPUT, { settings })).toBe(expected[key]);
        });
        it('keeps every promise on the mixed input and the fuzz pool sample', () => {
          expect(brokenPromises(INPUT, settings)).toEqual([]);
          const g = generator(percentStyle.length * 31 + fillerStyle.length);
          const broken: string[] = [];
          for (let i = 0; i < 150; i++) broken.push(...brokenPromises(g.input(), settings));
          expect(broken.slice(0, 5)).toEqual([]);
        });
        it('settings only change percent and filler rules', () => {
          const text = 'The game is October 5 at 6pm. Tickets cost 5 dollars. We went towards the gym.';
          expect(fixAll(text, { settings })).toBe('The game is Oct. 5 at 6 p.m. Tickets cost $5. We went toward the gym.');
        });
        it('the percent rule never fires at a sentence start, where the number is spelled out', () => {
          expect(fixAll('Forty-five percent voted.', { settings })).toBe('Forty-five percent voted.');
        });
        it('a hyphenated percent stays a card', () => {
          expect(fixAll('The 45%-owned firm closed.', { settings })).toBe('The 45%-owned firm closed.');
        });
      });
    }
  }
  it('the default is symbol + delete', () => {
    expect(fixAll(INPUT)).toBe(expected['symbol/delete']);
    expect(fixAll(INPUT, { settings: {} })).toBe(expected['symbol/delete']);
  });
  it('word mode leaves "percent" alone and symbol mode leaves "%" alone', () => {
    expect(fixAll('About 45 percent voted.', { settings: { percentStyle: 'word' } })).toBe('About 45 percent voted.');
    expect(fixAll('About 45% voted.', { settings: { percentStyle: 'symbol' } })).toBe('About 45% voted.');
  });
  it('fillers outside quotes are left alone in both filler modes', () => {
    for (const fillerStyle of ['delete', 'ellipsis'] as const) {
      expect(fixAll('I think, um, we won.', { settings: { fillerStyle } })).toBe('I think, um, we won.');
    }
  });
  it('disabled rules are skipped, including related ids', () => {
    expect(fixAll('The game is October 5th.', { disabled: ['ap.month-abbrev'] })).toBe('The game is October 5th.');
    expect(fixAll('The game is Oct. 5th.', { disabled: ['ap.date-ordinal'] })).toBe('The game is Oct. 5th.');
  });
});

// ---------------------------------------------------------------- KNOWN BUGS

describe('KNOWN BUGS', () => {
  // WRONG SAFE SUGGESTION. ap.ts DATE_RE allows a period after any month ("(\\.?)"), so the
  // sentence-ending period after a spelled-out month plus a number starting the next sentence
  // reads as a date. Should only allow the period after an abbreviation (Jan., Sept., ...).
  it('ap.month-*: "in October. 12 players quit." must not become "Oct. 12 players quit."', () => {
    expect(fixAll('It ended in October. 12 players quit.')).toBe('It ended in October. 12 players quit.');
  });
  it('ap.month-spelled: "ends in March. 15 seniors" must not become "March 15 seniors"', () => {
    expect(fixAll('The season ends in March. 15 seniors will graduate.')).toBe('The season ends in March. 15 seniors will graduate.');
  });
  it('ap.month-year: "in October. 2027 will be better." must not become "October 2027 will be better."', () => {
    expect(fixAll('It ended in October. 2027 will be better.')).toBe('It ended in October. 2027 will be better.');
  });

  // WRONG SAFE SUGGESTION (blocked in Docs only by plan.ts refusing originals with "\n").
  // DATE_RE's "(\\s+)" crosses paragraph breaks, so a paragraph ending in a month and the next
  // starting with a number join into one date, and the paragraph break is deleted.
  it('ap.month-abbrev: "October\\n5 students" is not a date across paragraphs', () => {
    expect(safeOf('The trip was in October\n5 students went.')).toEqual([]);
  });

  // WRONG SAFE SUGGESTION. house.ts houseFillers: with a comma before and after the filler
  // (", um,") it always returns " ", even when a closing quote follows, leaving a space before it.
  it('house.fillers: “We did, um,” Lee said. -> “We did,” Lee said.', () => {
    expect(fixAll('“We did, um,” Lee said.')).toBe('“We did,” Lee said.');
  });
  it('house.fillers: “We did, uh...” Lee said. -> “We did,” Lee said. (not “We did ”)', () => {
    expect(fixAll('“We did, uh...” Lee said.')).not.toContain(' ”');
  });

  // WRONG SAFE SUGGESTION (style). In ellipsis mode a filler that opens a quote becomes "“... so",
  // which the engine's own ap.quote-ellipsis-edge rule then flags. house.ts houseFillers ellipsis branch.
  it('house.fillers (ellipsis mode): a fix must not create a quote that starts with an ellipsis', () => {
    const fixed = fixAll('“Um, so we won,” Lee said.', { settings: { fillerStyle: 'ellipsis' } });
    expect(idsOf(fixed, { fillerStyle: 'ellipsis' })).not.toContain('ap.quote-ellipsis-edge');
  });

  // FIXED (was a wrong safe suggestion). text.ts findQuoteSpans reset at every line break, so a quote that runs
  // over two paragraphs (AP: no closing mark at the end of the first) loses its quote protection.
  // names.ts already handles this with inOpenQuote; word-choice rules don't.
  it('ap.toward: a quote continuing into the next paragraph keeps the speaker’s words', () => {
    const text = '“We went towards the gym first.\n“Then we won,” Lee said.';
    expect(fixAll(text)).toBe(text);
  });

  // NO-OP SAFE SUGGESTION. ap.ts apAddresses: `dot && suffix.length > 4` misses four-letter and
  // shorter full words (Road, Lane, Way), then fixPeriods adds the period back: "45 Oak Road." -> "45 Oak Road."
  // In Docs that is a suggestion that deletes and re-inserts the same text; in a correct story it's a false alarm.
  it('ap.addresses: "He lives at 45 Oak Road." gives no issue', () => {
    expect(check('He lives at 45 Oak Road.')).toEqual([]);
  });
  it('ap.addresses: "45 Oak Lane. Then" gives no card either', () => {
    expect(check('He lives at 45 Oak Lane. Then he left.')).toEqual([]);
  });

  // MISS. house.ts SPEAKER only reads [A-Za-z] names, so accented names never get "Name said".
  it('house.said-order: “We won,” said Núñez. -> “We won,” Núñez said.', () => {
    expect(fixAll('“We won,” said Núñez.')).toBe('“We won,” Núñez said.');
  });

  // fixAll doesn't settle: two ellipses in a row each claim the space between them.
  it('ap.ellipsis: "a … … b" settles with single spaces', () => {
    expect(fixAll('a … … b')).toBe('a ... ... b');
  });

  // FIXED (were wrong safe suggestions): engine.ts now drops every hit inside a URL, email or @handle.
  describe('URLs and emails are edited', () => {
    it.each([
      ['ap.ok / ap.toward / ap.email', 'Visit https://example.com/e-mail-okay-towards to sign up.'],
      ['ap.toward', 'Visit www.example.com/towards-the-sun now.'],
      ['ap.ok', 'The link is bit.ly/okay-now today.'],
      ['ap.email', 'Write to e-mail@school.org now.'],
      ['ap.times', 'The page is example.com/10am-meeting now.'],
      ['house.noon-midnight', 'See http://x.co/12pm now.'],
      ['ap.percent', 'Open https://example.com/45percent now.'],
      ['ap.grade-hyphen', 'Read http://news.com/2020/5th-grade.html now.'],
    ])('%s: %s', (_rule, text) => {
      const url = text.match(/\S*[./@]\S*/)![0];
      expect(fixAll(text)).toContain(url);
      expect(safeOf(text).filter((i) => text.indexOf(url) <= i.start && i.end <= text.indexOf(url) + url.length)).toEqual([]);
    });
  });

  // PERFORMANCE: quadratic regexes. Realistic 50k-character stories check in ~15 ms, but these
  // 25,000-character inputs take ~250 ms (a linear engine needs ~5 ms).
  describe('quadratic time on long runs', () => {
    const budget = (text: string) => {
      const t0 = performance.now();
      check(text);
      return performance.now() - t0;
    };
    // ap.ts apEllipsis: /[ \t ]*(?:…|...)/ rescans every whitespace run from each start.
    it('ap.ellipsis: 25,000 spaces in under 50 ms', () => {
      expect(budget(' '.repeat(25_000) + 'x')).toBeLessThan(50);
    });
    // ap.ts apMoney: /\$?(\d[\d,]*...)[ ]+dollars?/ rescans every digit run from each start.
    it('ap.money: 25,000 digits in under 50 ms', () => {
      expect(budget('1'.repeat(25_000))).toBeLessThan(50);
    });
  });
});
