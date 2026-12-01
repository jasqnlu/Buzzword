// First and second references, from the story map. Alerts only: when the story is unclear, nothing.

import { findLines, isShortSentence, type Mention, type Person } from '../story';
import { PREPOSITION, STARTERS, SUFFIX, THING_AFTER, TITLE_PART, isRole, saidBy } from '../story-words';
import { textHelpers } from '../text';
import type { Hit, Rule, RuleInfo, TextContext } from '../types';
import { capitalize } from './helpers';

const GAP = '\uFFFC';
/** A pending suggestion right after may spell it out. */
const GAP_NEXT = /^[ \u00a0]?\uFFFC/;
const FAMILY = /^[ \u00a0](?:family|household)\b/i;
/** "Ortega fans": the name describes a thing. */
const PLURAL = /^[ \u00a0](?:(?!(?:is|was|has|does|says)\b)\p{Ll}+s|children|people|men|women)(?![\p{L}’'])/u;
const COUNT = /^(?:both|two|three|four|five|six|seven|eight|nine|ten|\d+)$/i;
const RELATIVE = /\b(?:step-?)?(?:father|mother|dad|mom|son|daughter|brother|sister|uncle|aunt|cousin|wife|husband|grandfather|grandmother),?[ \u00a0]$/i;
/** "The roster:", "Q:", "1." or a bullet. */
const LABEL = /^(?:[^.:]{1,40}:\s|(?:[-–—*•◦▪●○]|\(?\d{1,3}[.)])\s)/;
const THE_B = /\b(?:The|Burlingame)[ \u00a0]B\b/;
const CLASS_YEAR = /^(?:freshm[ae]n|sophomores?|juniors?|seniors?)$/i;
const NAMES = /\p{Lu}[\p{L}’'-]+(?:[ \u00a0](?:de|la|del|van|von|\p{Lu}[\p{L}’'-]+))*[ \u00a0]\p{Lu}[\p{L}’'-]+/gu;
const OFFICER = /^[ \u00a0](?:\p{Lu}[\p{L}’'-]*[ \u00a0](?:(?:\p{Lu}[\p{L}’'-]*|and|of|&)[ \u00a0]){0,3})?(?:(?:Vice|Co)-)?(?:President|Secretary|Treasurer|Historian|Director|Commissioner|Advis[eo]r|Representative|Rep|Manager|Officer|Coordinator|Chief[ \u00a0]of[ \u00a0]Staff)s?\b/u;
const BODY = 'associated[ \\u00a0]students?[ \\u00a0]body';
const BODY_BEFORE = new RegExp(`${BODY}[^.!?\\n]{0,25}$`, 'i');
const BODY_AFTER = new RegExp(`^[^.!?\\n]{0,25}${BODY}`, 'i');

type Span = { start: number; end: number };

/** Move a whole-story position into the checked text, or drop it. */
function place(ctx: TextContext, { start, end }: Span, extra: Partial<Hit>): Hit[] {
  const at = start - ctx.storyOffset;
  const to = end - ctx.storyOffset;
  return at >= 0 && to <= ctx.text.length ? [{ start: at, end: to, ...extra }] : [];
}

/** In a paragraph whose quotation marks opened and haven't closed, as when a quote runs on. */
function inOpenQuote(text: string, at: number): boolean {
  const before = text.slice(text.lastIndexOf('\n', at - 1) + 1, at);
  return before.lastIndexOf('“') > before.lastIndexOf('”') || before.split('"').length % 2 === 0;
}

const lineOf = (text: string, from: number) => text.slice(from, (text.indexOf('\n', from) + 1 || text.length + 1) - 1);

