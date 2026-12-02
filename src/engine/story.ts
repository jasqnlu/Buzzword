// Reads the whole story once and lists its people and named groups. When the evidence is mixed
// or missing, it says nothing. Kept in memory for one check: never saved, sent or logged.

import { inTitle } from './certainty';
import {
  AGE_OR_YEAR, ARTICLE, BEFORE_SCORE, BYLINE, CALENDAR, CAPTION, CREDIT_INSIDE, GROUP_LAST, MONTH_NAME, NAME_AFTER_SUFFIX, NEXT_SCORE, NOT_FIRST_NAME, NOT_LAST_NAME, PARTICLES,
  PREPOSITION, SAID, SAID_OTHER, SPEECH_AFTER, STARTERS, SUFFIX, SURNAMES, THING_AFTER, TITLE_PART, isRole, roleName, saidBy,
} from './story-words';
import { textHelpers } from './text';

export interface Mention { start: number; end: number; kind: 'full' | 'last'; quoted: boolean; headline: boolean }
export interface Person {
  full: string; first: string; last: string; mentions: Mention[];
  /** Someone else has this last name, or might. */
  shared: boolean;
}
export interface StoryMap {
  text: string;
  people: Person[];
  /** Groups, events and titles of works. */
  named: Array<{ start: number; end: number }>;
  /** Last names two or more people have, and where each stands alone. */
  families: Array<{ last: string; people: Person[]; mentions: Mention[] }>;
  /** The person mentioned at this offset. Null for a last name two people share. */
  personAt(offset: number): Person | null;
  /** Is this whole range inside a named group? */
  namedAt(start: number, end: number): boolean;
}

interface Token { word: string; norm: string; start: number; end: number; cap: boolean; possessive: boolean; next: number }
interface Candidate { from: number; to: number; core: number; start: number; end: number; key: string; group: boolean; strong: boolean }

