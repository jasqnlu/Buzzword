import { describe, expect, it } from 'vitest';
import { check, QUIZ_INFO, RULE_INFO } from '../engine';
import { buildStoryMap } from '../story';
import type { CheckOptions } from '../engine';
import { NAME_RULES } from './names';

const EMPTY_STORY = buildStoryMap('');

const IDS = ['house.full-name-first', 'house.last-name-after', 'house.family-first-name', 'house.asb-first'];
const found = (text: string, options: CheckOptions = {}) => check(text, options).filter((i) => IDS.includes(i.ruleId));
/** Each alert as "rule: text". */
const flags = (text: string, options: CheckOptions = {}) => found(text, options).map((i) => `${i.ruleId.slice(6)}: ${i.original}`);
const GAP = '￼';

describe('rule details', () => {
  it('are alerts in the panel, outside quotes and the Hive', () => {
    expect(NAME_RULES.map((r) => r.id)).toEqual(IDS);
    for (const id of IDS) {
      expect(RULE_INFO[id]).toMatchObject({ pack: 'house', safe: false, quiz: false, inQuotes: 'skip', category: id === 'house.asb-first' ? 'Words' : 'People' });
      expect(QUIZ_INFO[id]).toBeUndefined();
    }
  });
  it.each([
    'They like Ortega. “Yes,” coach Sam Ortega said. Then Sam Ortega left.',
    'Senior Maya Brooks, 17, met junior Ana Brooks, 16. “Great,” Brooks said.',
    'ASB met.',
  ])('never suggests by itself: %s', (text) => {
    expect(found(text).length).toBeGreaterThan(0);
    expect(found(text).every((i) => i.safe === false)).toBe(true);
  });
  it.each([
    'Senior Maya Brooks ran. “Great,” Brooks said. Brooks won.',
    'Zed said no. “Yes,” Zed said. Then Zed left.', // one name only
    'Jordan Banks ran. Jordan Banks won.', // not clearly a person
    'She uses student Google Classroom logins. Teachers use Classroom daily. Google Classroom is down.',
    'The sophomore World History curriculum changed. She finds History hard. World History ends soon.',
    'They beat Menlo Atherton, 65, on Friday. They fear Atherton. Menlo Atherton won.',
  ])('says nothing about %s', (text) => expect(flags(text)).toEqual([]));
  it('is off when the story is unknown', () => {
    const text = 'ASB met. “Fun,” Ortega said. “Yes,” coach Sam Ortega said. Then Sam Ortega left.';
    expect(flags(text)).toHaveLength(3);
    expect(flags(text, { names: false })).toEqual([]);
    expect(flags(text, { story: EMPTY_STORY })).toEqual([]);
  });
  it('reports only what is inside the checked text, at its own positions', () => {
    const whole = 'ASB met. Senior Maya Brooks, 17, said no. “Yes,” Brooks said. Maya Brooks left. ASB voted. Maya Brooks won.';
    const story = buildStoryMap(whole);
    const part = 'Maya Brooks left. ASB voted.';
    const issues = found(part, { story, storyOffset: whole.indexOf(part) });
    expect(issues.map((i) => [i.ruleId, i.start, i.end, i.original])).toEqual([['house.last-name-after', 0, 11, 'Maya Brooks']]);
    expect(found('aya Brooks left.', { story, storyOffset: whole.indexOf('aya Brooks left') })).toEqual([]);
    expect(found('Maya Broo', { story, storyOffset: whole.indexOf('Maya Brooks left') })).toEqual([]);
  });
});

