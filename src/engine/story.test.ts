import { describe, expect, it } from 'vitest';
import { createContext } from './context';
import { check } from './engine';
import { buildStoryMap } from './story';
import { STORIES } from './fixtures/stories';

const EMPTY_STORY = buildStoryMap('');

const people = (text: string) => buildStoryMap(text).people.map((p) => p.full);
const named = (text: string) => buildStoryMap(text).named.map((s) => text.slice(s.start, s.end));
const both = (text: string) => ({ people: people(text), named: named(text) });
/** Every mention of every person, as "kind: text". */
const mentions = (text: string) =>
  buildStoryMap(text).people.flatMap((p) => p.mentions.map((m) => `${m.kind}: ${text.slice(m.start, m.end)}`));
const NEITHER = { people: [], named: [] };

describe('people and groups', () => {
  it('tells a junior from the Junior League', () => {
    const text = 'Junior Sam Ortega joined the Junior League. “It’s fun,” Ortega said. Sam Ortega also plays golf.';
    expect(both(text)).toEqual({ people: ['Sam Ortega'], named: ['Junior League'] });
    expect(mentions(text)).toEqual(['full: Sam Ortega', 'last: Ortega', 'full: Sam Ortega']);
    expect(buildStoryMap(text).people[0]).toMatchObject({ first: 'Sam', last: 'Ortega' });
  });
  it.each([
    ['Jordan Banks walked by.'],
    ['Jordan Banks walked by. Jordan Banks ran.'], // repeating is not evidence
    ['They saw coach Dorothy Day there.'], // a title, but a group word
    ['They met Maya Brooks, 17.'], // one weak kind
    ['They met Maya Brooks, senior Ana and Brooks.'], // the class year is Ana’s
    ['Sam walked by.'],
    ['Maya Brooks said no.'], // said alone is weak
    ['Head Coach Dana Lee smiled.'], // so is a capitalized title
    ['We met guard Sam Ortega there.'],
    ['Senior Maya Brooks, 17, wins again\nThey left.'], // headlines
    ['Is Senior Maya Brooks, 17, ready?\nThey left.'],
    ['Coach Ortega said no.'],
    ['Burlingame High School said no.'],
    ['San Mateo said no.'],
    ['The Freshman Parent Coalition argues.'],
    ['The game is Tuesday, Dec. 8, and they said so Saturday March said.'],
    ['We met the Junior Sam Ortega there.'], // both kinds
  ])('says nothing about %s', (text) => expect(both(text)).toEqual(NEITHER));
  it.each([
    ['We met senior Maya Brooks, 17, there.', 'Maya Brooks'],
    ['ASB President Maya Brooks said no.', 'Maya Brooks'],
    ['Head Coach Dana Lee said no.', 'Dana Lee'],
    ['They saw Dr. Dana Lee, 40, there.', 'Dana Lee'],
    ['We met editor-in-chief Ana Ruiz, 17, there.', 'Ana Ruiz'],
    ['Maya Brooks said no. “Ok,” Brooks said.', 'Maya Brooks'],
    ['We saw senior Grace Park, 17, there.', 'Grace Park'],
    ['Maya Brooks, 17, said no.', 'Maya Brooks'],
    ['Yesterday Maya Brooks, 17, said no.', 'Maya Brooks'],
    ['“No,” said Maya Brooks, 17.', 'Maya Brooks'],
    ['“No,” said sophomore Maya Brooks, 15.', 'Maya Brooks'],
    ['Maya Brooks, 17, ran. Then they met Brooks.', 'Maya Brooks'],
    ['Maya Brooks, a senior, ran. “We saw Brooks,” she said.', 'Maya Brooks'], // quoted counts
    ['Maya Brooks, a senior who runs, won. They met Brooks.', 'Maya Brooks'],
    ['On Tuesday Maya Brooks, 17, said no.', 'Maya Brooks'],
    ['We met coach John F. Brooks there. “Yes,” Brooks said.', 'John F. Brooks'],
    ['We met coach Sam Ortega Jr. there. “Yes,” Ortega said.', 'Sam Ortega'],
    ['Violinist Sam Ortega said so. We like junior Sam Ortega now.', 'Sam Ortega'],
  ])('finds the person in %s', (text, full) => expect(both(text)).toEqual({ people: [full], named: [] }));
  it('does not count a last name in a headline as evidence', () => {
    expect(people('Maya Brooks, 17, ran fast.\nFans cheer for Brooks\nThe end came.')).toEqual([]);
    expect(people('Maya Brooks, 17, ran fast.\nFans cheer for Brooks.\nThe end came.')).toEqual(['Maya Brooks']);
  });
  it.each([
    ['He went to the Teacher Maya Brooks Center.', 'Teacher Maya Brooks Center'],
    ['The Junior League met.', 'Junior League'],
    ['They joined the Blue Devils.', 'Blue Devils'],
    ['Senior Advanced Placement Society members met.', 'Senior Advanced Placement Society'],
    ['They watched “Coach Carter.”', 'Coach Carter'],
    ['He ran in Spirit Week today.', 'Spirit Week'],
  ])('finds the group in %s', (text, group) => expect(both(text)).toEqual({ people: [], named: [group] }));
  it('never makes a day or month part of a name', () => {
    expect(people('The coach Monday Sam said no. April Brooks Lee said no. Sam May said no.')).toEqual([]);
  });
});

