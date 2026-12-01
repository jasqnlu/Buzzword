import { describe, expect, it } from 'vitest';
import { createContext } from './context';
import { check } from './engine';
import { buildStoryMap, EMPTY_STORY } from './story';
import { STORIES } from './fixtures/stories';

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
    ['Coach Ortega said no.'],
    ['Senior Advanced Placement Society members met.'],
    ['Burlingame High School said no.'],
    ['San Mateo said no.'],
    ['The Freshman Parent Coalition argues.'],
    ['The game is Tuesday, Dec. 8, and they said so Saturday March said.'],
    ['We met the Junior Sam Ortega there.'], // both kinds
  ])('says nothing about %s', (text) => expect(both(text)).toEqual(NEITHER));
  it.each([
    ['We met senior Maya Brooks there.', 'Maya Brooks'],
    ['We met ASB President Maya Brooks there.', 'Maya Brooks'],
    ['Head Coach Dana Lee smiled.', 'Dana Lee'],
    ['We met Dr. Dana Lee there.', 'Dana Lee'],
    ['We met editor-in-chief Ana Ruiz there.', 'Ana Ruiz'],
    ['Maya Brooks said no.', 'Maya Brooks'],
    ['Maya Brooks, 17, said no.', 'Maya Brooks'],
    ['Yesterday Maya Brooks said no.', 'Maya Brooks'],
    ['“No,” said Maya Brooks.', 'Maya Brooks'],
    ['“No,” said sophomore Maya Brooks.', 'Maya Brooks'],
    ['Maya Brooks, 17, ran. Then they met Brooks.', 'Maya Brooks'],
    ['Maya Brooks, a senior, ran. “We saw Brooks,” she said.', 'Maya Brooks'], // quoted counts
    ['Maya Brooks, a senior who runs, won. They met Brooks.', 'Maya Brooks'],
    ['On Tuesday Maya Brooks said no.', 'Maya Brooks'],
    ['We met coach John F. Brooks there.', 'John F. Brooks'],
    ['We met coach Sam Ortega Jr. there.', 'Sam Ortega'],
    ['Violinist Sam Ortega said so. We like junior Sam Ortega now.', 'Sam Ortega'],
  ])('finds the person in %s', (text, full) => expect(both(text)).toEqual({ people: [full], named: [] }));
  it('does not count a last name in a headline as evidence', () => {
    expect(people('Maya Brooks, 17, ran fast.\nFans cheer for Brooks\nThe end came.')).toEqual([]);
    expect(people('Maya Brooks, 17, ran fast.\nFans cheer for Brooks.\nThe end came.')).toEqual(['Maya Brooks']);
  });
  it.each([
    ['He went to the Teacher Maya Brooks Center.', 'Teacher Maya Brooks Center'],
    ['The Junior League met.', 'Junior League'],
    ['They joined the Junior Devils.', 'Junior Devils'],
    ['They watched “Coach Carter.”', 'Coach Carter'],
    ['He ran in Spirit Week today.', 'Spirit Week'],
  ])('finds the group in %s', (text, group) => expect(both(text)).toEqual({ people: [], named: [group] }));
  it('never makes a day or month part of a name', () => {
    expect(people('The coach Monday Sam said no. April Brooks Lee said no. Sam May said no.')).toEqual([]);
  });
});

describe('mentions', () => {
  it('needs a word-like last name mid-sentence before counting it at a sentence start', () => {
    const start = 'We met senior Maya Young. Young students cheered.';
    expect(mentions(start)).toEqual(['full: Maya Young']);
    expect(mentions(`${start} “We won,” Young said.`)).toEqual(['full: Maya Young', 'last: Young', 'last: Young']);
    expect(mentions('We met senior Sam King. King tides came.\nFans love King')).toEqual(['full: Sam King', 'last: King']);
  });
  it('skips a last name inside a place or another name', () => {
    const text = 'Senior Maya Brooks and junior Sam Ortega met at Brooks Avenue near Ortega Field. They like Coach Ortega and Mr. Ortega and Ortega’s Cafe and the Ortega family. They like Ortega.';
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
      const text = `We met senior ${full}${s} dog. They saw ${last}${s} cat and ${last} left.`;
      expect(buildStoryMap(text).people).toMatchObject([{ full, first: full.split(' ')[0], last }]);
      expect(mentions(text)).toEqual([`full: ${full}`, `last: ${last}`, `last: ${last}`]);
    }
  });
  it('matches curly and straight apostrophes', () => {
    expect(mentions("We met senior Kai O’Neil. They like O'Neil.")).toEqual(['full: Kai O’Neil', "last: O'Neil"]);
  });
  it('treats De la Cruz at a sentence start as the same last name', () => {
    expect(mentions('We met senior Ana de la Cruz. De la Cruz said hi. We like de la Cruz. They saw Cruz.'))
      .toEqual(['full: Ana de la Cruz', 'last: De la Cruz', 'last: de la Cruz']);
    expect(mentions('We met senior Ana de la Cruz. De la Cruz said hi.')).toEqual(['full: Ana de la Cruz']);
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
    expect(mentions('Senior Maya Brooks met Ana Brooks. They like Brooks.')).toEqual(['full: Maya Brooks']);
    expect(mentions('Senior Maya Brooks met Ana Brooks \uFFFC. They like Brooks.')).toEqual(['full: Maya Brooks']);
    expect(mentions('Senior Sam Cruz met junior Ana de la Cruz. They like Cruz.')).toContain('last: Cruz');
  });
  it('marks quoted and headline mentions', () => {
    const text = 'Maya Brooks wins\nSenior Maya Brooks ran. “I saw Brooks,” he said.\nPhoto: Maya Brooks runs on Dec. 1.';
    expect(buildStoryMap(text).people[0].mentions.map(({ kind, quoted, headline }) => ({ kind, quoted, headline }))).toEqual([
      { kind: 'full', quoted: false, headline: true },
      { kind: 'full', quoted: false, headline: false },
      { kind: 'last', quoted: true, headline: false },
      { kind: 'full', quoted: false, headline: true },
    ]);
  });
  it('calls a short unpunctuated line a headline, and a long one not', () => {
    const line = (words: number) => buildStoryMap(`We met senior Maya Brooks${' yes'.repeat(words - 5)}`).people[0].mentions[0].headline;
    expect(line(14)).toBe(true);
    expect(line(15)).toBe(false);
  });
  it.each([
    ['We met senior Sam Ortega\uFFFC there.'],
    ['We met senior Sam Ortega \uFFFC there.'],
    ['We met senior \uFFFCSam Ortega there.'],
    ['We met senior \uFFFC Sam Ortega there.'],
    ['They joined the Junior League \uFFFC today.'],
    ['Sam \uFFFC Ortega said no.'],
  ])('drops a name beside a gap: %s', (text) => expect(both(text)).toEqual(NEITHER));
  it('drops a last name beside a gap', () => {
    expect(mentions('Senior Sam Ortega ran. They like Ortega \uFFFC.')).toEqual(['full: Sam Ortega']);
  });
});

describe('lookups', () => {
  const text = 'Junior Sam Ortega joined the Junior League.';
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
    const ctx = createContext('Maya Brooks said no.');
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