describe('house.full-name-first', () => {
  const flag = ['full-name-first: Ortega'];
  it.each([
    'Ortega said hi. “Yes,” coach Sam Ortega said. They like Ortega.',
    '“Fun,” Ortega said. “Yes,” coach Sam Ortega said. “Fun,” Ortega said.', // once
    '“Great,” Ortega said. Coach Sam Ortega ran.', // one line
    'They like Ortega. “Yes,” said Ortega. “Yes,” coach Sam Ortega said.', // the first one that’s surely a name
    'They like Ortega. “Yes,” Ortega said. “Yes,” coach Sam Ortega said.',
    'We saw Coach Ortega. “Yes,” coach Sam Ortega said.',
    'Sam Ortega wins again\n“Fun,” Ortega said. “Yes,” coach Sam Ortega said.', // headlines don't count
    'By Sam Ortega and Dana Lee.\n“Fun,” Ortega said. “Yes,” coach Sam Ortega said.',
    '“I know Sam Ortega,” he said. “Fun,” Ortega said. “Yes,” coach Sam Ortega said.', // nor do quotes
    `“Fun,” Ortega said. “Yes,” coach Sam Ortega said ${GAP}.`,
    'Ortega said hi. “Yes,” coach Sam Ortega said.', // right before said, it can only be a name
  ])('flags %s', (text) => {
    expect(flags(text)).toEqual(flag);
    expect(found(text)[0]).toMatchObject({ replacement: null, hint: 'Use the full name the first time: Sam Ortega' });
  });
  it('flags a last name with small words', () => {
    expect(found('“Fun,” de la Cruz said. “Yes,” senior Ana de la Cruz said.')[0]).toMatchObject({ original: 'de la Cruz', hint: 'Use the full name the first time: Ana de la Cruz' });
  });
  it.each([
    'Coach Sam Ortega said hi. They like Ortega.',
    'Ortega won. “Yes,” coach Sam Ortega said.', // only ever at a sentence start, with no said: maybe a word
    `It began ${GAP} today. “Fun,” Ortega said. “Yes,” coach Sam Ortega said.`, // the full name may be hidden
    `Coach ${GAP} said hi. “Fun,” Ortega said. “Yes,” coach Sam Ortega said.`,
    'Fans love Ortega\nCoach Sam Ortega said hi. They like Ortega.',
    '“We like Ortega,” he said. “Yes,” coach Sam Ortega said. They like Ortega.',
    '“We like Ortega. It is fun.\n“Yes,” coach Sam Ortega said.', // a quote that goes on
    'They like Ortega. Ortega said no.',
    '“Fun,” Ortega said. Then they saw Dana Ortega. “Yes,” coach Sam Ortega said.', // shared
    '“Fun,” Ortega said. Then Ms. Ortega left. “Yes,” coach Sam Ortega said.',
    'Young students cheered. “Yes,” senior Ana Young said. They like Young.', // a word, not a name
    'They ran in Ortega. “Yes,” coach Sam Ortega said.', // a place
    'People at Ortega said no. “Yes,” coach Sam Ortega said.',
    'Burlingame beat Mills 3-1 on Friday. “We were ready,” junior Jake Mills said.',
    'They lost to Capuchino on Tuesday. “We tried,” junior Zed Capuchino said.',
    'The club supports Black students. “Join us,” senior Jordan Black said.',
    'A show of White artists opened. “Nice,” senior Ana White said.',
    'Students can now take French online. “Nice,” senior Nora French said.',
    'They learn English here. “Nice,” senior Dana English said.',
    'The lot had Ford trucks and Honda cars. “Nice,” senior Leo Ford said.',
    'She drove a Royce home. “Nice,” senior Leo Royce said.',
    'Traffic near El Camino and Howard has doubled. “Bad,” senior Lila Howard said.',
    'Crews paved Oak and Chapin today. “Bad,” senior Ana Chapin said.',
    'Students read Shakespeare and Wilde. “Fun,” senior Nora Wilde said.',
    'They sang Elgar and Holst. “Fun,” senior Sam Holst said.',
    'The school should teach more French, said senior Nora French.',
    'The Panthers beat Mills, said junior Jake Mills.',
    'They lost to Mills, says junior Jake Mills. “Sad,” Mills said.',
    'The club supports students who are Black, said senior Jordan Black.',
    'Many love reading Wilde, said senior Nora Wilde. “Fun,” Wilde said.',
    '“Fun,” said Black students. “Join us,” senior Jordan Black said.',
    '“Fun,” said French teacher Ana Ruiz. “Yes,” senior Nora French said.',
    'Each junior French speaker came. “Yes,” junior Nora French said.',
    'They met sophomore Ortega there. “Yes,” coach Sam Ortega said.',
    'Maya Brooks breaks the school record.\n\nSenior Maya Brooks ran. “Fun,” Brooks said.',
    'Maya Brooks breaks the school record.\n\n“Fun,” Brooks said. Senior Ana Ruiz, 17, smiled.',
    'Belzer says no to phones.\n\nPrincipal Paul Belzer banned them. “Fun,” Belzer said.',
    'Panthers Thank Coach Ortega.\n\nCoach Sam Ortega left. “Fun,” Ortega said.',
    '“We are ready,” Belzer says.\n\nPrincipal Paul Belzer spoke Friday. “Fun,” Belzer said.',
    'The senior French classes met. “Fun,” senior Nora French said. They like French.',
    'The roster: Maya Brooks ran.\n“Fun,” Brooks said. “Yes,” senior Maya Brooks said.', // a list came first
    'A: Coach Ortega is great, they think so.\n“Yes,” coach Sam Ortega said. They like Ortega.',
    'Maya Brooks, a senior, is a writer at The B.\n“Fun,” Brooks said. “Yes,” senior Maya Brooks said.',
    'Sam “Sammy” Ortega ran. “Fun,” Ortega said. “Yes,” coach Sam Ortega said.', // already named some other way
  ])('does not flag %s', (text) => expect(flags(text)).toEqual([]));
});