describe('mentions', () => {
  it('needs a word-like last name mid-sentence before counting it at a sentence start', () => {
    const start = 'We met senior Maya Young, 17. Young students cheered.';
    expect(mentions(start)).toEqual(['full: Maya Young']);
    expect(mentions(`${start} “We won,” Young said.`)).toEqual(['full: Maya Young', 'last: Young', 'last: Young']);
    expect(mentions('We met senior Sam King, 17. King tides came.\nFans love King')).toEqual(['full: Sam King', 'last: King']);
  });
  it('skips a last name inside a place or another name', () => {
    const text = 'We saw senior Maya Brooks, 17, and junior Sam Ortega, 16, meet at Brooks Avenue near Ortega Field. They like Ortega’s Cafe and the Ortega family and “Big” Ortega. They like Ortega.';
    expect(mentions(text)).toEqual(['full: Maya Brooks', 'full: Sam Ortega', 'last: Ortega']);
    expect(buildStoryMap(text).personAt(text.indexOf('Brooks Avenue'))).toBeNull();
  });
  it.each([
    ['Ana de la Cruz', 'de la Cruz'],
    ['Kai O’Neil', 'O’Neil'],
    ["Kai O'Neil", "O'Neil"],
    ['Mei Lin-Park', 'Lin-Park'],
    ['Maya Brooks', 'Brooks'],
  ])('finds %s with its last name and possessive', (full, last) => {
    for (const s of ['’s', "'s"]) {
      const text = `We met senior ${full}${s} dog. “Yes,” ${full} said. They saw ${last}${s} cat and ${last} left.`;
      expect(buildStoryMap(text).people).toMatchObject([{ full, first: full.split(' ')[0], last }]);
      expect(mentions(text)).toEqual([`full: ${full}`, `full: ${full}`, `last: ${last}`, `last: ${last}`]);
    }
  });
  it('matches curly and straight apostrophes', () => {
    expect(mentions("We met senior Kai O’Neil, 17. They like O'Neil.")).toEqual(['full: Kai O’Neil', "last: O'Neil"]);
  });
  it('treats De la Cruz at a sentence start as the same last name', () => {
    expect(mentions('We met senior Ana de la Cruz, 17. De la Cruz said hi. We like de la Cruz. They saw Cruz.'))
      .toEqual(['full: Ana de la Cruz', 'last: De la Cruz', 'last: de la Cruz']);
    expect(mentions('We met senior Ana de la Cruz, 17. De la Cruz said hi.')).toEqual(['full: Ana de la Cruz', 'last: De la Cruz']);
    expect(mentions('We met senior Ana de la Cruz, 17. De la Cruz won.')).toEqual(['full: Ana de la Cruz']);
  });
  it('keeps siblings but no bare last name', () => {
    const text = 'Senior Maya Brooks and junior Ana Brooks ran. “Great,” Brooks said.';
    const map = buildStoryMap(text);
    expect(people(text)).toEqual(['Maya Brooks', 'Ana Brooks']);
    expect(mentions(text)).toEqual(['full: Maya Brooks', 'full: Ana Brooks']);
    expect(map.personAt(text.indexOf('Ana'))?.full).toBe('Ana Brooks');
    expect(map.personAt(text.lastIndexOf('Brooks'))).toBeNull();
  });
  it('doesn’t give a bare last name to one person when someone unclear may share it', () => {
    expect(mentions('They saw senior Maya Brooks, 17, met Ana Brooks. They like Brooks.')).toEqual(['full: Maya Brooks']);
    expect(mentions('They saw senior Maya Brooks, 17, met Ana Brooks \uFFFC. They like Brooks.')).toEqual(['full: Maya Brooks']);
    expect(mentions('Senior Sam Cruz, 17, met junior Ana de la Cruz, 16. They like Cruz.')).toContain('last: Cruz');
  });
  it('marks quoted and headline mentions', () => {
    const text = 'Maya Brooks wins\nSenior Maya Brooks ran. “I saw Brooks,” Brooks said.\nPhoto: Maya Brooks runs on Dec. 1.';
    expect(buildStoryMap(text).people[0].mentions.map(({ kind, quoted, headline }) => ({ kind, quoted, headline }))).toEqual([
      { kind: 'full', quoted: false, headline: true },
      { kind: 'full', quoted: false, headline: false },
      { kind: 'last', quoted: true, headline: false },
      { kind: 'last', quoted: false, headline: false },
      { kind: 'full', quoted: false, headline: true },
    ]);
  });
  it('calls a short unpunctuated line a headline, and a long one not', () => {
    const line = (words: number) => buildStoryMap(`We met Maya Brooks${' yes'.repeat(words - 4)}\nWe met senior Maya Brooks, 17, there.`).people[0].mentions[0].headline;
    expect(line(14)).toBe(true);
    expect(line(15)).toBe(false);
  });
  it.each([
    ['We met senior Sam Ortega\uFFFC there. They like Ortega.'],
    ['We met senior Sam Ortega \uFFFC there. They like Ortega.'],
    ['We met senior \uFFFCSam Ortega, 17, there. They like Ortega.'],
    ['We met senior \uFFFC Sam Ortega, 17, there. They like Ortega.'],
    ['They joined the Junior League \uFFFC today.'],
    ['Sam \uFFFC Ortega said no.'],
  ])('drops a name beside a gap: %s', (text) => expect(both(text)).toEqual(NEITHER));
  it('drops a last name beside a gap', () => {
    expect(mentions('We saw senior Sam Ortega, 17. They like Ortega \uFFFC.')).toEqual(['full: Sam Ortega']);
  });
});

