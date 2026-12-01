// Reads the whole story once and lists its people and named groups. When the evidence is mixed
// or missing, it says nothing. Kept in memory for one check: never saved, sent or logged.

import { inTitle } from './certainty';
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

const list = (words: string) => new Set(words.split(' '));
const PARTICLES = list('de la del van von');
/** Class years, jobs and titles. Plurals match too. */
const ROLES = list('freshman freshmen sophomore junior senior alumnus alumna mr mrs ms dr coach teacher principal superintendent professor emeritus counselor ' +
  'librarian custodian secretary adviser advisor director manager president treasurer commissioner representative editor editor-in-chief reporter writer ' +
  'photographer captain co-captain mayor governor gov senator sen congressman congresswoman rep dean trainer nurse host student athlete player goalkeeper goalie quarterback ' +
  'midfielder forward defender pitcher catcher runner swimmer guard twin sister brother');
const SUFFIX = /^(?:Jr|Sr|II|III|IV)$/;
const GROUP_LAST = /^(?:League|Club|Council|Center|Festival|Classic|Academy|Week|Day|Night)$/;
/** Last words of places and groups: never a person, but not enough for a group. */
const NOT_LAST_NAME = list('Society Fund Foundation Association Coalition Committee Union Network Organization Program Project Board Department District Team Class ' +
  'School College University Library Theater Theatre Gym Auditorium Stadium Field Park Court House Hall Building Church Hospital Museum Cafe Street St Avenue Ave Boulevard Blvd Road Drive Lane ' +
  'Valley Bay Beach City County Island Games Olympics Tournament Championship Championships Cup Bowl Award Awards Prom Dance Football Basketball Soccer Volleyball Baseball Softball Tennis Devils Company Inc');
/** First words of places. */
const NOT_FIRST_NAME = list('San Santa Los Las New North South East West United High Half');
const CALENDAR = /^(?:(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)days?|January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Aug|Sept|Sep|Oct|Nov|Dec)$/;
/** Months that are also first names: the word after one is part of an unknown name. */
const MONTH_NAME = /^(?:April|May|June|August|Jan)$/;
/** Words that start a sentence, so their capital says nothing. */
const STARTERS = list('a an the i he she it we you they his her its our my your their this that these those who what when where why how which if then than and but or nor so yet for ' +
  'in on at by to of from with without after before during since until while as about over under between through among against like despite because although though once ' +
  'is are was were has have had do does did can could would should not no yes now today yesterday tonight later still also even only instead however meanwhile ' +
  'both each every many most some all another one two three four five six seven eight nine ten first last next finally recently usually sometimes often again here there former');

interface Token { word: string; norm: string; start: number; end: number; cap: boolean; possessive: boolean; next: number }
interface Candidate { from: number; to: number; core: number; start: number; end: number; key: string; person: number; group: boolean; strong: boolean }