describe('house.last-name-after', () => {
  const first = 'Coach Sam Ortega said hi. They like Ortega.';
  const fix = (text: string) => found(text).map((i) => [i.ruleId.slice(6), i.original, i.replacement ?? i.hint]);
  it.each([
    [`${first} They saw Sam Ortega.`, 'Sam Ortega', 'Ortega'],
    [`${first} Sam Ortega left.`, 'Sam Ortega', 'Ortega'],
    ['Senior Maya Brooks broke the record Friday.\n\n“Fun,” Brooks said. Later Maya Brooks won.', 'Maya Brooks', 'Brooks'],
    ['Coach Sam Ortega broke the record Friday.\n\nThen Sam Ortega left. “Fun,” Ortega said.\nThen Sam Ortega won.', 'Sam Ortega', 'Ortega'],
    ['Sam Ortega breaks the school record.\nBy Eli Hart\n\nCoach Sam Ortega ran. “Fun,” Ortega said.\nSam Ortega won.', 'Sam Ortega', 'Ortega'],
    ['Coach Sam Ortega broke the record Friday.\n\nThey left.\nThen Sam Ortega won. “Fun,” Ortega said.', 'Sam Ortega', 'Ortega'],
    [`${first} They like Eli Hart and Sam Ortega.`, 'Sam Ortega', 'Ortega'],
    [`${first} Its leader, Eli Hart, taught Sam Ortega today.`, 'Sam Ortega', 'Ortega'],
    [`${first} They saw Sam Ortega’s dog.`, 'Sam Ortega', 'Ortega'],
    [`${first} Then Sam Ortega left.`, 'Sam Ortega', 'Ortega'],
    ["Coach Kai O'Neil said hi. They like O’Neil. They saw Kai O’Neil.", 'Kai O’Neil', 'O’Neil'],
    ['Senior Ana de la Cruz said hi. They like de la Cruz. They saw Ana de la Cruz.', 'Ana de la Cruz', 'de la Cruz'],
    ['Senior Ana de la Cruz said hi. They like de la Cruz. Ana de la Cruz left.', 'Ana de la Cruz', 'De la Cruz'],
  ])('offers the last name in %s', (text, original, last) => expect(fix(text)).toEqual([['last-name-after', original, last]]));
  it('flags each one', () => {
    expect(flags(`${first} Sam Ortega left. Sam Ortega won.`)).toEqual(Array(2).fill('last-name-after: Sam Ortega'));
  });
  const hint = 'Use the last name after the first time: Ortega';
  it.each([
    [`${first} They saw coach Sam Ortega.`, 'Sam Ortega'],
    [`${first} Coach Sam Ortega left.`, 'Sam Ortega'],
    [`${first} They saw Mr. Sam Ortega there.`, 'Sam Ortega'],
    [`${first} They saw Sam J. Ortega.`, 'Sam J. Ortega'],
    [`${first} He was a Sam Ortega then.`, 'Sam Ortega'],
    [`${first} It took an Sam Ortega then.`, 'Sam Ortega'],
    ['We saw coach Sam Ortega Jr. there. “Yes,” Ortega said. They saw Sam Ortega Jr. there.', 'Sam Ortega'],
  ])('gives only a hint in %s', (text, original) => {
    expect(found(text).map((i) => [i.original, i.replacement, i.hint])).toEqual([[original, null, hint]]);
  });
  it.each([
    'Sam Ortega wins again\nCoach Sam Ortega said hi. They like Ortega.', // the headline isn't the first time
    `${first}\nSam Ortega wins again\nThey left.`,
    `${first}\nPhoto: Sam Ortega runs on Dec. 1.`,
    `${first}\nCaption: Sam Ortega runs on Dec. 1.`,
    `${first}\nBy Sam Ortega and Dana Lee.`,
    `${first} “I saw Sam Ortega,” he said.`,
    `${first}\n“I saw Sam Ortega. It was fun.\n“I ran,” he said.`,
    `“I saw Sam Ortega,” he said. ${first}`,
    'We saw coach Sam Ortega, whom fans call Sam Ortega. “Yes,” Ortega said.', // the same sentence
    'Senior Maya Brooks, 17, met junior Ana Brooks, 16. They saw Maya Brooks.',
    'Senior Maya Brooks, 17, said hi. They saw Ana Brooks. They saw Maya Brooks.', // the other one isn't clear
    'Senior Maya Brooks, 17, said hi. Mr. Brooks left. They saw Maya Brooks.',
    'Senior Maya Brooks, 17, said hi. They saw junior Brooks Lee, 16. They saw Maya Brooks.', // a first name too
    'We saw coach Sam Ortega Jr. and left. “Yes,” Ortega said. Sam Ortega Sr. left.',
    ...['By Eli Hart', 'By Eli Hart, staff writer.', 'Photo by Eli Hart.', 'A record falls', 'By Eli Hart\n\nPhoto by Ana Ruiz.']
      .map((line) => `Maya Brooks breaks the school record.\n${line}\n\nSenior Maya Brooks ran. “Fun,” Brooks said.`),
    `${first} They saw Sam Ortega Field.`,
    `${first} They saw Sam Ortega Jr. there.`,
    `${first} They saw Sam Ortega, III, there.`,
    'We saw coach Sam Ortega Jr. there. “Yes,” Ortega said. They saw Sam Ortega there.',
    ...['father', 'mother,', 'dad,', 'mom', 'son', 'daughter,', 'brother,', 'sister', 'uncle', 'aunt,', 'cousin', 'wife', 'husband,', 'grandfather', 'grandmother,', 'stepfather,', 'step-sister']
      .map((w) => `${first} They saw his ${w} Sam Ortega there.`),
    'Can Maya Brooks break the record again?\n\nSenior Maya Brooks is close, as Brooks said. “Yes,” Brooks said.',
    'Will Sam Ortega stay?\nCoach Sam Ortega said hi. They like Ortega.',
    'Maya Brooks wins it all!\n\nSenior Maya Brooks said hi. They like Brooks.',
    'Sam Ortega Leads the Team.\n\nCoach Sam Ortega said hi. They like Ortega.',
    'Sam Ortega leads the team.\n\nCoach Sam Ortega said hi. They like Ortega.',
    ...['CAPTION: Senior Sam Ortega runs at practice on Monday.', 'Photos by Sam Ortega for The B.', '(Photo courtesy of Sam Ortega.)', 'Graphic by Sam Ortega.', 'Illustration by Sam Ortega for The B.',
      'Art by Sam Ortega.', 'Cutline: Sam Ortega ran on Monday.', '[Video by Sam Ortega.]', 'Courtesy of Sam Ortega.', 'photo by Sam Ortega.',
      'A: I like Sam Ortega.', 'Q: Who is Sam Ortega to you, and why is he here at this school now?', 'Sam Ortega: I think it was good.', 'The roster: Sam Ortega.', 'Correction: Sam Ortega is a coach.', 'Editor’s note: Sam Ortega is a coach.',
      '1. Sam Ortega ran.', '2) Sam Ortega ran.', '- Sam Ortega ran.', '• Sam Ortega ran.', 'Sam Ortega is a writer for The B.', 'Sam Ortega is the sports editor of The B.', 'Coach Sam Ortega is an editor at the Burlingame B.',
    ].flatMap((line) => [`${first}\n${line}`, `${line}\n${first}`]),
    ...['Sam Ortega, Eli Hart and Nora Vale ran.', 'The cast includes Eli Hart, Sam Ortega and Nora Vale.', 'They like Eli Hart, Nora Vale, and Sam Ortega.',
      'Winners were Sam Ortega (senior), Eli Hart (junior) and Nora Vale (freshman).', 'Sam Ortega as Juliet, Eli Hart as Romeo and Nora Vale as Nurse performed.',
      'They saw senior Sam Ortega, junior Eli Hart and freshman Nora de la Vale.', 'They saw Eli\u00a0Hart, Sam\u00a0Ortega and Nora\u00a0Vale.', 'They saw Eli Hart, Nora Vale and then, after a while, Sam Ortega.',
    ].map((line) => `${first}\n${line}`),
    'Maya Brooks, Eli Hart and Nora Vale ran today with the team.\nSenior Maya Brooks, Zed Quill and Ana Ruiz won. “Yes,” Brooks said.',
  ])('does not flag %s', (text) => expect(flags(text)).toEqual([]));
  it('doesn’t call prose a byline', () => {
    expect(flags('By Friday, coach Sam Ortega said hi. They like Ortega.\nThey saw Sam Ortega.')).toEqual(['last-name-after: Sam Ortega']);
  });
});