describe('review round 1', () => {
  it.each([
    ['The Associated Press said no.'], ['The Washington Post said it.'],
    ['Students at Aragon High said the food is bad.'], ['A spokesperson for Apple Music said no.'],
    ['Hillsdale Mall said no.'], ['Girls Who Code said no.'],
    ['At Burlingame Maya Brooks said no.'],
    ['Burlingame will host Menlo Atherton on Friday.'], ['The Panthers host Sacred Heart.'],
    ['They like sophomore World History classes.'], ['He has freshman Physical Education class today.'],
    ['She wrote her senior Common App essay.'], ['They made student Google Classroom accounts.'],
    ['Students attended Senior Bake Sale and Student Art Show.'], ['They saw Senior Awards Ceremony there.'],
    ['They hiked Twin Peaks Trail.'], ['Seniors Got Talent is here.'], ['Do Students Need Sleep?'],
    ['In junior Spanish Literature class, she met Literature fans.'],
    ['From Apple Music, 17, we heard. For Apple Music said so.'],
  ])('lists nobody in %s', (text) => expect(people(text)).toEqual([]));
  it.each([['the Freshman Football team'], ['the Vice Principal'], ['the Head Coach'], ['the Senior Class'], ['the Junior Varsity'], ['the Athletic Director']])(
    '%s is no group', (phrase) => expect(both(`They met ${phrase} there.`)).toEqual(NEITHER));
  it.each([
    ['On Monday, Councilmember Dana Lee said no. Dana Lee said yes. “Ok,” Lee said.', ['full: Dana Lee', 'full: Dana Lee', 'last: Lee']],
    ['On Monday, Violinist Dana Lee said no. Dana Lee said yes. “Ok,” Lee said.', ['full: Dana Lee', 'full: Dana Lee', 'last: Lee']],
    ['They met Violinist Dana Lee. We like junior Dana Lee, 16.', ['full: Dana Lee', 'full: Dana Lee']],
    ['Junior Maria Garcia Lopez ran. “Yes,” Garcia Lopez said.', ['full: Maria Garcia Lopez', 'last: Garcia Lopez']],
    ['Senior Maya R. Brooks ran. Maya Brooks said no. “Yes,” Brooks said.', ['full: Maya R. Brooks', 'full: Maya Brooks', 'last: Brooks']],
    ['We met senior Maya Rose Brooks, 17. We met senior Maya Brooks, 17. They like Brooks.', []],
    ['Maria Garcia Lopez, 17, ran. “Yes,” Garcia Lopez said.', []], // which is the full name?
    ['We met senior Maria Ana Ruiz, 17, and junior Ana Ruiz, 16.', []],
    ['We met senior Maria Garcia Lopez, 17. They like Garcia Lopez and Lopez.', []],
  ])('never makes one person two: %s', (text, expected) => {
    expect(mentions(text)).toEqual(expected);
    expect(people(text).length).toBeLessThanOrEqual(1);
  });
  it('keeps both words of a two-word last name', () => {
    expect(buildStoryMap('Junior Maria Garcia Lopez ran. “Yes,” Garcia Lopez said.').people[0]).toMatchObject({ first: 'Maria', last: 'Garcia Lopez' });
  });
  it.each([
    ['Coach Ortega praised the team. “We won,” Ortega said. Later, junior Sam Ortega, 16, scored.', ['full: Sam Ortega']],
    ['Mr. Brooks teaches math. “I like it,” Brooks said. He met senior Maya Brooks, 17, later.', ['full: Maya Brooks']],
    ['Ms. Brooks teaches math. “I like it,” Brooks said. He met senior Maya Brooks, 17, later.', ['full: Maya Brooks']],
    ['We met junior Sam Ortega, 16. They like Ortega. Then coach Ortega left. They like Ortega.', ['full: Sam Ortega', 'last: Ortega']],
    ['We saw coach Sam Ortega, 40. Coach Ortega smiled.', ['full: Sam Ortega', 'last: Ortega']],
    ['We met coach Sam Ortega, 40. When Ortega ran, they left. After Ortega won, they cheered.', ['full: Sam Ortega', 'last: Ortega', 'last: Ortega']],
    ['We met coach Sam Ortega, 40. When Coach Ortega ran, they left.', ['full: Sam Ortega', 'last: Ortega']],
    ['coach Sam Ortega, 40, spoke. Coach Ortega smiled.', ['full: Sam Ortega', 'last: Ortega']],
    ['Seniors Maya and Ana Brooks ran. Senior Ana Brooks won. “Great,” Brooks said.', ['full: Ana Brooks', 'full: Ana Brooks']],
    ['We saw senior Maya Brooks. “Up” Brooks fans sang. “Yes!” Brooks said. They like Brooks.', ['full: Maya Brooks', 'last: Brooks', 'last: Brooks']],
  ])('gives a last name only to its person: %s', (text, expected) => expect(mentions(text)).toEqual(expected));
  it.each([
    ['Martin Luther King Jr. Day'], ['Dr. Martin Luther King Jr. Middle School'],
  ])('finds no full name inside %s', (phrase) => {
    const text = `They like ${phrase} now. We read about senior Martin Luther King, 17, there.`;
    expect(mentions(text)).toEqual(['full: Martin Luther King']);
    expect(buildStoryMap(text).personAt(text.indexOf('Martin'))).toBeNull();
  });
});

