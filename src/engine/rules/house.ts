// The B house-style rules, from docs/the-b-style-guide.md.
// House rules win over AP where they differ.

import type { Hit, Rule, TextContext } from '../types';
import { capitalize, changed, fixPeriods, inNamedGroup, matchCase, regexHits } from './helpers';

const hit = (m: RegExpExecArray, extra: Partial<Hit> = {}): Hit => ({ start: m.index, end: m.index + m[0].length, ...extra });

// ---------------------------------------------------------------------------
// People and school terms
// ---------------------------------------------------------------------------

const GRADE: Record<string, [string, string]> = {
  '9': ['freshman', 'freshmen'], '10': ['sophomore', 'sophomores'], '11': ['junior', 'juniors'], '12': ['senior', 'seniors'],
  ninth: ['freshman', 'freshmen'], tenth: ['sophomore', 'sophomores'], eleventh: ['junior', 'juniors'], twelfth: ['senior', 'seniors'],
};

const GRADE_ORD = '(?:9|10|11|12)th|[Nn]inth|[Tt]enth|[Ee]leventh|[Tt]welfth';

// Words after a capitalized class year that make it a title or event name, not a mistake.
const CLASS_YEAR_KEEP = /^\s+(Class|Vice|President|Secretary|Treasurer|Representative|Rep\.?|Night|Ball|Prom|Ditch|Sunrise|Assassin|Day|Week|Olympics|Breakfast|Picnic|Retreat|Trip|Varsity|Formal|Semi|Spirit)\b/;

// "Junior Devils," "Sophomore Stitchers," "Freshman Parent Coalition": a club's name, not a student.
const GROUP_WORD = /^(?:Club|League|Coalition|Council|Society|Association|Alliance|Committee|Union|Team|Squad|Crew|Band|Choir|Orchestra|Foundation|Fund|Network|Program|Center|Academy)$/;