describe('house.family-first-name', () => {
  const both = 'Coach Sam Ortega, 40, met junior Ana Ortega, 16.';
  it.each([
    `${both} “Great,” Ortega said.`,
    `${both} They like Ortega.`,
    `${both} They like Ortega’s team.`,
    `${both}\nOrtega said hi.`,
  ])('flags %s', (text) => {
    expect(flags(text)).toEqual(['family-first-name: Ortega']);
    expect(found(text)[0]).toMatchObject({ replacement: null, hint: 'Two people are named Ortega. Say which one' });
  });
  it.each([
    'They like the Ortegas.', 'They like the Ortega family.', 'They like Ortega family trips.', 'They like both Ortega sisters.', 'They like both Ortega runners.', 'They saw both Ortega today.', 'They saw two Ortega today.', 'They saw 3 Ortega today.', 'They saw four Ortega today.', 'They like Ortega fans.', 'They saw Ortega trophies there.', 'They saw Ortega children there.',
    '“We like Ortega,” he said.', '“We like Ortega. It is fun.', 'They like Ana Ortega.', 'They like Coach Ortega.', 'They like Ana.',
    'They ran at Ortega Field.', 'They ran in Ortega.', `They like Ortega ${GAP}.`, '\nFans love Ortega\nThey left.', 'Ortega students cheered.',
  ])('does not flag %s', (end) => expect(flags(`${both} ${end}`).filter((f) => f.startsWith('family'))).toEqual([]));
  it('waits for both full names', () => {
    expect(flags('Coach Sam Ortega, 40, said hi. They like Ortega. Then junior Ana Ortega, 16, said no.')).toEqual([]);
  });
});