describe('review round 2', () => {
  it.each([
    ['She has freshman Physical Education grades. Physical Education grades fell.'],
    ['He led a senior Common App workshop. Common App workshops help.'],
    ['They read junior Spanish Literature textbooks. Spanish Literature textbooks cost more.'],
    ['They planned the sophomore Homecoming Dance. The Homecoming Dance is Friday.'],
    ['He joined the freshman Girls Basketball roster. Girls Basketball starts soon.'],
    ['We read sophomore World Geography maps. World Geography maps help.'],
    ['We met senior Maya Brooks there.'], // one kind
    ['Coach Dana Lee smiled. Coach Dana Lee ran.'], // the same kind twice
    ['“No,” said Maya Brooks. Maya Brooks said so.'],
    ['We saw junior Winter Dance, 17, there.'],
    ['We saw junior Maya Stadium, 17, there.'],
    ['We saw Junior Grace Park, 17, there.'], // only a lowercase role lifts Park
    ['Near Apple Music, 17, they sat near Apple Music. Around Apple Music said so.'],
    ['We sat near Apple Music, 17. Apple Music said so.'],
    ['We sat around Apple Music, 17. Apple Music said so.'],
  ])('lists nobody in %s', (text) => expect(people(text)).toEqual([]));
  it.each(['Grace Park', 'Grace Hall', 'Maya Lane', 'Ana Church'])('lets a surname stand: %s', (full) => {
    expect(people(`We saw senior ${full}, 17, there.`)).toEqual([full]);
    expect(people(`We saw senior ${full} there. “Yes,” ${full.split(' ')[1]} said.`)).toEqual([full]);
    expect(people(`${full}, 17, said no.`)).toEqual([]);
  });
  it.each([
    ['Mrs. Ortega left. They like Mr. Sam Ortega, 40. “Good,” Ortega said.', ['full: Sam Ortega']],
    ['Ms. Ortega left. They like Mrs. Ana Ortega, 40. “Good,” Ortega said.', ['full: Ana Ortega']],
    ['They like Mr. Sam Ortega, 40. Then Mr. Ortega left. “Good,” Ortega said.', ['full: Sam Ortega', 'last: Ortega', 'last: Ortega']],
    ['They like coaches Sam Ortega, 40, and Ana Ruiz. Then Coach Ortega left.', ['full: Sam Ortega', 'last: Ortega']],
  ])('keeps titles apart: %s', (text, expected) => expect(mentions(text)).toEqual(expected));
  it.each([
    'Senior Arts Festival', 'Junior Olympics Festival', 'Junior Classical League', 'Teacher Ann Bellamy Fund', 'Junior Thespian Society', 'Senior Honor Society',
  ])('names the whole %s', (phrase) => {
    expect(both(`The ${phrase} met Friday.`)).toEqual({ people: [], named: [phrase] });
    expect(both(`They saw the ${phrase} there.`)).toEqual({ people: [], named: [phrase] });
  });
  it.each(['Society', 'Fund', 'Association', 'Foundation', 'Award', 'Scholarship'])('%s ends a group', (word) =>
    expect(named(`They saw Harriet Lowell ${word} there.`)).toEqual([`Harriet Lowell ${word}`]));
  it.each([
    ['He joined the Burlingame Drama Club. Drama Club members cheered.', 'Burlingame Drama Club'],
    ['He joined the Burlingame Drama Crew. Drama Crew members cheered.', 'Burlingame Drama Crew'],
  ])('keeps a group with a shorter name: %s', (text, first) => expect(named(text)[0]).toBe(first));
});

