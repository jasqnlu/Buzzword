// Made-up stories with every real mistake marked by hand, to measure wrong alerts and misses.
// Every person, group and event is fictional. Six more are in stories-held.ts; don't tune rules against those.

export interface MarkedStory {
  title: string;
  text: string;
  /** true = kept aside, so rules aren't written to fit it. */
  held: boolean;
  /** nth counts the phrase in the whole text, from 1. The first is the default. */
  mistakes: Array<{ ruleId: string; phrase: string; nth?: number }>;
}

export const STORIES: MarkedStory[] = [
  {
    title: 'News: food drive',
    held: false,
    text: `Canned food drive breaks school record
ASB collected more than 4,100 cans during the annual canned food drive, which ended Friday, Nov. 20, and broke the record set in 2019.
Volunteers sorted, boxed and delivered the cans to three pantries in San Mateo County.
“We told every class that it was a competition, and people really got into it,” ASB President Nadia Farrow said. “By the second week, we were running out of places to put everything.”
The drive began on November 2nd with bins in every English classroom. The Junior League of the Peninsula donated the bins, and Junior Owen Talbert drove them to school in his family’s truck.
“It took 5 friends and two trips, and we still dropped one in the parking lot,” Talbert said.
Associated Student Body (ASB) adviser Colin Whitlock said the biggest surprise was the last day, when the freshman class brought in 900 cans before first period.
“I thought someone had miscounted,” Whitlock said. “So we counted again, and it was actually more.”
The winning class will get a pizza lunch, a movie day and a trophy made from a soup can. Nadia Farrow said ASB hopes to add a spring drive for pet food.
“The shelters told us they need it just as much,” she said. “We already have the bins.”
Photo caption: Owen Talbert and Colin Whitlock load boxes outside the gym on Nov. 20.`,
    mistakes: [
      { ruleId: 'house.asb-first', phrase: 'ASB' },
      { ruleId: 'house.oxford-comma', phrase: 'boxed' },
      { ruleId: 'ap.date-ordinal', phrase: 'November 2nd' },
      { ruleId: 'house.grade-names', phrase: 'Junior Owen Talbert' },
      { ruleId: 'ap.small-numbers', phrase: '5 friends' },
      { ruleId: 'house.oxford-comma', phrase: 'a movie day' },
      { ruleId: 'house.last-name-after', phrase: 'Nadia Farrow', nth: 2 },
    ],
  },
  {
    title: 'News: tutoring center',
    held: false,
    text: `Tutoring center opens in Harriet Lowell Library
A free tutoring center opened Monday, Oct. 12, in the Harriet Lowell Library, and more than 60 students came during its first week.
Young said the idea came from a survey in which about 35 percent of freshmen asked for more help with math.
“Students kept telling us they wanted help before class, not after,” librarian Denise Young said. “So that is what we built.”
The center is open from 7:30 to 8:15 AM every school day. Tutors come from the Senior Mentor Society, and each one must have finished the class he or she is tutoring.
“It’s low pressure,” said sophomore Eli O’Hara. “Nobody cares if you ask the same question twice.”
Vice-Principal Karen Osei said the school spent about $4,000 on whiteboards, chargers and a printer. The money came from the Teacher Ann Bellamy Fund, which pays for small projects.
The library is named for Harriet Lowell, who taught English at Burlingame for 31 years.
“She used to tutor kids at that same corner table,” Osei said. “I think she would love this.”
Eli O’Hara now goes twice a week, and he recently brought two teammates along. His geometry grade has gone from a C to a B.
Young hopes to add Spanish, chemistry and physics tutors by the end of the semester.`,
    mistakes: [
      { ruleId: 'house.full-name-first', phrase: 'Young' },
      { ruleId: 'ap.percent', phrase: '35 percent' },
      { ruleId: 'ap.times', phrase: '8:15 AM' },
      { ruleId: 'house.said-order', phrase: 'said sophomore Eli O’Hara' },
      { ruleId: 'house.vice-principal', phrase: 'Vice-Principal' },
      { ruleId: 'house.oxford-comma', phrase: 'chargers' },
      { ruleId: 'house.last-name-after', phrase: 'Eli O’Hara', nth: 2 },
      { ruleId: 'house.oxford-comma', phrase: 'chemistry' },
    ],
  },
  {
    title: 'Sports: soccer opener',
    held: false,
    text: `Blue Devils blank Carlmont in season opener
The girls soccer team opened its season Thursday, Dec. 3, with a 3 to 0 win over Carlmont at Walter Crane Field.
Sophomore Leela Raman scored twice in the first half, and her sister, senior Priya Raman, added a goal in the 61st minute.
“We’ve been playing together since we were little, so I always know where she’s going to be,” Priya said.
Raman finished with five shots, the most of any player on the field.
“I told them at halftime that the next goal would decide it,” Head Coach Marisol Hope said. “Then they went out and got it.”
Hope said the defense, which lost four starters to graduation, was the best surprise of the night. Players wore black, gold and white armbands in memory of a former coach.
Goalkeeper Wren Castillo made six saves for her first shutout on varsity. Two years ago, Wren Castillo was playing midfield for the junior varsity team.
“Honestly, I was terrified of the ball at first,” Castillo said. “Now I get mad when it doesn’t come to me.”
A group from the Junior Devils, a youth soccer club, watched from the bleachers and met the players after the game.
The Blue Devils play Aragon next Tuesday at 5:30 pm.
Photo: Leela Raman dribbles past two defenders during the Dec. 3 game.`,
    mistakes: [
      { ruleId: 'house.mens-womens', phrase: 'girls' },
      { ruleId: 'ap.scores', phrase: '3 to 0' },
      { ruleId: 'house.family-first-name', phrase: 'Raman', nth: 3 },
      { ruleId: 'house.coach-lower', phrase: 'Head Coach' },
      { ruleId: 'house.oxford-comma', phrase: 'gold' },
      { ruleId: 'house.last-name-after', phrase: 'Wren Castillo', nth: 2 },
      { ruleId: 'house.jv', phrase: 'junior varsity' },
      { ruleId: 'ap.last-next-day', phrase: 'next Tuesday' },
      { ruleId: 'ap.times', phrase: '5:30 pm' },
    ],
  },
  {
    title: 'Feature: thrift stand',
    held: false,
    text: `Thrift stand gives old clothes a second run
Every Wednesday at lunch, the courtyard turns into a store. Racks of denim, flannel and corduroy line the fence, and a speaker plays something with a lot of bass.
The stand belongs to Second Thread, a club that senior Jonah Rivers started in his garage.
“I had too many shirts, and my mom was done with it,” Rivers says. “So I sold them to my friends.”
Now he washes, tags and hangs about 80 pieces a week. Shoppers can send an e-mail to hold something, and new arrivals go up on the club’s web site on Sundays.
A guitarist who goes by Mako plays next to the racks for tips. Mako has never bought anything, but he has traded songs for two jackets.
The Sophomore Stitchers, a sewing group from the adult school, repairs whatever comes in torn. Its leader, Beth Arnaud, taught Jonah Rivers how to replace a zipper.
“He was terrible at it, and then one day he wasn’t,” Arnaud says.
Nothing costs more than $8. Whatever is left in June goes to the Grace Okafor Center in San Mateo, where Rivers volunteers in the summer.
Next year, he will leave the racks to junior Dev Patel-Ross, who already has a list of changes. Patel-Ross wants better lighting, more shoes and a mirror that isn’t cracked.`,
    mistakes: [
      { ruleId: 'house.oxford-comma', phrase: 'flannel' },
      { ruleId: 'house.oxford-comma', phrase: 'tags' },
      { ruleId: 'ap.email', phrase: 'e-mail' },
      { ruleId: 'house.website', phrase: 'web site' },
      { ruleId: 'house.last-name-after', phrase: 'Jonah Rivers', nth: 2 },
      { ruleId: 'house.oxford-comma', phrase: 'more shoes' },
    ],
  },
  {
    title: 'Opinion: phone pouches',
    held: false,
    text: `Phone pouches miss the point
Starting in January, every student at Burlingame High School will lock a cellphone in a pouch at the first bell. The school board voted 4 to 1 for the plan last month.
Principal Elaine Day has said the pouches will help students focus. I believe her. Day has spent two years listening to teachers who are tired of competing with a screen.
But the pouches will effect more than screens. Students that need to reach a parent, check a work schedule, or read a bus alert will have to ask permission first.
The Freshman Parent Coalition argues that younger students need firm limits. That may be true at 14 years old, but a rule that treats seniors like freshmen teaches neither group anything.
Pouches, lockers and lectures cannot replace trust. My history teacher, Mr. Kessler, keeps a basket by the door. Nobody is forced to use it, and by October almost everyone did.
When ASB surveyed 400 students, most said they would put phones away if a teacher simply asked.
“We want to be asked, not searched,” senior Amara King said.
King is right, and Elaine Day’s own staff has shown that asking works. If the board wants focus, it should copy the basket in Room 214, not spend $30,000 on magnets and cloth.
That is not a plan!`,
    mistakes: [
      { ruleId: 'house.school-name', phrase: 'Burlingame High School' },
      { ruleId: 'house.mix-ups', phrase: 'effect' },
      { ruleId: 'house.who-that', phrase: 'Students that' },
      { ruleId: 'house.oxford-comma', phrase: 'lockers' },
      { ruleId: 'house.honorifics', phrase: 'Mr. Kessler' },
      { ruleId: 'house.asb-first', phrase: 'ASB' },
      { ruleId: 'house.last-name-after', phrase: 'Elaine Day', nth: 2 },
      { ruleId: 'house.room-number', phrase: 'Room 214' },
      { ruleId: 'house.exclamation', phrase: '!' },
    ],
  },
  {
    title: 'Preview: winter showcase',
    held: false,
    text: `Winter showcase to fill Vernon Banks Theater
The drama department will present its winter showcase on Thursday, Dec. 17th, and Friday, Dec. 18, at the Vernon Banks Theater. Doors open at 6:30 p.m., and the show starts at 7:00 p.m. both nights.
Ito chose the order of the 14 acts after auditions, callbacks and rehearsals.
“It’s, um, the biggest cast we’ve ever had,” director Grant Ito explained. “I’ve stopped trying to fit everyone backstage.”
The program includes scenes, songs and a short film made by students in Advanced Drama. Twins Arlo Finch and Juniper Finch wrote the closing number.
“We argued about the last line for three weeks,” Juniper said. “I won.”
Finch wrote the melody in a single night on the family piano. The Finches will perform it with a six-person band.
Tickets cost 10 dollars at the door and are free for members of the Junior Thespian Society. The theater holds over 300 people, and both nights sold out last year.
Costumes are by Ana de la Cruz, a sophomore who sewed most of them at home. De la Cruz said the hardest one has 46 buttons.
After the Friday show, a cast party in the choir room will end at 12 a.m. Saturday. Grant Ito has promised to bring the cake.
Photo by Tess Holloway: Arlo Finch, left, and Juniper Finch rehearse on Dec. 1.`,
    mistakes: [
      { ruleId: 'ap.date-ordinal', phrase: 'Dec. 17th' },
      { ruleId: 'ap.times', phrase: '7:00 p.m.' },
      { ruleId: 'house.full-name-first', phrase: 'Ito' },
      { ruleId: 'house.oxford-comma', phrase: 'callbacks' },
      { ruleId: 'house.fillers', phrase: ', um, ' },
      { ruleId: 'house.said-verbs', phrase: 'explained' },
      { ruleId: 'house.oxford-comma', phrase: 'songs' },
      { ruleId: 'house.family-first-name', phrase: 'Finch', nth: 3 },
      { ruleId: 'ap.money', phrase: '10 dollars' },
      { ruleId: 'house.more-than', phrase: 'over 300' },
      { ruleId: 'house.noon-midnight', phrase: '12 a.m.' },
      { ruleId: 'house.last-name-after', phrase: 'Grant Ito', nth: 2 },
    ],
  },
];