describe('house.asb-first', () => {
  it.each([
    'ASB met Friday.',
    'ASB met. Then ASB left.', // once
    'They like ASB’s plan.',
    'ASB wins again\nASB met Friday.',
    'The Associated Student Body (ASB) wins\nASB met Friday.',
    '“The Associated Student Body (ASB) met,” he said. ASB met Friday.',
    'ASB met. The Associated Student Body (ASB) left.',
    'The ASB president said hi.',
    'ASB Senior Maya Brooks ran.',
    'ASB and President Dana Lee met.',
    'ASB met and President Dana Lee left.',
    'ASB met. Later the Associated Student Body (ASB) voted.',
    'They like the plan.\nASB voted.',
    'ASB met Friday.\n\nThey left. ASB voted.',
    'Spring Plans Are Set.\nASB met Friday.',
    `ASB met ${GAP} today.`,
    'They saw ASB President Maya Brooks. ASB met.',
  ])('flags %s', (text) => {
    expect(flags(text)).toEqual(['asb-first: ASB']);
    expect(found(text)[0]).toMatchObject({ replacement: null, hint: 'Write Associated Student Body (ASB) the first time' });
    if (!text.includes('wins')) return;
    expect(found(text)[0].start).toBe(text.lastIndexOf('ASB met'));
  });
  it.each([
    'The Associated Student Body (ASB) met. Then ASB left.',
    'The Associated Student Body, or ASB, met. Then ASB left.',
    'The Associated Student Body’s (ASB) plan passed.',
    'The Associated Student Body’s plan (ASB) passed. ASB left.',
    'The Associated Student Body (known as ASB) met.',
    'The Associated Student Body, also called ASB, met.',
    'ASB (Associated Student Body) met. ASB left.',
    'ASB, or the Associated Student Body, met.',
    'The Associated Student Body class (ASB) met.',
    'The Associated\u00a0Student\u00a0Body\u00a0(ASB) met.',
    'The Associated Student Body (ASB) will host a dance Friday.\n\nASB leaders said the dance is free.',
    'The Associated Student Body (ASB) met Friday.\nASB voted.',
    'Members of the Associated Student Body (ASB) sold tickets.\n\n“It went well,” ASB President Maya Brooks said.\n\nThen ASB met.',
    'The Associated Student Body (“ASB”) met. ASB left.',
    'ASB met Friday.\n\nThey left.',
    'Can ASB fix lunch?\n\nThe Associated Student Body (ASB) met.',
    'ASB wins it all!\n\nThe Associated Student Body (ASB) met.',
    'ASB leads the way.\n\nThe Associated Student Body (ASB) met.',
    'CAPTION: ASB meets on Monday.', 'Graphic by ASB.', '(Photo courtesy of ASB.)',
    '“ASB met,” he said.',
    'ASB wins again\nThey left.',
    'Photo: ASB met on Dec. 1.',
    `It began ${GAP} today. ASB met.`,
    `ASB${GAP} met Friday.`, `ASB ${GAP} met Friday.`, `ASB\u00a0${GAP} met Friday.`, `They like ASB ${GAP}. Then ASB left.`, // it may be spelled out there
    ...['President', 'Vice President', 'Secretary', 'Treasurer', 'Historian', 'Director', 'Commissioner', 'Adviser', 'Senior President', 'Junior Class Treasurer', 'Representative', 'Rep.', 'Manager', 'Officer', 'Coordinator', 'Chief of Staff', 'Spirit and Rally Commissioner', 'Clubs & Service Officer', 'Director of Events', 'Executive Vice President']
      .map((t) => `They met ASB ${t} Maya Brooks.`),
    'They met ASBs and @ASB there.',
  ])('does not flag %s', (text) => expect(flags(text)).toEqual([]));
});