describe('clearly human', () => {
  it.each([
    ['She uses student Google Classroom logins. Teachers use Classroom daily. Google Classroom is down.'],
    ['The sophomore World History curriculum changed. She finds History hard.'],
    ['They beat Menlo Atherton, 65, on Friday. They fear Atherton.'],
    ['They saw the win over Menlo Atherton, 65. They fear Atherton.'],
    ['Aragon, 70, Menlo Atherton, 65, was close. They fear Atherton.'],
    ['Menlo Atherton, 65, Aragon, 60, was close. They fear Atherton.'],
    ['Menlo Atherton, 65, beat them. They fear Atherton.'],
    ['Maya Brooks, 12, ran. They met Brooks.'], // too young
    ['Maya Brooks, 100, ran. They met Brooks.'],
    ['Menlo Atherton, a junior varsity team, ran. They fear Atherton.'],
    ['We met senior Maya Brooks. They like Brooks.'],
    ['Maya Brooks ran. “Ok,” Brooks said.'], // one mention, one kind
    ['Maya Brooks ran. “Ok,” Brooks said. “Yes,” Brooks said.'],
    ['Maya Brooks ran. People at Brooks said no. They like Brooks.'],
    ['They met senior Nora Wilde. Many love reading Wilde, said a teacher.'],
    ['Many love the junior Nora Wilde, said senior Ana Ruiz.'],
    ['They read Nora Wilde, 17, said senior Ana Ruiz.'],
    ['They met senior Nora French. “Fun,” said French teacher Ana Ruiz.'],
    ['Student World Teachers ran. Teachers said no.'], // a sentence start says nothing
  ])('lists nobody in %s', (text) => expect(people(text)).toEqual([]));
  it.each([
    ['Senior Maya Brooks ran. “Great,” Brooks said.'],
    ['Senior Maya Brooks ran. “Great!” Brooks said.'],
    ['Senior Maya Brooks ran. “Great,” said Brooks.'],
    ['“Great,” Brooks said. Then senior Maya Brooks ran.'],
    ['Senior Maya Brooks’s project won. “Great,” Brooks said.'],
    ['Maya Brooks, 13, ran. They met Brooks.'],
    ['Maya Brooks, 99, ran. They met Brooks.'],
    ['Maya Brooks ran. “Ok,” Brooks said. They like Brooks.'], // two mentions
  ])('finds the person in %s', (text) => expect(people(text)).toEqual(['Maya Brooks']));
  it.each([
    ['“It’s low pressure,” said sophomore Eli O’Hara. Eli O’Hara now goes twice a week.', 'Eli O’Hara'],
    ['“It’s the biggest cast,” director Grant Ito explained. Grant Ito will bring the cake.', 'Grant Ito'],
    ['“It’s the biggest cast,” drama teacher Grant Ito added. They thanked Ito.', 'Grant Ito'],
  ])('hears a speaker after a quote in %s', (text, who) => expect(people(text)).toEqual([who]));
  it('counts a sentence-start last name right before said, once the person is known', () => {
    const text = 'The center opened Monday.\nYoung said the idea came from a survey.\n“We built it,” librarian Denise Young said.\nYoung hopes to add tutors.';
    expect(mentions(text)).toEqual(['last: Young', 'full: Denise Young']);
  });
  it.each([
    ['“It’s big,” the Drama Club explained. The Drama Club meets Monday.'],
    ['Many love the junior Nora Wilde, said senior Ana Ruiz, and Wilde knows it.'],
    ['“Fun,” said French teacher Ana Ruiz.'],
  ])('still lists nobody in %s', (text) => expect(people(text)).toEqual([]));
  it('treats a byline as a headline', () => {
    const line = (first: string) => buildStoryMap(`${first}\nSenior Maya Brooks said no. They like Brooks.`).people[0].mentions[0].headline;
    expect(line('By Maya Brooks.')).toBe(true);
    expect(line('By Maya Brooks, staff writer.')).toBe(true);
    expect(line('By Maya Brooks and Sam Ortega')).toBe(true);
    expect(line('By luck, Maya Brooks ran.')).toBe(false);
  });
});