/** Do the capitalized words right after `at` name a group rather than a person? */
function startsGroupName(ctx: TextContext, at: number): boolean {
  const m = /^[ \u00a0]+([A-Z][a-z’'-]+(?:[ \u00a0][A-Z][a-z’'-]+)*)/.exec(ctx.text.slice(at, at + 80));
  if (!m || ctx.story.personAt(ctx.storyOffset + at + m[0].length - m[1].length)) return false;
  const run = m[1].split(/[ \u00a0]/);
  const last = run[run.length - 1];
  if (GROUP_WORD.test(last) || (run.length === 1 && /[^s’']s$/.test(last))) return true;
  // One word that isn't followed by a plain word: "Junior Achievement," not "Freshman Football team."
  return run.length === 1 && !/^[ \u00a0]+[a-z]/.test(ctx.text.slice(at + m[0].length));
}

export const houseGrades: Rule = {
  id: 'house.grade-names', pack: 'house', category: 'People', title: 'Class year',
  safe: true, inQuotes: 'apply',
  reason: 'Use freshman, sophomore, junior or senior, lowercase.',
  why: 'Write sophomore Maya Chen, not 10th grader Maya Chen or Sophomore Maya Chen. Capitalize only in officer titles: Sophomore Vice President.',
  find(ctx) {
    // Only an ordinal is a class year: "12th graders" are seniors, "12 graders" are 12 people who grade.
    // "9th and 10th graders" share one "graders", so both ordinals change together.
    const numbered = regexHits(ctx, new RegExp(`\\b(?:(${GRADE_ORD})(-?)[ \\u00a0]+(and|or|&)[ \\u00a0]+)?(${GRADE_ORD})[- \\u00a0]grader(s?)\\b`, 'g'), (m) => {
      if (inNamedGroup(ctx, m)) return null;
      const [, first, , join, last, plural] = m;
      const form = (ord: string) => GRADE[ord.toLowerCase().replace(/^(\d+)th$/, '$1')][plural ? 1 : 0];
      const words = first ? `${form(first)} ${join} ${form(last)}` : form(last);
      return changed(m.index, m[0], ctx.isSentenceStart(m.index) ? capitalize(words) : words);
    });
    const capitalized = regexHits(ctx, /\b(Freshman|Freshmen|Sophomores?|Juniors?|Seniors?)\b/g, (m) => {
      if (ctx.isSentenceStart(m.index) || inNamedGroup(ctx, m)) return null;
      if (CLASS_YEAR_KEEP.test(ctx.text.slice(m.index + m[0].length, m.index + m[0].length + 24))) return null;
      if (startsGroupName(ctx, m.index + m[0].length)) return null;
      // A question, not a fix: a capitalized class year may start a title or a group's name.
      return { start: m.index, end: m.index + m[0].length, hint: `Is “${m[0]}” part of a title or a group’s name here, like Junior Class President or the Junior League? If not, use “${m[0].toLowerCase()}.”` };
    });
    return [...numbered, ...capitalized];
  },
};

// Not a person after a title: a day, a month or a small word ("met the vice principal Monday").
const NOT_PERSON = /^(?:(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day|January|February|March|April|May|June|July|August|September|October|November|December|I|The|A|An|This|That|On|In|At|And|But|Or|For|To)$/;

/**
 * What comes right after a title that ends at `end`: a person's name, other capitalized words
 * ("Vice Principal Office," "Award") or nothing capitalized. `name` is the name, for hints.
 */
function afterTitle(ctx: TextContext, end: number): { kind: 'name' | 'other' | 'none'; name: string } {
  const run = /^[ \u00a0]+(\p{Lu}[\p{L}’'.-]*(?:[ \u00a0]+\p{Lu}[\p{L}’'.-]*)*)/u.exec(ctx.text.slice(end, end + 80));
  if (!run) return { kind: 'none', name: '' };
  const name = /^\p{Lu}[\p{L}’'-]*(?:[ \u00a0]+(?:\p{Lu}\.|\p{Lu}[\p{L}’'-]*)){0,2}/u.exec(run[1])![0];
  if (ctx.story.personAt(ctx.storyOffset + end + run[0].length - run[1].length)) return { kind: 'name', name };
  // Stop at the end of the sentence: "Vice Principal Dana Lee. The Office ..." is still a name.
  const words = run[1].split(/(?<=\p{L}{2})\.[ \u00a0]/u)[0].split(/[ \u00a0]+/).map((w) => w.replace(/[.’']+$/, ''));
  if (NOT_PERSON.test(words[0]) || words.some((w) => COACH_NOT_NAME.test(w) || GROUP_WORD.test(w))) return { kind: 'other', name };
  return { kind: 'name', name };
}

/** User's decision, Dec. 15, 2026: follow AP. Vice Principal Dana Lee, but Dana Lee, the vice principal. */
export const houseVicePrincipal: Rule = {
  id: 'house.vice-principal', pack: 'house', category: 'People', title: 'Vice principal',
  safe: true, inQuotes: 'apply',
  reason: 'Burlingame has vice principals: two words, no hyphen. Capitalize it only right before a name.',
  why: 'Write Vice Principal Dana Lee, but Dana Lee, the vice principal, and the vice principal said. Not assistant principal or vice-principal.',
  find(ctx) {
    /** The two words with no hyphen: capitals kept before a capitalized word, lowercase otherwise. */
    const form = (start: number, end: number, v: string, p: string, s: string) => {
      if (afterTitle(ctx, end).kind !== 'none') return `${v}ice ${p}rincipal${s}`;
      const word = `vice principal${s}`;
      return ctx.isSentenceStart(start) ? capitalize(word) : word;
    };
    const fixes = [
      // vice-principal: only the hyphen is wrong, so this is always a sure fix.
      ...regexHits(ctx, /\b([Vv])ice-([Pp])rincipal(s?)\b/g, (m) =>
        changed(m.index, m[0], form(m.index, m.index + m[0].length, m[1], m[2], m[3]))),
      // assistant principal: other schools do have them, so it's never sure.
      ...regexHits(ctx, /\b([Aa])ssistant[ \u00a0]+([Pp])rincipal(s?)\b/g, (m) =>
        changed(m.index, m[0], form(m.index, m.index + m[0].length, m[1] === 'A' ? 'V' : 'v', m[2], m[3]), { uncertain: true })),
    ];
    const capitalized = regexHits(ctx, /\bVice[ \u00a0]+Principal(s?)\b/g, (m) => {
      const end = m.index + m[0].length;
      const next = afterTitle(ctx, end);
      if (next.kind === 'name') return null; // Vice Principal Dana Lee is right.
      const rest = ctx.text.slice(end).replace(/^['’]s\b/, '');
      // Sure only when nothing capitalized could follow: punctuation, a lowercase word or the end.
      if (next.kind === 'none' && !/^[ \u00a0]+\p{Lu}/u.test(rest) && /^(?:[ \u00a0]+\p{Ll}|[ \u00a0]*[.,;:!?)”"’—–-]|\s*$)/u.test(rest)) {
        const word = `vice principal${m[1]}`;
        return changed(m.index, m[0], ctx.isSentenceStart(m.index) ? capitalize(word) : word);
      }
      return hit(m, { hint: `Is “${m[0]}” part of a name here, like an award or an office? If not, lowercase it: “vice principal${m[1]}.” Capitalize it only right before a person’s name: “Vice Principal Dana Lee.”` });
    });
    // vice principal Dana Lee: a title right before a name is capitalized, but "the school's vice principal Dana Lee" is debatable.
    const beforeName = regexHits(ctx, /\b([Vv])ice[ \u00a0]+principal(s?)(?=[ \u00a0]+\p{Lu})/gu, (m) => {
      const next = afterTitle(ctx, m.index + m[0].length);
      if (next.kind !== 'name') return null;
      const name = m[2] ? 'Dana Lee' : next.name;
      return hit(m, { hint: `Is this a title right before a name? If so, capitalize it: “Vice Principal ${name}.” Lowercase it after a name or with no name: “${name}, the vice principal.”` });
    });
    return [...fixes, ...capitalized, ...beforeName];
  },
};

export const houseAdviser: Rule = {
  id: 'house.adviser', pack: 'house', category: 'Words', title: 'Adviser',
  safe: true, inQuotes: 'apply',
  reason: 'It’s spelled adviser, not advisor.', why: 'Both The B and AP use adviser.',
  find(ctx) {
    return regexHits(ctx, /\b([Aa])dvisor(s?)\b/g, (m) => changed(m.index, m[0], `${m[1]}dviser${m[2]}`));
  },
};

export const houseWebsite: Rule = {
  id: 'house.website', pack: 'house', category: 'Words', title: 'Website',
  safe: true, inQuotes: 'apply',
  reason: 'Website is one lowercase word.', why: 'Write website, not web site or Web site. Our own site is TheBurlingameB.org.',
  find(ctx) {
    return [
      ...regexHits(ctx, /\b[Ww]eb[ \u00a0]site(s?)\b/g, (m) =>
        changed(m.index, m[0], (ctx.isSentenceStart(m.index) ? 'Website' : 'website') + m[1])),
      ...regexHits(ctx, /\b[Tt]he[Bb]urlingame[Bb]\.(?:org|ORG)\b/g, (m) => changed(m.index, m[0], 'TheBurlingameB.org')),
    ];
  },
};

export const houseUCSC: Rule = {
  id: 'house.ucsc', pack: 'house', category: 'Places', title: 'UC Santa Cruz',
  safe: true, inQuotes: 'skip',
  reason: 'Readers don’t know “UCSC,” so write UC Santa Cruz.', why: 'The B never shortens UC Santa Cruz.',
  find(ctx) {
    return regexHits(ctx, /\bUCSC\b/g, (m) => hit(m, { replacement: 'UC Santa Cruz' }));
  },
};

export const houseHonorifics: Rule = {
  id: 'house.honorifics', pack: 'house', category: 'People', title: 'No Mr. or Mrs.',
  safe: false, inQuotes: 'skip',
  reason: 'Use the full name first, then the last name. No Mr., Mrs. or Ms.',
  why: 'First reference: journalism teacher Kelly Wilkerson. After that: Wilkerson.',
  find(ctx) {
    return regexHits(ctx, /\b(?:Mr|Mrs|Ms|Miss)\.?[ \u00a0]+[A-Z][a-z]+/g, (m) => hit(m, { hint: 'Use the full name, or just the last name' }));
  },
};

export const houseDoctor: Rule = {
  id: 'house.doctor', pack: 'house', category: 'People', title: 'Dr. is for medical doctors',
  safe: false, inQuotes: 'skip',
  reason: 'Use Dr. only on first reference, and only for medical doctors.',
  why: 'Someone with a Ph.D. is not “Dr.” in The B. On later references, use just the last name.',
  find(ctx) {
    return regexHits(ctx, /(?<!\d[ \u00a0][A-Z][a-z]+[ \u00a0])\bDr\.[ \u00a0]+[A-Z][a-z]+/g, (m) => hit(m));
  },
};

export const houseSchoolName: Rule = {
  id: 'house.school-name', pack: 'house', category: 'Places', title: 'Just “Burlingame”',
  safe: false, inQuotes: 'skip',
  reason: 'Call the school Burlingame in print and online.',
  why: 'Write Burlingame, not Burlingame High School or BHS.',
  find(ctx) {
    return regexHits(ctx, /\b(?:Burlingame[ \u00a0]+High(?:[ \u00a0]+School)?|BHS)\b/g, (m) => hit(m, { replacement: 'Burlingame' }));
  },
};

export const houseRoom: Rule = {
  id: 'house.room-number', pack: 'house', category: 'Places', title: 'Room number',
  safe: false, inQuotes: 'skip',
  reason: 'Write rooms as the building letter and number, like A112.',
  why: 'Write A112, not Room A-112 or room 112.',
  find(ctx) {
    return regexHits(ctx, /\b[Rr]oom[ \u00a0]+([A-Za-z])?-?(\d{2,3})\b/g, (m) => {
      const [, letter, num] = m;
      return letter ? hit(m, { replacement: `${letter.toUpperCase()}${num}` }) : hit(m, { hint: 'Add the building letter, like A112' });
    });
  },
};

// ---------------------------------------------------------------------------
// Sports
// ---------------------------------------------------------------------------

export const houseJV: Rule = {
  id: 'house.jv', pack: 'house', category: 'Sports', title: 'JV and varsity',
  safe: true, inQuotes: 'apply',
  reason: 'Write JV, and keep varsity lowercase.',
  why: 'Not junior varsity or J.V. Varsity is never capitalized unless it starts a sentence.',
  find(ctx) {
    return [
      ...regexHits(ctx, /(?<![./@_-])(?:\b[Jj]unior[ \u00a0]+[Vv]arsity\b|\bJ\.V\.|\b[Jj]v\b)(?![.@_/][A-Za-z0-9])/g, (m) => {
        if (m[0] === 'JV') return null;
        return fixPeriods(ctx, hit(m, { replacement: 'JV' }));
      }),
      ...regexHits(ctx, /\bVarsity\b/g, (m) => (ctx.isSentenceStart(m.index) ? null : hit(m, { replacement: 'varsity' }))),
    ];
  },
};

/** Words after "Head Coach" that make it part of an award, event or group name, not a title before a person. */
const COACH_NOT_NAME = /^(?:Award|Awards|Committee|Day|Week|Night|Search|Appreciation|Recognition|Club|Of|Association|Clinic|Program|Office|Position|Job|Hiring|Fund|Banquet|Dinner|Luncheon|Trophy|Prize|Medal|Cup|Honor|Honors|Meeting|Council|Hall|Selection|Panel|Board|Training|Certification|Course|Conference|Summit|Scholarship|Seminar|Camp|Ceremony|Spotlight|Handbook|Staff|Department|Room|Lounge|Series|Challenge|Classic|Invitational|Tournament|Game|Show|Forum)$/;

export const houseCoach: Rule = {
  id: 'house.coach-lower', pack: 'house', category: 'Sports', title: 'Coach is lowercase',
  safe: true, inQuotes: 'apply',
  reason: 'Coach titles are always lowercase, even before a name.',
  why: 'Write baseball head coach Dan Ariola, not baseball Head Coach Dan Ariola.',
  find(ctx) {
    return regexHits(ctx, /\b(Head[ \u00a0]+Coach|Assistant[ \u00a0]+Coach|Head[ \u00a0]+coach|Assistant[ \u00a0]+coach|Coach)(?=[ \u00a0]+[A-Z][a-z])/g, (m) => {
      const end = m.index + m[0].length;
      // The capitalized words after the title: a name ("Dan Ariola") or the rest of an award or group ("Award," "Search Committee").
      const run = /^[ \u00a0]+(\p{Lu}[\p{L}\u2019'.-]*(?:[ \u00a0]+\p{Lu}[\p{L}\u2019'.-]*)*)/u.exec(ctx.text.slice(end, end + 80));
      const words = run ? run[1].split(/[ \u00a0]+/).map((w) => w.replace(/[.’']+$/, '')) : [];
      if (words.some((w) => COACH_NOT_NAME.test(w) || GROUP_WORD.test(w))) return null;
      const lower = m[0].toLowerCase();
      const fixed = ctx.isSentenceStart(m.index) ? capitalize(lower) : lower;
      // Sure only before a full name or a person the story knows; one unknown capitalized word could be "Head Coach Handbook."
      const known = !!ctx.story.personAt(ctx.storyOffset + end + run![0].length - run![1].length);
      return changed(m.index, m[0], fixed, known || words.length >= 2 ? {} : { uncertain: true });
    });
  },
};

export const houseBlueDevils: Rule = {
  id: 'house.blue-devils', pack: 'house', category: 'Sports', title: 'Blue Devils',
  safe: true, inQuotes: 'apply',
  reason: 'Blue Devils is capitalized, with no apostrophe for the plural.',
  why: 'Write the Blue Devils won, not the Blue Devil’s won or the blue devils won.',
  find(ctx) {
    return [
      ...regexHits(ctx, /\b[Bb]lue[ \u00a0]+[Dd]evil['’]s\b/g, (m) => hit(m, { replacement: 'Blue Devils' })),
      ...regexHits(ctx, /\b(?:blue[ \u00a0]+devils|blue[ \u00a0]+Devils|Blue[ \u00a0]+devils)\b/g, (m) => hit(m, { replacement: 'Blue Devils' })),
    ];
  },
};

const SPORTS = 'basketball|soccer|volleyball|tennis|golf|water[ \\u00a0]polo|swim(?:ming)?|cross[ \\u00a0]country|track|lacrosse|wrestling|badminton|softball|baseball|field[ \\u00a0]hockey|flag[ \\u00a0]football|football|diving|team|teams|varsity|JV';
export const houseMensWomens: Rule = {
  id: 'house.mens-womens', pack: 'house', category: 'Sports', title: 'Men’s and women’s',
  safe: false, inQuotes: 'skip',
  reason: 'Teams are men’s and women’s, not boys and girls.',
  why: 'Write women’s soccer, not girls soccer. Don’t forget the apostrophe.',
  find(ctx) {
    const re = new RegExp(`\\b([Bb]oys|[Gg]irls|[Bb]oy['’]s|[Gg]irl['’]s|[Bb]oys['’]|[Gg]irls['’])(?=[ \\u00a0]+(?:${SPORTS})\\b)`, 'g');
    return regexHits(ctx, re, (m) => {
      const women = /^[Gg]/.test(m[1]);
      return hit(m, { replacement: matchCase(m[1], women ? 'women’s' : 'men’s') });
    });
  },
};

export const houseRecords: Rule = {
  id: 'house.pr-sb', pack: 'house', category: 'Sports', title: 'Spell out PR and SB',
  safe: false, inQuotes: 'skip',
  reason: 'Write personal record or season best, not PR or SB.',
  why: 'Readers outside the sport don’t know the shorthand.',
  find(ctx) {
    return regexHits(ctx, /\b(PRs?|SBs?)\b/g, (m) =>
      hit(m, { replacement: m[1].startsWith('PR') ? (m[1].endsWith('s') ? 'personal records' : 'personal record') : (m[1].endsWith('s') ? 'season bests' : 'season best') }));
  },
};

// ---------------------------------------------------------------------------
// Quotes and attribution
// ---------------------------------------------------------------------------

const SAID_VERBS = 'explained|retorted|replied|blurted|noted|confirmed|smiled|lamented|stated|exclaimed|commented|remarked|shared|mentioned|answered|responded|claimed|admitted|laughed|joked|insisted|expressed|elaborated|recalled|emphasized|announced|chuckled|giggled|sighed';

const saysInfo = {
  id: 'house.says', pack: 'house' as const, category: 'Quotes' as const, title: '“Said” or “says”?',
  safe: false, inQuotes: 'skip' as const,
  reason: 'Use said unless the whole story is a present-tense feature.',
  why: 'Present tense fits a feature about what happens now: Every Wednesday the courtyard turns into a store, and Rivers says … ' +
    'News, recaps and anything that already happened use said: “It was close,” Brooks said. Pick one and use it all the way through.',
};

/** A name word: "Lee," "O’Neil," "Núñez." */
const NAME_WORD = `\\p{Lu}[\\p{L}'’-]*`;
/** Lowercase words that can't start a speaker's description: "and the crowd responded" is not attribution. */
const NOT_DESCRIPTOR = '(?:and|but|or|nor|so|then|while|as|when|because|after|before|until|the|a|an|who|which|that|to|of|in|on|at|for|with|his|her|their|its|our|my|your|this|these|those)';
/** The speaker in "…,” Lee explained": a pronoun, or up to three lowercase describing words and then one to four names. */
const SUBJECT = `(?:he|she|they|we|I|(?:(?!${NOT_DESCRIPTOR}[ \\u00a0])[a-z]+[ \\u00a0]+){0,3}${NAME_WORD}(?:[ \\u00a0]+${NAME_WORD}){0,3})`;

/**
 * Does the quote that closes at `close` open a sentence? "“It’s due Friday,” Brown explained" does.
 * "Her essay, “Why We Run,” noted the cost" and "The team sang “Sweet Caroline,” Lee explained" don't:
 * a quote in the middle of a sentence is often a title, so the verb after it may not be attribution.
 */
function quoteOpensSentence(text: string, close: number): boolean {
  const mark = text[close];
  const lineStart = text.lastIndexOf('\n', close) + 1;
  const open = mark === '”' ? text.lastIndexOf('“', close) : text.lastIndexOf('"', close - 1);
  if (open < lineStart) return false;
  const before = text.slice(lineStart, open);
  return /^[ \t ]*$/.test(before) || /[.!?:][”"’)]*[ \t ]+$/.test(before);
}

export const houseSaidVerbs: Rule = {
  id: 'house.said-verbs', pack: 'house', category: 'Quotes', title: 'Use “said”',
  safe: true, inQuotes: 'skip', priority: 1,
  reason: 'Said is always right. Words like explained or noted add opinion.',
  why: 'Write “It’s due Friday,” Brown said, not “It’s due Friday,” Brown explained.',
  related: [saysInfo],
  find(ctx) {
    // Only a speech tag right after the closing quote: "…,” Lee explained." or "…,” explained Lee."
    // The verb must end the clause (no object: "explained the plot") and the speaker must be a name or pronoun.
    const re = new RegExp(`([,?!—–-][”"])[ \\u00a0]+(${SUBJECT})[ \\u00a0]+(${SAID_VERBS}|says)(?=[.,;])`, 'gu');
    const after = new RegExp(`([,?!—–-][”"])[ \\u00a0]+(${SAID_VERBS}|says)(?=[ \\u00a0]+(?:(?!${NOT_DESCRIPTOR}[ \\u00a0])[a-z]+[ \\u00a0]+){0,3}${NAME_WORD}(?:[ \\u00a0]+${NAME_WORD}){0,3}[.,;])`, 'gu');
    // A feature told in present tense keeps says all the way through.
    const story = ctx.story.text || ctx.text;
    const presentTense = (story.match(/\bsays\b/g) ?? []).length >= 2 && !/\bsaid\b/.test(story);
    const toHit = (m: RegExpExecArray, verb: string) => {
      const start = m.index + m[0].length - verb.length;
      if (verb === 'says') return presentTense ? null : { start, end: start + verb.length, ruleId: saysInfo.id, hint: 'Is the whole story told in present tense? If not, use “said.”' };
      // A quote in the middle of a sentence may be a title ("The team sang “Go,” Lee noted"): ask, don't fix.
      const uncertain = !quoteOpensSentence(ctx.text, m.index + 1);
      return { start, end: start + verb.length, replacement: 'said', ...(uncertain ? { uncertain } : {}) };
    };
    return [
      ...regexHits(ctx, re, (m) => toHit(m, m[3])),
      ...regexHits(ctx, after, (m) => toHit(m, m[2])),
    ];
  },
};

// Subjects short enough to swap: optional class year or "<department> teacher", then 1–3 capitalized names.
// "St. Clair" is one name word.
const SPEAKER_NAME = `(?:St\\.[ \\u00a0]+)?${NAME_WORD}`;
const SPEAKER = `((?:(?:freshman|sophomore|junior|senior|[a-z]+[ \\u00a0]+(?:teacher|coach)|teacher|coach|adviser|counselor|[Pp]rincipal|[Vv]ice[ \\u00a0]principal|Vice[ \\u00a0]Principal)[ \\u00a0]+)?)(${SPEAKER_NAME}(?:[ \\u00a0]+${SPEAKER_NAME}){0,2})`;
/** A day or month after the name is when it was said, not part of the name: "said Kimura Friday." */
const WHEN_WORD = /^(?:(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day|Today|Tonight|Yesterday|Tomorrow|Jan|Feb|Mar|Apr|Aug|Sept?|Oct|Nov|Dec|January|February|March|April|May|June|July|August|September|October|November|December)$/;

export const houseSaidOrder: Rule = {
  id: 'house.said-order', pack: 'house', category: 'Quotes', title: '“Name said”',
  safe: true, inQuotes: 'skip', priority: 2,
  reason: 'After a quote, put the name before said.',
  why: 'Write “I love people,” Lee said, not said Lee. Only a very long title can come first: said Queen of All Things Rad Kacey Hsu.',
  find(ctx) {
    const re = new RegExp(`([,?!—–-][”"])[ \\u00a0]+(said|says)[ \\u00a0]+${SPEAKER}(?=[.,;])`, 'gu');
    return regexHits(ctx, re, (m) => {
      const start = m.index + m[1].length;
      const lead = m[0].slice(m[1].length).match(/^[  ]+/)![0];
      const verb = m[2];
      const desc = m[3];
      const nameStart = m.index + m[0].length - m[4].length;
      const words = [...m[4].matchAll(new RegExp(SPEAKER_NAME, 'gu'))];
      // "said Kimura Friday." -> "Kimura said Friday.": stop the name at a day or month.
      const cut = words.findIndex((w) => WHEN_WORD.test(w[0]));
      if (cut === 0) return null;
      if (cut > 0) {
        const last = words[cut - 1];
        const end = nameStart + last.index! + last[0].length;
        return { start, end, replacement: `${lead}${desc}${ctx.text.slice(nameStart, end)} ${verb}` };
      }
      let end = m.index + m[0].length;
      let name = m[4];
      const final = words[words.length - 1][0];
      if (ctx.text[end] === '.' && /^(?:St|Mt|Ft|Dr|Mr|Mrs|Ms|Rev|Gen|Gov|Sen|Rep|Lt|Sgt|Capt|Col)$/.test(final)) return null; // a cut-off name
      if (ctx.text[end] === '.' && /^(?:Jr|Sr)$/.test(final)) {
        // "said Tomas Reyna Jr." -> "Tomas Reyna Jr. said." The period belongs to the name, and may end the sentence too.
        const rest = ctx.text.slice(end + 1);
        if (rest.startsWith(',')) return { start, end: end + 1, hint: 'Move the name before said, and keep the words after the comma with it' };
        const nextWord = /^[  ]+(\S+)/.exec(rest)?.[1] ?? '';
        if (/^[a-z]/.test(nextWord) || WHEN_WORD.test(nextWord.replace(/[.,;]$/, ''))) return { start, end: end + 1, replacement: `${lead}${desc}${name}. ${verb}` };
        if (rest === '' || /^[  ]*(?:\n|$)/.test(rest) || /^[  ]+[\p{Lu}“"]/u.test(rest)) return { start, end: end + 1, replacement: `${lead}${desc}${name}. ${verb}.` };
        return null;
      }
      // "said Crane, who started it": the words after the comma go with the name, so moving it alone breaks the sentence.
      if (ctx.text[end] === ',') return { start, end, hint: 'Move the name before said, and keep the words after the comma with it' };
      // Keep "says": changing the tense is a separate rule's call.
      name = `${desc}${name}`;
      return { start, end, replacement: `${lead}${name} ${verb}` };
    });
  },
};

export const housePunctInsideQuotes: Rule = {
  id: 'house.punct-inside-quotes', pack: 'house', category: 'Punctuation', title: 'Comma inside quotes',
  safe: true, inQuotes: 'apply',
  reason: 'Commas and periods go inside the closing quotation mark.',
  why: 'Write “great,” she said, not “great”, she said.',
  find(ctx) {
    return [
      // A straight " right after a digit is an inch mark (55", 6'2"), not a closing quote. So is a
      // curly one after feet and inches (6’2”), which ap.heights asks about.
      ...regexHits(ctx, /(?<=[A-Za-z0-9!?])(”|")([.,])/g, (m) => (
        (m[1] === '"' && /\d/.test(ctx.text[m.index - 1])) || /\d[ \u00a0]?['’′][ \u00a0]?\d{1,2}(?:\.\d+)?$/.test(ctx.text.slice(Math.max(0, m.index - 12), m.index))
          ? null : hit(m, { replacement: `${m[2]}${m[1]}` }))),
      // A comma after a nested single quote goes inside it: “It was ‘amazing,’” not “It was ‘amazing’,”
      // Only when a ‘ opens inside the same quote, so a plural possessive (“the Smiths’,”) is left alone.
      ...regexHits(ctx, /(?<=[A-Za-z0-9!?])(’)(,)(?=[”"])/g, (m) => {
        const open = ctx.text.lastIndexOf('“', m.index);
        const single = ctx.text.lastIndexOf('‘', m.index);
        return open >= 0 && single > open && !ctx.text.slice(single, m.index).includes('’') ? hit(m, { replacement: ',’' }) : null;
      }),
    ];
  },
};

const FILLER = '(?:[Uu]+[mh]+|[Uu]hm+|[Ee]rm+|[Hh]mm+)';
/** Subject pronouns: "I, um, didn’t" -> "I didn’t". No comma goes between a subject and its verb. */
const FILLER_SUBJECT = /^(?:I|we|he|she|they)$/i;
/** Forms of be: "It was, um, the best" -> "It was the best". */
const FILLER_BE = /^(?:was|were|is|am|are|be|been|being|(?:it|that|he|she|there|what|who)[’']s|I[’']m|(?:we|they|you)[’']re)$/i;
/** "I think, um, we won" -> "I think we won". */
const FILLER_THINK = /^(?:think|thought|believe|believed|guess|feel|felt)$/i;
/** Words that can open a clause, so the comma before them may belong to the sentence. */
const FILLER_CLAUSE = /^(?:and|but|or|nor|so|because|when|if|then|yet|which|who|though|although|while|since|unless|until|after|before|like|um|uh|I|we|he|she|they|you|it|there)$/i;
/** "Yeah, um, we won" -> "Yeah, we won": the comma after a reply word stays. */
const FILLER_REPLY = /^(?:yeah|yes|no|well|okay|ok|oh|yep|nope|sure)$/i;

/**
 * Mid-sentence, one of the commas around a filler may belong to the sentence: "When we lost, um, it hurt"
 * keeps one ("When we lost, it hurt"), "I was, um, nervous" keeps none. Returns the sure replacement for the
 * text from the first comma through the space after the filler, or null when the words around it don't settle it.
 */
function commaFillerFix(ctx: TextContext, start: number, end: number): string | null {
  const before = ctx.text.slice(Math.max(0, start - 80), start);
  const words = /(?:^|[^\p{L}’'])([\p{L}’']+)(?:[  ]+([\p{L}’']+))?[  ]*$/u.exec(before);
  const next = /^([\p{L}’']+)/u.exec(ctx.text.slice(end))?.[1];
  if (!words || !next || !/^[a-z]/.test(next)) return null;
  const prev = words[2] ?? words[1];
  const prev2 = words[2] ? words[1] : undefined;
  // A reply word that opens the sentence, maybe after another filler: "Yeah, um, we won" or "Uh, yeah, um, we won".
  const replyAt = start - prev.length;
  if (FILLER_REPLY.test(prev) && (ctx.isSentenceStart(replyAt) || new RegExp(`(?:^|[“"])[ \\u00a0]*${FILLER}(?:,|\\.\\.\\.|…)?[ \\u00a0]+$`).test(before.slice(0, before.length - prev.length)))) return ', ';
  // "I think, um, we won": what follows "I think" is its object, even a new clause, unless a conjunction starts it.
  if (FILLER_THINK.test(prev) && prev2 && /^(?:I|we|you|they|he|she)$/i.test(prev2) && !/^(?:and|but|or|nor|so|because|when|if|then|yet|um|uh)$/i.test(next)) return ' ';
  if (FILLER_CLAUSE.test(next)) return null;
  if (FILLER_SUBJECT.test(prev) || FILLER_BE.test(prev)) return ' ';
  // A name that opens the quote, then its verb: "Abigail, um, thinks" -> "Abigail thinks".
  const story = ctx.story.text || ctx.text;
  const nameAt = start - prev.length;
  if (!prev2 && /^\p{Lu}/u.test(prev) && ctx.isSentenceStart(nameAt) && /(?:[^s]s|ed)$/.test(next)
    && (ctx.story.personAt(ctx.storyOffset + nameAt) || new RegExp(`\\b${prev}[ \\u00a0]+\\p{Lu}`, 'u').test(story))) return ' ';
  return null;
}

/** Text after a closing quote that reads as attribution: "…,” Lee said" or "…,” she said". */
const ATTRIBUTION_AFTER = new RegExp(`^[ \\u00a0]+(?:[a-z]|\\p{Lu}[\\p{L}'’-]*(?:[ \\u00a0]+\\p{Lu}[\\p{L}'’-]*){0,2}[ \\u00a0]+(?:said|says|${SAID_VERBS})\\b)`, 'u');

export const houseFillers: Rule = {
  id: 'house.fillers', pack: 'house', category: 'Quotes', title: 'Filler word',
  safe: true, inQuotes: 'only',
  reason: 'Take out um and uh when quoting someone.',
  why: 'Filler sounds from interview recordings make quotes hard to read. Removing them doesn’t change what the person said.',
  find(ctx, settings) {
    // Fillers in a row ("um, uh,") are one hit, so they become one ellipsis.
    const re = new RegExp(`(,[ \\u00a0]*)?\\b${FILLER}\\b(?:(?:,|\\.\\.\\.|…)?[ \\u00a0]+${FILLER}\\b)*(,|\\.\\.\\.|…)?([ \\u00a0]*)`, 'g');
    const ellipsis = settings.fillerStyle === 'ellipsis';
    const commaHint = 'Does a comma belong here once the filler is gone? Keep one if the sentence needs a pause there, like “When we lost, it hurt.” Drop both if not, like “I was nervous.”';
    return regexHits(ctx, re, (m) => {
      const [all, lead, trail, space] = m;
      const start = m.index;
      const end = start + all.length;
      const next = ctx.text[end] ?? '';

      // Right before a closing quote: “We won, um,” Lee said. -> “We won,” Lee said. (both filler styles)
      if (!space && /[”"]/.test(next)) {
        const attribution = ATTRIBUTION_AFTER.test(ctx.text.slice(end + 1, end + 60));
        const backTo = !lead && /[  ]$/.test(ctx.text.slice(0, start)) ? start - 1 : start;
        if (trail === ',' || ((lead || trail) && attribution)) return { start: backTo, end, replacement: ',' };
        if (trail) return { start: backTo, end, replacement: '', uncertain: true, hint: 'Does the quote need a comma or a period here once the filler is gone?' };
        return { start: backTo, end, replacement: '' };
      }

      const startsSentence = ctx.isSentenceStart(start);
      // AP doesn't open a quote with an ellipsis, so a filler that opens a quote is deleted in both styles.
      const opensQuote = /(?:^|[\s(—–-])"$|“$/.test(ctx.text.slice(Math.max(0, start - 2), start));
      if (ellipsis && !opensQuote) {
        if (!startsSentence && (lead || trail === ',')) {
          const sure = lead ? commaFillerFix(ctx, start, end) : null;
          return { start, end, replacement: lead ? ' ... ' : '... ', ...(sure ? {} : { uncertain: true, hint: commaHint }) };
        }
        return { start, end, replacement: lead ? ' ... ' : '... ' };
      }
      if (startsSentence && /[a-z]/.test(next)) {
        // "Um, so we" -> "So we": take the next letter too so it can be capitalized.
        return { start, end: end + 1, replacement: next.toUpperCase() };
      }
      if (lead && (trail || space)) {
        const sure = commaFillerFix(ctx, start, end);
        return sure ? { start, end, replacement: sure } : { start, end, replacement: ' ', uncertain: true, hint: commaHint };
      }
      if (lead) return { start, end, replacement: '' };
      if (trail === ',' && !startsSentence) {
        // "If you want um, we can go": the comma may be the sentence's.
        const sure = commaFillerFix(ctx, start, end);
        return sure === ' ' ? { start, end, replacement: '' } : { start, end, replacement: '', uncertain: true, hint: commaHint };
      }
      return { start, end, replacement: '' };
    });
  },
};

export const houseStutter: Rule = {
  id: 'house.stutter', pack: 'house', category: 'Quotes', title: 'Stutter in quote',
  safe: false, inQuotes: 'only',
  reason: 'This looks like a stutter from the recording.',
  why: '“I-I think” or “the the the” can usually be cleaned up. Some repeats are real English, like “that that,” so check before changing.',
  find(ctx) {
    return [
      ...regexHits(ctx, /\b([A-Za-z]{1,4})-\1\b/gi, (m) => {
        if (/^(so|no|bye|ha|tut|boo|uh|oh|hush|pom|tom)$/i.test(m[1])) return null;
        return hit(m, { replacement: m[1] });
      }),
      ...regexHits(ctx, /\b(\w+)(?:[ \u00a0]+\1\b){2,}/gi, (m) => hit(m, { replacement: m[1] })),
    ];
  },
};

// ---------------------------------------------------------------------------
// Numbers and dates
// ---------------------------------------------------------------------------

export const houseMoreThan: Rule = {
  id: 'house.more-than', pack: 'house', category: 'Numbers', title: '“More than” or “over”?',
  safe: false, inQuotes: 'skip',
  reason: 'Use more than when over means an amount.',
  why: 'An amount is how many or how much: more than 20 games, more than $1,200. ' +
    'Keep over for places and movement: the ball flew over the fence, she shot over two defenders.',
  find(ctx) {
    // A question, not a fix: "over two defenders" is a place, not an amount.
    return regexHits(ctx, /\b([Oo])ver[ \u00a0]+(\$?[\d,.]+|two|three|four|five|six|seven|eight|nine|ten|a dozen|a hundred|a thousand)\b(?![-–]\d)/g, (m) =>
      hit(m, { hint: `Is ${m[2]} an amount here? If so, use “${m[1] === 'O' ? 'More' : 'more'} than” instead of “${m[1]}ver.”` }));
  },
};

export const houseDecades: Rule = {
  id: 'house.decades', pack: 'house', category: 'Numbers', title: 'No apostrophe in plurals',
  safe: true, inQuotes: 'apply',
  reason: 'Apostrophes show possession, not plurals.',
  why: 'Write the 1960s and the ’90s, not the 1960’s.',
  find(ctx) {
    return regexHits(ctx, /(?<!\w)(\d{3}0|['’]\d0)['’]s\b/g, (m) => hit(m, { replacement: `${m[1].replace("'", '’')}s` }));
  },
};

export const houseAcronymPlural: Rule = {
  id: 'house.acronym-plural', pack: 'house', category: 'Punctuation', title: 'Plural or possessive?',
  safe: false, inQuotes: 'skip',
  reason: 'If this means more than one, drop the apostrophe.',
  why: 'Write he visited many UCs. Keep the apostrophe only for possession: the ASB’s budget.',
  find(ctx) {
    return regexHits(ctx, /\b([A-Z]{2,})['’]s\b/g, (m) => hit(m, { replacement: `${m[1]}s` }));
  },
};

const NUMBER_START_SAFE = /^(?:1[89]\d\d|20\d\d)(?![\d,.%])/;
export const houseNumeralStart: Rule = {
  id: 'house.numeral-start', pack: 'house', category: 'Numbers', title: 'Number starts a sentence',
  safe: false, inQuotes: 'skip',
  reason: 'Don’t start a sentence with a figure, except a year.',
  why: 'Write Thirty teachers went, or rewrite: The meeting drew 30 teachers. Years are the exception: 2001 was …',
  find(ctx) {
    return regexHits(ctx, /\b\d[\d,.]*%?/g, (m) => {
      if (!ctx.isSentenceStart(m.index)) return null;
      if (NUMBER_START_SAFE.test(ctx.text.slice(m.index))) return null;
      return hit(m, { hint: 'Spell it out or rewrite the sentence' });
    });
  },
};

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------

export const houseOneSpace: Rule = {
  id: 'house.one-space', pack: 'house', category: 'Punctuation', title: 'One space',
  safe: true, inQuotes: 'apply',
  reason: 'Use one space after a period, and between words.',
  why: 'Two spaces after a period is a typewriter habit. The B uses one.',
  find(ctx) {
    return regexHits(ctx, /(?<=\S)[ \u00a0]{2,}(?=\S)/g, (m) => hit(m, { replacement: ' ' }));
  },
};

export const houseExclamation: Rule = {
  id: 'house.exclamation', pack: 'house', category: 'Punctuation', title: 'No exclamation marks',
  safe: false, inQuotes: 'skip',
  reason: 'The B doesn’t use exclamation marks in stories.',
  why: 'Let the facts carry the excitement. A period works.',
  find(ctx) {
    return regexHits(ctx, /!+/g, (m) => hit(m, { replacement: '.' }));
  },
};

export const HOUSE_RULES: Rule[] = [
  houseGrades, houseVicePrincipal, houseAdviser, houseWebsite, houseUCSC, houseHonorifics, houseDoctor,
  houseSchoolName, houseRoom, houseJV, houseCoach, houseBlueDevils, houseMensWomens, houseRecords,
  houseSaidVerbs, houseSaidOrder, housePunctInsideQuotes, houseFillers, houseStutter, houseMoreThan,
  houseDecades, houseAcronymPlural, houseNumeralStart, houseOneSpace, houseExclamation,
];