export function buildStoryMap(text: string): StoryMap {
  const ctx = textHelpers(text);
  const tokens = tokenize(text);
  const lines = findLines(text);
  const lineAt = (offset: number) => {
    let low = 0, high = lines.length - 1;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (offset <= lines[mid].end) high = mid;
      else low = mid + 1;
    }
    return lines[low];
  };
  const spaced = (a: number, b: number) => /^[ \u00a0]+$/.test(text.slice(a, b));
  /** Is token i right after the one before, with only a space (or a title's period) between? */
  const joined = (i: number): boolean => {
    const a = tokens[i - 1], b = tokens[i];
    if (!a || !b) return false;
    return spaced(a.next, b.start) || (text[a.next] === '.' && spaced(a.next + 1, b.start) && !ctx.isSentenceStart(b.start));
  };
  const touchesGap = (start: number, end: number) => /\uFFFC[ \u00a0]?$/.test(text.slice(Math.max(0, start - 2), start)) || /^[ \u00a0]?\uFFFC/.test(text.slice(end, end + 2));
  const isStarter = (t: Token) => /^(?:The|I)$/.test(t.word) || (STARTERS.has(t.word.toLowerCase()) && ctx.isSentenceStart(t.start));
  const inName = (t: Token) => t.cap && !CALENDAR.test(t.word) && !SUFFIX.test(t.word) && !isStarter(t) && !/['’](?:m|ve|re|ll|d|t)$/.test(t.word);
  const keyOf = (from: number, to: number) => tokens.slice(from, to + 1).map((t) => t.norm).join(' ');
  /** A name's key, without a middle initial. */
  const nameKey = (from: number, to: number) =>
    tokens.slice(from, to + 1).filter((t, i) => i === 0 || i === to - from || t.word.length > 1).map((t) => t.norm).join(' ');
  /** The job, title or class year right before token i. */
  const roleBefore = (i: number) => (joined(i) && !tokens[i - 1].possessive && isRole(tokens[i - 1].word) ? tokens[i - 1].word : null);
  const caps = (from: number, to: number) => tokens.slice(from, to + 1).filter((t) => t.cap).length;

  // Every run of capitalized words, with small words like "de la" inside.
  const candidates: Candidate[] = [];
  const unclear: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    if (!inName(tokens[i])) continue;
    const from = i;
    let to = i;
    while (!tokens[to].possessive) {
      let n = to + 1;
      while (joined(n) && PARTICLES.has(tokens[n].word)) n++;
      if (!joined(n) || !inName(tokens[n])) break;
      to = n;
    }
    i = to;
    const { start } = tokens[from], { end, next } = tokens[to];
    if (touchesGap(start, end) || touchesGap(start, next) || (joined(from) && MONTH_NAME.test(tokens[from - 1].word)) || NAME_AFTER_SUFFIX.test(text.slice(next, next + 12))) {
      unclear.push(keyOf(from, to));
      continue;
    }
    let core = from;
    for (let j = from; j <= to; j++) if (isRole(tokens[j].word)) core = j + 1;
    if (core <= to && tokens[core].word.length === 1 && text[tokens[core].next] === '.') core++;
    const isCore = core <= to && inRange(caps(core, to));
    if (!isCore && !inRange(caps(from, to))) continue;
    candidates.push({ from, to, core: isCore ? core : -1, start, end, key: isCore ? nameKey(core, to) : keyOf(from, to), group: false, strong: false });
  }

  for (const c of candidates) {
    const before = joined(c.from) ? tokens[c.from - 1] : null;
    const [firstWord, lastWord] = [tokens[c.from].word, tokens[c.to].word];
    const the = before?.word.toLowerCase() === 'the' && !ctx.isSentenceStart(before.start);
    const title = isRole(firstWord) || TITLE_PART.test(firstWord) || isRole(lastWord);
    c.group = GROUP_LAST.test(lastWord) || (the && !title) || inTitle(ctx, c.start, c.end);
    c.strong = /^the$/i.test(before?.word ?? '') && GROUP_LAST.test(lastWord);
  }

  const byKey = new Map<string, Candidate[]>();
  for (const c of candidates) add(byKey, c.key, c);
  /** Words in the last name, for "Maria Garcia Lopez" when the story also says "Garcia Lopez". */
  const twoWordLast = new Map<string, number>();
  const byWord = new Map<string, number[]>();
  tokens.forEach((t, i) => add(byWord, t.norm, i));
  const lastFrom = (c: Candidate) => {
    if (twoWordLast.has(c.key)) return c.to - twoWordLast.get(c.key)! + 1;
    for (let i = c.core + 1; i < c.to; i++) if (PARTICLES.has(tokens[i].norm)) return i;
    return c.to;
  };
  /** Each place this last name stands alone, or after a title. */
  const alone = new Map<string, Alone[]>();
  const aloneAt = (last: string) => {
    const known = alone.get(last);
    if (known) return known;
    const words = last.split(' ');
    const found = (byWord.get(words[0]) ?? []).flatMap((from) => {
      const to = from + words.length - 1;
      if (to >= tokens.length || keyOf(from, to) !== last) return [];
      for (let i = from + 1; i <= to; i++) if (!joined(i) || tokens[i - 1].possessive) return [];
      const before = joined(from) ? tokens[from - 1] : null;
      const title = roleBefore(from);
      if (before && (PARTICLES.has(before.word) || ARTICLE.test(before.word) || (before.cap && !title && !isStarter(before)))) return [];
      if (joined(to + 1) && tokens[to + 1].cap) return [];
      const { start } = tokens[from], { end } = tokens[to];
      if (touchesGap(start, end) || touchesGap(start, tokens[to].next)) return [];
      if (/[^,.!?][”"][ \u00a0]$/.test(text.slice(Math.max(0, start - 3), start))) return []; // “Up” Brooks
      const quoteBefore = /[”"][ \u00a0]$/.test(text.slice(Math.max(0, start - 2), start));
      const said = !PREPOSITION.test(before?.word ?? '') && saidBy(text, start, end);
      const sentence = ctx.isSentenceStart(start) && !(said && quoteBefore); // “Yes!” Brooks said
      return [{ start, end, before: before?.word, title: title && roleName(title), sentence, said, headline: lineAt(start).headline }];
    });
    alone.set(last, found);
    return found;
  };

  const titlesOf = (all: Candidate[]) => new Set(all.map((c) => roleBefore(c.core)).map((t) => t && roleName(t)));
  /** The bare last names that can be this person's. Another title means another person, from there on. */
  const uses = (key: string): Alone[] => {
    const all = byKey.get(key)!;
    const titles = titlesOf(all);
    const found = aloneAt(keyOf(lastFrom(all[0]), all[0].to));
    const other = found.find((a) => a.title && !titles.has(a.title))?.start ?? Infinity;
    return found.filter((a) => (a.title ? titles.has(a.title) : a.start < other) && a.before !== tokens[all[0].core].word);
  };

  // One person can look like two: "Violinist Dana Lee" and "Dana Lee", or "Maria Garcia Lopez" and "Garcia Lopez".
  for (const [long, all] of [...byKey]) {
    const c = all[0];
    const words = long.split(' ');
    for (let n = 1; c.core >= 0 && n < words.length - 1; n++) {
      const short = words.slice(n).join(' ');
      const shorts = byKey.get(short);
      if (!shorts || shorts[0].core < 0) continue;
      if ([...all, ...shorts].some((x) => x.group)) break;
      const roles = [all, shorts].map((x) => x.some((y) => roleBefore(y.core)));
      const bare = aloneAt(words[words.length - 1]).length > 0;
      if (PARTICLES.has(words[n]) || (roles[0] && !roles[1] && !bare)) {
        if (!PARTICLES.has(words[n])) twoWordLast.set(long, words.length - n);
        byKey.delete(short);
      } else if (!roles[0] && (roles[1] || bare)) {
        for (const x of all) { x.core = coreEndingWith(x, short); x.key = short; shorts.push(x); }
        shorts.sort((a, b) => a.start - b.start);
        byKey.delete(long);
      } else { // can't tell
        byKey.delete(long);
        byKey.delete(short);
        unclear.push(long, short);
      }
      break;
    }
  }
  function coreEndingWith(c: Candidate, key: string): number {
    let i = c.core;
    while (nameKey(i, c.to) !== key) i++;
    return i;
  }

  const canBe = (c: Candidate): boolean => {
    if (c.core < 0 || c.strong || lineAt(c.start).noEvidence) return false;
    const surname = !!roleBefore(c.core) && !tokens[c.core - 1].cap && SURNAMES.has(tokens[c.to].word);
    return couldBePerson(tokens.slice(c.core, c.to + 1), surname);
  };
  /** “…,” said sophomore Eli O’Hara, or “…,” director Grant Ito explained. */
  const speaksAfterQuote = (start: number, after: string): boolean => {
    const lead = text.slice(Math.max(0, start - 60), start);
    if (/[”"][ \u00a0](?:said|says)[ \u00a0](?:\p{Ll}[\p{Ll}’'-]*[ \u00a0]){0,3}$/u.test(lead)) return true;
    return /[,?!—–-][”"][ \u00a0](?:\p{Ll}[\p{Ll}’'-]*[ \u00a0]){0,3}$/u.test(lead) && SPEECH_AFTER.test(after);
  };
  /** The kinds of person evidence at one place. A person needs two different kinds. */
  const evidence = (c: Candidate): string[] => {
    if (!canBe(c)) return [];
    const before = joined(c.from) ? tokens[c.from - 1].word : '';
    const { next, possessive } = tokens[c.to];
    const after = text.slice(next, next + 60);
    const kinds: string[] = [];
    if (roleBefore(c.core) && (possessive || !THING_AFTER.test(after))) kinds.push('role');
    if (!ARTICLE.test(before) && !PREPOSITION.test(before)) {
      const aside = AGE_OR_YEAR.exec(after)?.[0] ?? '';
      const rest = after.slice(aside.length);
      const score = /\d/.test(aside) && (BEFORE_SCORE.test(sentenceBefore(c.start)) || NEXT_SCORE.test(rest));
      const said = !possessive && (SAID.test(rest) || (aside !== '' && SAID.test(rest.replace(/^,/, '')) && !SAID_OTHER.test(rest)));
      if (aside && !possessive && !score) kinds.push('aside');
      if (said || speaksAfterQuote(c.start, after)) kinds.push('said');
    }
    return kinds;
  };
  function sentenceBefore(at: number): string {
    return text.slice(Math.max(0, at - 200), at).split(/(?<!\bvs?)[.!?][”"’)]*\s|\n/).pop()!;
  }
  // Both kinds of evidence, or neither: say nothing.
  const named: StoryMap['named'] = [];
  const people: Person[] = [];
  const known: Array<{ person: Person; key: string; last: string }> = [];
  for (const [key, all] of byKey) {
    const kinds = new Set(all.flatMap(evidence));
    const bare = all.some(canBe) ? uses(key).filter((a) => !a.sentence && !a.headline) : [];
    // One “Brooks said” isn't two kinds.
    const saidAlone = !kinds.has('said') && bare.some((a) => a.said);
    if (bare.some((a) => a.start > all[0].end && !(saidAlone && a.said))) kinds.add('later');
    if (saidAlone) kinds.add('said');
    // A class, a school and an app can have a job word or be shortened, but they don't talk or have an age.
    const human = kinds.has('said') || kinds.has('aside');
    const isPerson = kinds.size > 0;
    const isGroup = all.some((c) => c.group);
    for (const c of all) if (c.strong || (isGroup && !isPerson)) named.push({ start: c.start, end: c.end });
    const c = all[0];
    if (c.core < 0) continue;
    if (isGroup || kinds.size < 2 || !human) {
      if (!isGroup || isPerson) unclear.push(key);
      continue;
    }
    const sameEnds = (k: string) => k !== key && k.split(' ')[0] === key.split(' ')[0] && k.endsWith(` ${key.split(' ').pop()}`);
    if ([...byKey.keys()].some(sameEnds)) { // Maya Rose Brooks and Maya Brooks
      unclear.push(key);
      continue;
    }
    const at = tokens[c.core].start;
    const person: Person = { full: text.slice(at, c.end), first: tokens[c.core].word, last: text.slice(tokens[lastFrom(c)].start, c.end), mentions: [], shared: false };
    person.mentions = all.map((x) => mention(tokens[x.core].start, x.end, 'full'));
    people.push(person);
    known.push({ person, key, last: keyOf(lastFrom(c), c.to) });
  }
  /** "Maya and Ana Brooks": a first name that shares this last name. */
  function siblings(all: Candidate[]): boolean {
    return all.some((c) => {
      const i = c.from - 2;
      if (i < 0 || !joined(c.from) || !joined(i + 1) || !/^(?:and|or)$/.test(tokens[i + 1].word) || !inName(tokens[i])) return false;
      const full = joined(i) && (inName(tokens[i - 1]) || PARTICLES.has(tokens[i - 1].word)) && !roleBefore(i);
      return !full && !known.some((k) => k.last === tokens[i].norm);
    });
  }
  function mention(start: number, end: number, kind: Mention['kind']): Mention {
    return { start, end, kind, quoted: ctx.inQuote(start), headline: lineAt(start).quiet };
  }

  const families: StoryMap['families'] = [];
  for (const { person, key, last } of known) {
    // Shared, or might be: leave the bare last name to nobody.
    const family = known.filter((k) => k.last === last);
    if (family[0].key === key && family.length > 1) {
      const found = family.map((k) => uses(k.key).map((a) => a.start));
      const all = aloneAt(last).filter((a) => found.every((f) => f.includes(a.start)));
      families.push({ last: person.last, people: family.map((k) => k.person), mentions: all.map((a) => mention(a.start, a.end, 'last')) });
    }
    const titles = titlesOf(byKey.get(key)!);
    const titled = aloneAt(last).some((a) => a.title && !titles.has(a.title));
    const alone = family.length === 1 && !unclear.some((u) => u.endsWith(` ${last}`) && u !== key && !u.endsWith(` ${key}`)) && !siblings(byKey.get(key)!);
    person.shared = !alone || titled || known.some((k) => k.person.first === person.last);
    if (!alone) continue;
    const found = uses(key);
    const mid = found.some((a) => !a.sentence && !a.headline);
    // "Young said" can only be a name, even when Young starts the sentence.
    for (const a of found) if (!a.sentence || mid || a.said) person.mentions.push(mention(a.start, a.end, 'last'));
    person.mentions.sort((a, b) => a.start - b.start);
  }
  named.sort((a, b) => a.start - b.start);
  return makeMap(text, people, named, families);
}

function makeMap(text: string, people: Person[], named: StoryMap['named'], families: StoryMap['families']): StoryMap {
  return {
    text, people, named, families,
    personAt: (offset) => people.find((p) => p.mentions.some((m) => m.start <= offset && offset < m.end)) ?? null,
    namedAt: (start, end) => named.some((s) => s.start <= start && end <= s.end),
  };
}

function add<T>(map: Map<string, T[]>, key: string, value: T): void {
  const all = map.get(key);
  if (all) all.push(value);
  else map.set(key, [value]);
}

const inRange = (n: number) => n >= 2 && n <= 4;

function couldBePerson(words: Token[], anyLast: boolean): boolean {
  if (words.some((t, i) => /^\p{Lu}{2,}$/u.test(t.word) || (t.word.length === 1 && !(i === 1 && words.length === 3)))) return false;
  return !PARTICLES.has(words[0].norm) && !NOT_FIRST_NAME.has(words[0].word) && (anyLast || !NOT_LAST_NAME.has(words[words.length - 1].word));
}

/** Words with their possessive left off. */
function tokenize(text: string): Token[] {
  return [...text.matchAll(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu)].map((m) => {
    const word = m[0].replace(/[’']s$/, '');
    const lower = word.toLowerCase();
    return {
      word, norm: PARTICLES.has(lower) ? lower : word.replace(/’/g, "'"), start: m.index!, end: m.index! + word.length,
      cap: /^\p{Lu}/u.test(word), possessive: word !== m[0], next: m.index! + m[0].length,
    };
  });
}

interface Alone { start: number; end: number; before?: string; title: string | null; sentence: boolean; said: boolean; headline: boolean }

export interface Line {
  end: number; headline: boolean; noEvidence: boolean;
  /** A headline, or a caption with its photo credit inside. Name rules skip it. */
  quiet: boolean;
}

/** One sentence of under 15 words. */
export function isShortSentence(line: string): boolean {
  if (line.split(/\s+/).length >= 15) return false;
  const { isSentenceStart } = textHelpers(line);
  return ![...line.matchAll(/(?<=\s)\S/g)].some((m) => isSentenceStart(m.index));
}

/** A headline is short with no end punctuation, a question or an exclamation. Captions and bylines count too. */
export function findLines(text: string): Line[] {
  let at = 0;
  return text.split('\n').map((raw) => {
    const end = at + raw.length;
    at = end + 1;
    const line = raw.trim();
    const caption = CAPTION.test(line) || BYLINE.test(line);
    const few = line.split(/\s+/).length < 15;
    const short = few && !/[.!?…][”"’')]*$/.test(line);
    const loud = few && /[?!][”"’')]*$/.test(line);
    const headline = caption || short || (loud && isShortSentence(line));
    return { end, headline, quiet: headline || CREDIT_INSIDE.test(line), noEvidence: headline || (few && line.endsWith('?')) };
  });
}
