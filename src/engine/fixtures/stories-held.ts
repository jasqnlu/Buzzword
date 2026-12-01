// Held-back marked stories. Don't read these while working on rules: they check that rules
// work on stories nobody tuned them for. Every person, group and event is fictional.

import type { MarkedStory } from './stories';

export const HELD_STORIES: MarkedStory[] = [
  {
    title: 'Held news: burst pipe',
    held: true,
    text: `Burst pipe closes Marjorie Vance Gym for a week
A pipe burst above the Marjorie Vance Gym early Tuesday, Nov. 10, flooding the floor, the lobby and two storage rooms.
Custodian Teresa Field found the water at about 5:15 a.m. and shut off the main valve.
“I heard it before I saw it,” Field said. “It sounded like a waterfall.”
Assistant Principal Rob Castellan said repairs will cost about $18,000 and should be finished before November 20th. PE classes are meeting in the cafeteria until then, and the Freshman Fitness Challenge was moved to Nov. 30.
ASB had stored its rally decorations in one of the flooded rooms. Streamers, banners and a 12-foot paper dragon were ruined.
“We lost everything, but nobody was hurt, so it could have been a lot worse,” junior Kiki Amado lamented.
Associated Student Body (ASB) will replace them with money from a Friday lunch sale of pizza, lemonade and cookies.
Rob Castellan said the pipe was original to the building, which opened in 1968. The district will inspect the rest of the plumbing over winter break.
Field will be honored at the December school board meeting for acting quickly. She said she would rather have a new mop.
“Mine is still wet,” she said.
Photo: Custodian Teresa Field stands beside drying fans in the Marjorie Vance Gym.`,
    mistakes: [
      { ruleId: 'house.oxford-comma', phrase: 'the lobby' },
      { ruleId: 'house.vice-principal', phrase: 'Assistant Principal' },
      { ruleId: 'ap.date-ordinal', phrase: 'November 20th' },
      { ruleId: 'house.asb-first', phrase: 'ASB' },
      { ruleId: 'house.oxford-comma', phrase: 'banners' },
      { ruleId: 'house.said-verbs', phrase: 'lamented' },
      { ruleId: 'house.oxford-comma', phrase: 'lemonade' },
      { ruleId: 'house.last-name-after', phrase: 'Rob Castellan', nth: 2 },
    ],
  },
  {
    title: 'Held sports: cross country',
    held: true,
    text: `Brothers run their way to state
The boys cross country team finished second at the Central Coast Section meet on Saturday, Nov. 14, and brothers Mateo Silva and Andres Silva each earned a spot at the state championship.
Mateo, a senior, ran the 2.95-mile course in 15 minutes, 21 seconds. Andres, a sophomore, finished 12 seconds later.
“I could hear him breathing behind me the whole last mile, and that’s what kept me going,” Mateo said.
Silva has set a PR at every meet this season.
Swift said the runners spent the summer training on hills, trails and sand. Some weeks they ran more than 40 miles.
“They make each other faster,” head coach Brianna Swift said. “They also argue about it all the way home.”
The team’s 4 seniors each finished in the top 30. Captain Noah Tran placed 18th after falling at the start, and Noah Tran still passed 61 runners by the finish.
“I stood up and everybody was gone,” Tran said. “I didn’t have time to be mad.”
The Junior Striders, a club for middle schoolers, lined the last hill and rang cowbells.
The state meet starts at 8:30 AM on Saturday, Nov. 28, at Woodward Park in Fresno, Calif. Brianna Swift expects rain, mud and cold.
Photo: Andres Silva and Mateo Silva warm up before the race.`,
    mistakes: [
      { ruleId: 'house.mens-womens', phrase: 'boys' },
      { ruleId: 'house.family-first-name', phrase: 'Silva', nth: 3 },
      { ruleId: 'house.pr-sb', phrase: 'PR' },
      { ruleId: 'house.full-name-first', phrase: 'Swift' },
      { ruleId: 'house.oxford-comma', phrase: 'trails' },
      { ruleId: 'ap.small-numbers', phrase: '4 seniors' },
      { ruleId: 'house.last-name-after', phrase: 'Noah Tran', nth: 2 },
      { ruleId: 'ap.times', phrase: '8:30 AM' },
      { ruleId: 'ap.state-not-needed', phrase: ', Calif' },
      { ruleId: 'house.last-name-after', phrase: 'Brianna Swift', nth: 2 },
      { ruleId: 'house.oxford-comma', phrase: 'mud' },
    ],
  },
  {
    title: 'Held sports: water polo',
    held: true,
    text: `Last-second goal lifts water polo past Sequoia
Junior Hana Price scored with four seconds left Wednesday to give the women’s water polo team a 9-8 win over Sequoia at Dolores Grant Pool.
“I just closed my eyes and threw it,” said Price. “I didn’t even see it go in.”
The Devils trailed 5 to 2 at half-time before freshman Zoe Lin-Alder scored three straight goals. Lin-Alder, who started swimming at age 5, had never played a full varsity quarter before.
“Nobody told her to be nervous, so she wasn’t,” Price said.
Coach Dale Winters said the team played their best game of the season. Winters changed to a press defense in the third quarter, and Sequoia did not score again until the final minute.
“We were tired, cold and a little desperate,” Winters said.
Goalkeeper Imani Rhodes made 11 saves. Hana Price leads the team with 22 goals, and Imani Rhodes has the most saves in the league.
Before the game, the team held the Senior Splash, a ceremony for its five graduating players. The Varsity Boosters sold nachos, coffee and churros to help pay for new caps.
The team hosts Menlo-Atherton on Saturday, Dec. 12, at 12 p.m. Admission is $5 for adults, $3 for students and free for children.
Photo: Hana Price celebrates with Zoe Lin-Alder after the winning goal.`,
    mistakes: [
      { ruleId: 'house.said-order', phrase: 'said Price' },
      { ruleId: 'ap.scores', phrase: '5 to 2' },
      { ruleId: 'ap.sports-words', phrase: 'half-time' },
      { ruleId: 'house.group-it', phrase: 'their best' },
      { ruleId: 'house.oxford-comma', phrase: 'cold' },
      { ruleId: 'house.last-name-after', phrase: 'Hana Price', nth: 2 },
      { ruleId: 'house.last-name-after', phrase: 'Imani Rhodes', nth: 2 },
      { ruleId: 'house.oxford-comma', phrase: 'coffee' },
      { ruleId: 'house.noon-midnight', phrase: '12 p.m.' },
      { ruleId: 'house.oxford-comma', phrase: '$3 for students' },
    ],
  },
  {
    title: 'Held feature: crossing guard',
    held: true,
    text: `A wave from Luz starts the day
By 7:45 a.m., the corner of Oak Grove and Carolan avenues belongs to Luz.
For 12 years, the crossing guard, who goes by one name, has walked students across four lanes of traffic. She carries a whistle, granola bars and a spare umbrella.
“I know who overslept and who forgot breakfast,” Luz said. “They tell me everything.”
Sophomore Theo Marsh crosses there with his sister, freshman Nina Marsh.
“She asked about my chemistry test before my own parents did,” Theo said.
Marsh said the wave matters most on bad days.
Long said drivers slow down when Luz steps off the curb, and some slow down a block early. No one has been hit at the corner since 2014.
“I could park a patrol car there, and it wouldn’t work half as well,” police Officer Ben Long said.
In the 1990’s, Luz drove a school bus in Daly City. She still walks towards every idling van to tell the driver to move along.
On weekends, she volunteers with the Senior Safety Patrol, a group of retired residents that meets at the Edith Park Center. It teaches young children to look left, right and left again.
Luz has no plans to stop. Ben Long has asked her to train his next two officers, and she said she would think about it.`,
    mistakes: [
      { ruleId: 'house.oxford-comma', phrase: 'granola bars' },
      { ruleId: 'house.family-first-name', phrase: 'Marsh', nth: 3 },
      { ruleId: 'house.full-name-first', phrase: 'Long' },
      { ruleId: 'house.decades', phrase: '1990’s' },
      { ruleId: 'ap.toward', phrase: 'towards' },
      { ruleId: 'house.oxford-comma', phrase: 'right and left' },
      { ruleId: 'house.last-name-after', phrase: 'Ben Long', nth: 2 },
    ],
  },
  {
    title: 'Held feature: sourdough',
    held: true,
    text: `Student bakers rise before the sun
At 5 a.m. on Fridays, the only lights on Palmer Avenue belong to junior Sasha Cook, who is already elbow-deep in dough.
Cook founded the Sophomore Sourdough Society last year, and the name stuck even after its members became juniors.
“Okay, so the first loaf was basically a brick,” Cook said. “My dog wouldn’t touch it.”
The club now sells rye, wheat and olive loaves at the farmer’s market downtown. Each loaf costs $7, and about 20 percent of the money goes to the Arthur Penn House, a shelter in San Mateo.
Club advisor Mrs. Pham, who teaches culinary arts, lets the bakers use her classroom ovens.
“She treats flour like lab equipment,” Pham said. “I’ve started doing it, too.”
The work is sticky, hot and slow. Students that want to join must first keep a starter alive for a month. Junior Felix Osborne failed twice.
“I named the third one after my grandmother, so I had to keep it going,” Osborne said.
Sasha Cook wants to study food science in college. Until then, she is saving for a bigger mixer, and Felix Osborne is designing a label.
By 7:15 a.m., the loaves are cooling on racks, and Cook is asleep on a flour sack.
Photo caption: Sasha Cook pulls a tray of rye bread from the oven on Nov. 6.`,
    mistakes: [
      { ruleId: 'ap.ok', phrase: 'Okay' },
      { ruleId: 'house.oxford-comma', phrase: 'wheat' },
      { ruleId: 'ap.spelling', phrase: 'farmer’s market' },
      { ruleId: 'ap.percent', phrase: '20 percent' },
      { ruleId: 'house.adviser', phrase: 'advisor' },
      { ruleId: 'house.honorifics', phrase: 'Mrs. Pham' },
      { ruleId: 'house.oxford-comma', phrase: 'hot and slow' },
      { ruleId: 'house.who-that', phrase: 'Students that' },
      { ruleId: 'house.last-name-after', phrase: 'Sasha Cook', nth: 2 },
      { ruleId: 'house.last-name-after', phrase: 'Felix Osborne', nth: 2 },
    ],
  },
  {
    title: 'Held profile: band director',
    held: true,
    text: `After 26 years, Gwen Hart puts down the baton
The metronome on Gwen Hart’s desk stopped working in 2008, and she keeps it there anyway.
“It reminds me that the students are the ones keeping time,” Hart says.
Hart came to Burlingame in 2000 after teaching in Reno, NV, and playing clarinet on cruise ships. Since then, her concert band, jazz band and choir have performed in nine states for over 100,000 people.
She shares the music wing with Teacher Luis Ferro, who was once her student. Ferro still saves her a seat at lunch.
Her daughter, senior Mira Hart, plays oboe in the back row.
“She’s tougher on me than anyone else,” Mira says. “I’ve asked her to stop.”
Hart started the Senior Serenade, a concert where graduating musicians choose every piece. She pays for the sheet music with a grant from the Counselor Ruth Abbott Fund.
Former student Cal Street, now a drummer in Seattle, credits her with his career. Cal Street still calls before every audition.
“She never tells me I’ll do great,” Street says. “She tells me to count.”
On Thursday, May 27, the band room will be renamed the Gwen Hart Music Room. Ferro, Mira and 40 former students will perform there that night.
She has told the band not to make her cry, and nobody has agreed to it.`,
    mistakes: [
      { ruleId: 'ap.state-names', phrase: 'NV' },
      { ruleId: 'house.oxford-comma', phrase: 'jazz band' },
      { ruleId: 'house.more-than', phrase: 'over 100,000' },
      { ruleId: 'ap.job-titles', phrase: 'Teacher Luis Ferro' },
      { ruleId: 'house.family-first-name', phrase: 'Hart started' },
      { ruleId: 'house.last-name-after', phrase: 'Cal Street', nth: 2 },
      { ruleId: 'house.oxford-comma', phrase: 'Mira and 40' },
    ],
  },
];
