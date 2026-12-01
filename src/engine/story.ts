// Reads the whole story once and lists its people and named groups. When the evidence is mixed
// or missing, it says nothing. Kept in memory for one check: never saved, sent or logged.

import { inTitle } from './certainty';
import {
  ARTICLE, CALENDAR, GROUP_LAST, MONTH_NAME, NAME_AFTER_SUFFIX, NOT_FIRST_NAME, NOT_LAST_NAME, PARTICLES,
  PREPOSITION, STARTERS, SUFFIX, THING_AFTER, TITLE_PART, isRole, isStrongRole, roleName,
} from './story-words';
import { textHelpers } from './text';

export interface Mention { start: number; end: number; kind: 'full' | 'last'; quoted: boolean; headline: boolean }
export interface Person { full: string; first: string; last: string; mentions: Mention[] }
export interface StoryMap {
  text: string;
  people: Person[];
  /** Groups, events and titles of works. */
  named: Array<{ start: number; end: number }>;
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
      return [{ start, end, before: before?.word, title: title && roleName(title), sentence: ctx.isSentenceStart(start), headline: lineAt(start).headline }];
    });
    alone.set(last, found);
    return found;
  };

  /** The bare last names that can be this person's. Another title means another person, from there on. */
  const uses = (key: string): Alone[] => {
    const all = byKey.get(key)!;
    const titles = new Set(all.map((c) => roleBefore(c.core)).map((t) => t && roleName(t)));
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

  const canBe = (c: Candidate) => c.core >= 0 && couldBePerson(tokens.slice(c.core, c.to + 1), false);
  /** The kinds of person evidence at one place. "strong" is enough alone, otherwise two kinds. */
  const evidence = (c: Candidate): string[] => {
    const role = roleBefore(c.core);
    const strong = !!role && !tokens[c.core - 1].cap && isStrongRole(role);
    if (c.core < 0 || lineAt(c.start).noEvidence || !couldBePerson(tokens.slice(c.core, c.to + 1), strong)) return [];
    const before = joined(c.from) ? tokens[c.from - 1].word : '';
    const { next, possessive } = tokens[c.to];
    const after = text.slice(next, next + 60);
    const kinds: string[] = [];
    if (role && !THING_AFTER.test(after)) kinds.push(strong ? 'strong' : 'role');
    if (!ARTICLE.test(before) && !PREPOSITION.test(before)) {
      const aside = /^, (?:an? (?:freshman|sophomore|junior|senior)\b|(?:\d{1,3}|freshman|sophomore|junior|senior)(?=[,.;)]|\s*$))/.exec(after)?.[0] ?? '';
      const said = /^,? (?:also |has |had )?(?:said|says)\b/.test(after.slice(aside.length)) && !possessive;
      if (aside) kinds.push('aside');
      if (said || /[”"][ \u00a0]said[ \u00a0]$/.test(text.slice(Math.max(0, c.start - 10), c.start))) kinds.push('said');
    }
    return kinds;
  };
  for (const c of candidates) {
    const before = joined(c.from) ? tokens[c.from - 1] : null;
    const [firstWord, lastWord] = [tokens[c.from].word, tokens[c.to].word];
    const the = before?.word.toLowerCase() === 'the' && !ctx.isSentenceStart(before.start);
    const title = isRole(firstWord) || TITLE_PART.test(firstWord) || isRole(lastWord);
    c.group = GROUP_LAST.test(lastWord) || (the && !title) || inTitle(ctx, c.start, c.end);
    c.strong = the && GROUP_LAST.test(lastWord);
  }

  // Both kinds of evidence, or neither: say nothing.
  const named: StoryMap['named'] = [];
  const people: Person[] = [];
  const known: Array<{ person: Person; key: string; last: string }> = [];
  for (const [key, all] of byKey) {
    const kinds = new Set(all.flatMap(evidence));
    const later = all.some((c) => canBe(c) && !lineAt(c.start).noEvidence) && uses(key).some((a) => a.start > all[0].end && !a.sentence && !a.headline);
    if (later) kinds.add('later');
    const isPerson = kinds.size > 0;
    const isGroup = all.some((c) => c.group);
    for (const c of all) if (c.strong || (isGroup && !isPerson)) named.push({ start: c.start, end: c.end });
    const c = all[0];
    if (c.core < 0) continue;
    if (isGroup || !(kinds.has('strong') || kinds.size > 1)) {
      if (!isGroup || isPerson) unclear.push(key);
      continue;
    }
    const sameEnds = (k: string) => k !== key && k.split(' ')[0] === key.split(' ')[0] && k.endsWith(` ${key.split(' ').pop()}`);
    if ([...byKey.keys()].some(sameEnds)) { // Maya Rose Brooks and Maya Brooks
      unclear.push(key);
      continue;
    }
    const at = tokens[c.core].start;
    const person: Person = { full: text.slice(at, c.end), first: tokens[c.core].word, last: text.slice(tokens[lastFrom(c)].start, c.end), mentions: [] };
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
    return { start, end, kind, quoted: ctx.inQuote(start), headline: lineAt(start).headline };
  }

  for (const { person, key, last } of known) {
    // Shared, or might be: leave the bare last name to nobody.
    if (known.some((k) => k.key !== key && k.last === last)) continue;
    if (unclear.some((u) => u.endsWith(` ${last}`) && u !== key && !u.endsWith(` ${key}`))) continue;
    if (siblings(byKey.get(key)!)) continue;
    const found = uses(key);
    const mid = found.some((a) => !a.sentence && !a.headline);
    for (const a of found) if (!a.sentence || mid) person.mentions.push(mention(a.start, a.end, 'last'));
    person.mentions.sort((a, b) => a.start - b.start);
  }
  named.sort((a, b) => a.start - b.start);
  return makeMap(text, people, named);
}

function makeMap(text: string, people: Person[], named: StoryMap['named']): StoryMap {
  return {
    text, people, named,
    personAt: (offset) => people.find((p) => p.mentions.some((m) => m.start <= offset && offset < m.end)) ?? null,
    namedAt: (start, end) => named.some((s) => s.start <= start && end <= s.end),
  };
}

export const EMPTY_STORY: StoryMap = makeMap('', [], []);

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

interface Alone { start: number; end: number; before?: string; title: string | null; sentence: boolean; headline: boolean }

interface Line { end: number; headline: boolean; noEvidence: boolean }

/** A headline is short with no end punctuation, or a photo caption. */
function findLines(text: string): Line[] {
  let at = 0;
  return text.split('\n').map((raw) => {
    const end = at + raw.length;
    at = end + 1;
    const line = raw.trim();
    const caption = /^(?:Photo|Caption)\b/.test(line);
    const short = !/[.!?…][”"’')]*$/.test(line) && line.split(/\s+/).length < 15;
    const question = line.endsWith('?') && line.split(/\s+/).length < 15;
    return { end, headline: caption || short, noEvidence: caption || short || question };
  });
}