describe('lookups', () => {
  const text = 'We saw junior Sam Ortega, 16, join the Junior League.';
  const map = buildStoryMap(text);
  it('finds the person at an offset', () => {
    const at = text.indexOf('Sam');
    expect(map.personAt(at)?.full).toBe('Sam Ortega');
    expect(map.personAt(at + 9)?.full).toBe('Sam Ortega');
    expect(map.personAt(at + 10)).toBeNull();
    expect(map.personAt(0)).toBeNull();
  });
  it('knows any range inside a group', () => {
    const at = text.indexOf('Junior League');
    expect([[0, 13], [0, 6], [3, 9], [7, 13]].map(([s, e]) => map.namedAt(at + s, at + e))).toEqual([true, true, true, true]);
    expect(map.namedAt(at - 1, at + 6)).toBe(false);
    expect(map.namedAt(at, at + 14)).toBe(false);
  });
  it('answers nothing for the empty story', () => {
    expect(EMPTY_STORY.personAt(0)).toBeNull();
    expect(EMPTY_STORY.namedAt(0, 0)).toBe(false);
    expect(EMPTY_STORY.people).toEqual([]);
    expect(EMPTY_STORY.named).toEqual([]);
  });
});

describe('context', () => {
  it('builds the map from its own text by default', () => {
    const ctx = createContext('We met senior Maya Brooks, 17.');
    expect(ctx.story.people[0].full).toBe('Maya Brooks');
    expect(ctx).toMatchObject({ storyOffset: 0, names: true });
  });
  it('takes a map, an offset and names off', () => {
    const story = buildStoryMap('Maya Brooks said no.');
    expect(createContext('no.', { story, storyOffset: 17, names: false })).toMatchObject({ story, storyOffset: 17, names: false });
    expect(check('Bring it at 3:00 PM.', { story: EMPTY_STORY, names: false })).toEqual(check('Bring it at 3:00 PM.'));
  });
});

describe('speed', () => {
  it('reads 2,000 words in under 50 ms', () => {
    const words = STORIES.map((s) => s.text).join('\n').repeat(3).split(/(?<=\s)/);
    const text = words.slice(0, 2000).join('');
    expect(text.trim().split(/\s+/)).toHaveLength(2000);
    let best = Infinity;
    for (let i = 0; i < 5; i++) {
      const from = performance.now();
      buildStoryMap(text);
      best = Math.min(best, performance.now() - from);
    }
    expect(best).toBeLessThan(50);
  });
});