describe('photo captions', () => {
  const first = 'Senior Opal Renfro said hi. They like Renfro.';
  const caption = 'Opal Renfro paints a mural on Aug. 30.';
  const full = 'Senior Opal Renfro spent a whole week on the mural by the gym, and the class will paint more.';
  const captions = [
    `${caption} (Photo courtesy of Dana Lee)`,
    `${caption} (Photo courtesy of Dana Lee.)`,
    `${full} (Photos by Dana Lee.)`,
    `${caption} (Courtesy of Dana Lee.)`,
  ];
  it.each(captions)('doesn’t flag a name in %s', (text) => expect(flags(`${first}\n${text}\nThey left.`)).toEqual([]));
  it.each(captions)('doesn’t count as the first time: %s', (text) => {
    expect(flags(`They paint.\n${text}\n${first}`)).toEqual([]);
    expect(flags(`They paint.\n${text}\n“Fun,” Renfro said. “Yes,” senior Opal Renfro said.`)).toEqual(['full-name-first: Renfro']);
  });
  it('covers ASB', () => {
    expect(flags('They left.\nASB paints a mural on Aug. 30. (Photo courtesy of Dana Lee.)')).toEqual([]);
  });
  it('counts a story paragraph before a photo credit', () => {
    const story = 'Senior Maya Brooks broke the school record at the meet on Friday, and her team won.\nPhoto by Dana Lee\n“Great,” Brooks said.';
    expect(flags(story)).toEqual([]);
    expect(flags(`${story} Then Maya Brooks left.`)).toEqual(['last-name-after: Maya Brooks']);
  });
  it.each([
    `${first}\nThen Opal Renfro left.\nPhoto by Dana Lee`, // a credit on the next line says nothing
    `${first}\nThen Opal Renfro left (photos are below).`,
    `${first}\nThen Opal Renfro left (Photography is next).`,
    `${first}\nThen Opal Renfro left.\nPhotos of it are online now, as they said.`,
  ])('still flags %s', (text) => expect(flags(text)).toEqual(['last-name-after: Opal Renfro']));
});