/** Where a short first line that could be a headline or a sentence ends, or -1. */
function leadEnd(text: string): number {
  const from = text.search(/\S/);
  const line = from < 0 ? '' : lineOf(text, from);
  const end = from + line.length;
  return /\.[”"’)]*\s*$/.test(line) && isShortSentence(line.trim()) && /\S/.test(text.slice(end)) ? end : -1;
}

/** Story helpers the rules share. Every position is in the whole story. */
function reader(ctx: TextContext) {
  const { text } = ctx.story;
  const { isSentenceStart } = textHelpers(text);
  const quiet = (m: Mention) => m.quoted || m.headline || inOpenQuote(text, m.start);
  /** In a list, a question and answer, or a writer's bio. */
  const aside = (m: Mention) => {
    const from = text.lastIndexOf('\n', m.start - 1) + 1;
    const line = lineOf(text, from).trim();
    return LABEL.test(line) || (THE_B.test(line) && /\bis (?:an?|the)\b/.test(text.slice(m.end, from + lineOf(text, from).length)));
  };
  const wordBefore = (at: number) => isSentenceStart(at) ? '' : /([\p{L}\p{N}’'-]+)\.?[ \u00a0]$/u.exec(text.slice(Math.max(0, at - 30), at))?.[1] ?? '';
  return {
    text, isSentenceStart, quiet, aside, wordBefore,
    fulls: (p: Person) => p.mentions.filter((m) => m.kind === 'full' && !quiet(m)),
    /** At a sentence start, "Young" may be a word; after "in", a place. */
    surelyName: (m: Span) => !PREPOSITION.test(wordBefore(m.start)) &&
      (!isSentenceStart(m.start) || saidBy(text, m.start, m.end)),
    suffix: (m: Span) => /^,?[ \u00a0](\p{L}+)/u.exec(text.slice(m.end, m.end + 8))?.[1].match(SUFFIX)?.[0] ?? '',
    /** The sentence around this, up to 400 characters each way. */
    sentence({ start, end }: Span): Span {
      let from = start, to = end;
      while (from > 0 && start - from < 400 && text[from - 1] !== '\n' && !(/\S/.test(text[from]) && isSentenceStart(from))) from--;
      while (to < text.length && to - end < 400 && text[to] !== '\n' && !(/\S/.test(text[to]) && isSentenceStart(to))) to++;
      return { start: from, end: to };
    },
  };
}

const people = (id: string, title: string, reason: string, why: string): RuleInfo =>
  ({ id, pack: 'house', category: 'People', title, safe: false, inQuotes: 'skip', quiz: false, reason, why });

const fullNameFirst: Rule = {
  ...people('house.full-name-first', 'Full name first', 'Give the full name the first time you name someone.',
    'Readers need to know who Ortega is. Write Sam Ortega the first time, and Ortega after that. Headlines, captions, and quotes don’t count as the first time.'),
  find(ctx) {
    if (!ctx.names) return [];
    const { text, quiet, aside, fulls, surelyName, wordBefore } = reader(ctx);
    const lead = leadEnd(text);
    const named = (m: Span) => surelyName(m) && (saidBy(text, m.start, m.end) ||
      (isRole(wordBefore(m.start)) && !CLASS_YEAR.test(wordBefore(m.start)) && !THING_AFTER.test(text.slice(m.end, m.end + 20)) && !PLURAL.test(text.slice(m.end, m.end + 30))));
    return ctx.story.people.flatMap((p) => {
      const full = fulls(p).find((m) => !aside(m));
      const last = p.mentions.find((m) => m.kind === 'last' && m.start > lead && !quiet(m) && !aside(m) && named(m));
      if (p.shared || !full || !last || last.start > full.start) return [];
      // The full name may be hidden, or given another way ("Sam “Sammy” Ortega").
      const before = text.slice(0, last.start);
      if (before.includes(GAP)) return [];
      for (const { 0: word, index } of before.matchAll(/[\p{L}\p{N}’'-]+/gu)) {
        if (word === p.first && !p.mentions.some((m) => m.start === index && quiet(m))) return [];
      }
      return place(ctx, last, { hint: `Use the full name the first time: ${p.full}` });
    });
  },
};

const lastNameAfter: Rule = {
  ...people('house.last-name-after', 'Last name after that', 'After the first time, use only the last name.',
    'Write Sam Ortega once, then Ortega for the rest of the story. Keep the full name when two people share a last name. Students, teachers, and other adults follow the same rule.'),
  find(ctx) {
    if (!ctx.names) return [];
    const { text, aside, fulls, wordBefore, isSentenceStart, sentence, suffix } = reader(ctx);
    const lead = leadEnd(text);
    const secondEnd = lead < 0 ? -1 : findLines(text).find((l) => l.end > lead && !l.quiet)?.end ?? -1;
    return ctx.story.people.flatMap((p) => {
      const [first, ...again] = fulls(p).filter((m) => !aside(m));
      if (p.shared || !first || !again.length) return [];
      const from = sentence(first).end;
      return again.flatMap((m) => {
        const jr = suffix(m);
        if (m.start < from || jr !== suffix(first)) return []; // "Sam Ortega Jr." may be someone else
        if (RELATIVE.test(text.slice(Math.max(0, m.start - 20), m.start))) return [];
        // The first line may be a headline, and the next line the real first reference.
        if (first.start < lead && m.end <= secondEnd && !p.mentions.some((x) => x.start > first.start && x.start < m.start)) return [];
        const around = sentence(m);
        const others = [...text.slice(around.start, around.end).matchAll(NAMES)]
          .filter((x) => around.start + x.index >= m.end || around.start + x.index + x[0].length <= m.start);
        if (others.length > 1) return []; // a list of people
        const before = wordBefore(m.start);
        const title = isRole(before) || /^an?$/i.test(before) || TITLE_PART.test(before) || (/^\p{Lu}/u.test(before) && !STARTERS.has(before.toLowerCase()));
        const last = text.slice(m.end - p.last.length, m.end);
        const plain = text.slice(m.start, m.end - p.last.length).trim() === p.first;
        if (title || jr || !plain) return place(ctx, m, { hint: `Use the last name after the first time: ${p.last}` });
        return place(ctx, m, { replacement: isSentenceStart(m.start) ? capitalize(last) : last });
      });
    });
  },
};

const familyFirstName: Rule = {
  ...people('house.family-first-name', 'Same last name', 'When two people share a last name, say which one you mean.',
    'If Sam Ortega and Ana Ortega are both in the story, Ortega could be either one. Use the first name or the full name.'),
  find(ctx) {
    if (!ctx.names) return [];
    const { text, quiet, fulls, surelyName, wordBefore } = reader(ctx);
    return ctx.story.families.flatMap(({ last, people: family, mentions }) => {
      const firsts = family.map((p) => fulls(p)[0]?.start ?? Infinity);
      const known = Math.max(...firsts);
      const hint = `${family.length === 2 ? 'Two' : 'Several'} people are named ${last}. Say which one`;
      return mentions
        .filter((m) => m.start > known && !quiet(m) && surelyName(m) && !FAMILY.test(text.slice(m.end, m.end + 12)) && !PLURAL.test(text.slice(m.end, m.end + 30)) &&
          !isRole(wordBefore(m.start)) && !COUNT.test(wordBefore(m.start)))
        .flatMap((m) => place(ctx, m, { hint }));
    });
  },
};

const asbFirst: Rule = {
  ...people('house.asb-first', 'Spell out ASB first', 'Spell out ASB the first time.',
    'Write Associated Student Body (ASB) the first time, then ASB. Officer titles such as ASB President are fine as they are. Headlines, captions, and quotes don’t count as the first time.'),
  category: 'Words',
  find(ctx) {
    if (!ctx.names) return [];
    const { text } = ctx.story;
    const { inQuote } = textHelpers(text);
    const lines = findLines(text);
    const lead = leadEnd(text);
    const counts = (at: number) => !inQuote(at) && !inOpenQuote(text, at) && !lines.find((l) => at <= l.end)!.quiet;
    for (const m of text.matchAll(/(?<![\p{L}\p{N}_@#/.-])ASB(?![\p{L}\p{N}_])/gu)) {
      const start = m.index;
      const end = start + 3;
      const before = text.slice(Math.max(0, start - 50), start);
      const spelled = BODY_BEFORE.test(before) || BODY_AFTER.test(text.slice(end, end + 50));
      // In (“ASB”), the quotation marks aren't speech.
      if (!counts(spelled && /[“"]$/.test(before) ? start - 1 : start) || OFFICER.test(text.slice(end, end + 80))) continue;
      if (spelled || GAP_NEXT.test(text.slice(end, end + 2)) || text.slice(0, start).includes(GAP)) return [];
      if (start < lead) continue; // maybe a headline
      return place(ctx, { start, end }, { hint: 'Write Associated Student Body (ASB) the first time' });
    }
    return [];
  },
};

export const NAME_RULES: Rule[] = [fullNameFirst, lastNameAfter, familyFirstName, asbFirst];