export function buildStoryMap(text: string): StoryMap {
  const ctx = textHelpers(text);
  const tokens = tokenize(text);
  const lines = findLines(text);
  const lineAt = (offset: number) => lines.find((l) => offset <= l.end)!;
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
    if (touchesGap(start, end) || touchesGap(start, next) || (joined(from) && MONTH_NAME.test(tokens[from - 1].word))) {
      unclear.push(keyOf(from, to));
      continue;
    }
    let core = from;
    for (let j = from; j <= to; j++) if (isRole(tokens[j].word)) core = j + 1;
    if (core <= to && tokens[core].word.length === 1 && text[tokens[core].next] === '.') core++;
    const isCore = core <= to && inRange(caps(core, to));
    if (!isCore && !inRange(caps(from, to))) continue;
    candidates.push({ from, to, core: isCore ? core : -1, start, end, key: keyOf(isCore ? core : from, to), person: 0, group: false, strong: false });
  }

  // "Twins Maya Brooks" at a sentence start is Maya Brooks if the story says so elsewhere.
  const keys = new Set(candidates.filter((c) => c.core >= 0).map((c) => c.key));
  for (const c of candidates) {
    if (c.core !== c.from || caps(c.from, c.to) < 3 || !ctx.isSentenceStart(c.start)) continue;
    const key = keyOf(c.from + 1, c.to);
    if (keys.has(key)) { c.core++; c.key = key; }
  }

  const byWord = new Map<string, number[]>();
  tokens.forEach((t, i) => add(byWord, t.norm, i));
  const lastFrom = (c: Candidate) => {
    for (let i = c.core + 1; i < c.to; i++) if (PARTICLES.has(tokens[i].norm)) return i;
    return c.to;
  };
  /** Each place this last name stands alone. "sentence" = at a sentence start. */
  const alone = new Map<string, Array<{ start: number; end: number; sentence: boolean; headline: boolean }>>();
  const aloneAt = (last: string) => {
    const known = alone.get(last);
    if (known) return known;
    const words = last.split(' ');
    const found = (byWord.get(words[0]) ?? []).flatMap((from) => {
      const to = from + words.length - 1;
      if (to >= tokens.length || keyOf(from, to) !== last) return [];
      for (let i = from + 1; i <= to; i++) if (!joined(i) || tokens[i - 1].possessive) return [];
      const before = joined(from) ? tokens[from - 1] : null;
      if (before && (before.cap || PARTICLES.has(before.word) || /^(?:the|an?)$/.test(before.word))) return [];
      if (joined(to + 1) && tokens[to + 1].cap) return [];
      const { start } = tokens[from], { end } = tokens[to];
      if (touchesGap(start, end) || touchesGap(start, tokens[to].next)) return [];
      return [{ start, end, sentence: ctx.isSentenceStart(start), headline: lineAt(start).headline }];
    });
    alone.set(last, found);
    return found;
  };

  // Gather evidence for each phrase over the whole story.
  const byKey = new Map<string, Candidate[]>();
  for (const c of candidates) add(byKey, c.key, c);
  for (const c of candidates) {
    const before = joined(c.from) ? tokens[c.from - 1] : null;
    const article = before && /^(?:the|an?)$/i.test(before.word);
    const lastWord = tokens[c.to].word;
    const the = before?.word.toLowerCase() === 'the' && !ctx.isSentenceStart(before.start);
    c.group = GROUP_LAST.test(lastWord) || the || inTitle(ctx, c.start, c.end);
    c.strong = the && GROUP_LAST.test(lastWord);
    if (c.core < 0 || lineAt(c.start).titleCase || !couldBePerson(tokens.slice(c.core, c.to + 1))) continue;
    const after = text.slice(tokens[c.to].next, tokens[c.to].next + 40);
    const aside = /^, (?:an? (?:freshman|sophomore|junior|senior)\b|(?:\d{1,3}|freshman|sophomore|junior|senior)(?=[,.;)]|\s*$))/.exec(after)?.[0] ?? '';
    const role = (the || !article) && ((c.core > c.from && isRole(tokens[c.core - 1].word)) || (c.core === c.from && before && isRole(before.word)));
    const said = /^,? (?:also |has |had )?(?:said|says)\b/.test(after.slice(aside.length)) && !tokens[c.to].possessive;
    const saidBefore = /[”"][ \u00a0]said[ \u00a0]$/.test(text.slice(Math.max(0, c.start - 10), c.start));
    const first = byKey.get(c.key)![0];
    const later = aloneAt(keyOf(lastFrom(c), c.to)).some((a) => a.start > first.end && !a.sentence && !a.headline);
    c.person = role || said || saidBefore ? 2 : (aside ? 1 : 0) + (later ? 1 : 0);
  }

  // Both kinds of evidence, or neither: say nothing.
  const named: StoryMap['named'] = [];
  const people: Person[] = [];
  const known: Array<{ person: Person; key: string; last: string }> = [];
  for (const [key, all] of byKey) {
    const isPerson = all.some((c) => c.person > 0);
    const isGroup = all.some((c) => c.group);
    for (const c of all) if (c.strong || (isGroup && !isPerson)) named.push({ start: c.start, end: c.end });
    const c = all[0];
    if (c.core < 0) continue;
    if (isGroup || !all.some((x) => x.person > 1)) {
      if (!isGroup || isPerson) unclear.push(key);
      continue;
    }
    const at = tokens[c.core].start;
    const person: Person = { full: text.slice(at, c.end), first: tokens[c.core].word, last: text.slice(tokens[lastFrom(c)].start, c.end), mentions: [] };
    person.mentions = all.map((x) => mention(tokens[x.core].start, x.end, 'full'));
    people.push(person);
    known.push({ person, key, last: keyOf(lastFrom(c), c.to) });
  }
  function mention(start: number, end: number, kind: Mention['kind']): Mention {
    return { start, end, kind, quoted: ctx.inQuote(start), headline: lineAt(start).headline };
  }

  for (const { person, key, last } of known) {
    // Shared, or might be: leave the bare last name to nobody.
    if (known.some((k) => k.key !== key && k.last === last)) continue;
    if (unclear.some((u) => u.endsWith(` ${last}`) && u !== key && !u.endsWith(` ${key}`))) continue;
    const found = aloneAt(last);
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

function isRole(word: string): boolean {
  const w = word.toLowerCase();
  return [w, w.slice(w.lastIndexOf('-') + 1)].some((x) => ROLES.has(x) || (x.endsWith('s') && ROLES.has(x.slice(0, -1))));
}

function couldBePerson(words: Token[]): boolean {
  if (words.some((t, i) => /^\p{Lu}{2,}$/u.test(t.word) || (t.word.length === 1 && !(i === 1 && words.length === 3)))) return false;
  return !PARTICLES.has(words[0].norm) && !NOT_FIRST_NAME.has(words[0].word) && !NOT_LAST_NAME.has(words[words.length - 1].word);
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

interface Line { end: number; headline: boolean; titleCase: boolean }

/** A headline is short with no end punctuation, or a photo caption. */
function findLines(text: string): Line[] {
  let at = 0;
  return text.split('\n').map((raw) => {
    const end = at + raw.length;
    at = end + 1;
    const line = raw.trim();
    const caption = /^(?:Photo|Caption)\b/.test(line);
    const short = !/[.!?…][”"’')]*$/.test(line) && line.split(/\s+/).length < 15;
    const long = line.match(/\p{L}{4,}/gu) ?? [];
    return { end, headline: caption || short, titleCase: short && !caption && long.every((w) => /^\p{Lu}/u.test(w)) };
  });
}
