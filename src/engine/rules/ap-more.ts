// More rules, from docs/ap-rule-notes.md (checked against the 58th edition) and published
// reports of its changes. Reasons are written in our own words.

import type { Rule, TextContext } from '../types';
import { ROLES } from '../story-words';
import { SMALL_NUMBER_WORDS, changed, matchCase, regexHits } from './helpers';

export const apSmallNumbers: Rule = {
  id: 'ap.small-numbers', pack: 'ap', category: 'Numbers', title: 'Spell out one to nine',
  safe: false, inQuotes: 'apply',
  reason: 'Spell out one through nine; use figures for 10 and up.',
  why: 'Write three judges and 12 judges. Ages, money, percentages, measurements, times and scores always use figures: a 5-year-old, $3, 6 miles.',
  find(ctx) {
    // Only things you count. Measurements, ages and scores keep their figures, so they aren't listed.
    const things = 'adjudicators|athletes|awards|bands|books|buses|candidates|chapters|classes|clubs|coaches|counselors|events|families|friends|games|goals|judges|matches|members|musicians|performances|performers|players|projects|questions|schools|seniors|juniors|sophomores|freshmen|songs|speakers|staff members|students|teachers|teams|tournaments|trophies|volunteers|weeks|months';
    return regexHits(ctx, new RegExp(`(?<![\\d$.,:/#–-])(?<!\\b(?:No\\.|to|and|or|chapter|grade|room|page|by) )\\b([1-9]) (?=(?:[a-z]+ )?(?:${things})\\b)`, 'gi'), (m) => {
      if (ctx.isSentenceStart(m.index)) return null; // the numeral-start rule covers these
      return { start: m.index, end: m.index + 1, replacement: SMALL_NUMBER_WORDS[Number(m[1])] };
    });
  },
};

export const apMillions: Rule = {
  id: 'ap.millions', pack: 'ap', category: 'Numbers', title: 'Millions and billions',
  safe: true, inQuotes: 'apply',
  reason: 'Use the word million or billion instead of a row of zeros.',
  why: 'Write $4 million, not $4,000,000, and 2.5 million people, not 2,500,000 people.',
  find(ctx) {
    return regexHits(ctx, /(?<![\d,.])(\$?)(\d{1,3}),(\d)00,000(,000)?(?![\d]|,\d|\.\d)/g, (m) =>
      changed(m.index, m[0], `${m[1]}${m[2]}${m[3] === '0' ? '' : `.${m[3]}`} ${m[4] ? 'billion' : 'million'}`));
  },
};

export const apGradeHyphen: Rule = {
  id: 'ap.grade-hyphen', pack: 'ap', category: 'People', title: 'No hyphen in grades',
  safe: true, inQuotes: 'apply',
  reason: 'Grades don’t take a hyphen.',
  why: 'Write first grader and fifth grade class, not first-grader or fifth-grade class. (In high school, The B uses freshman, sophomore, junior and senior.)',
  find(ctx) {
    return regexHits(ctx, /\b(first|second|third|fourth|fifth|sixth|seventh|eighth|1st|2nd|3rd|[4-8]th)-(grade(?:rs?)?)\b(?!-)/gi, (m) =>
      changed(m.index, m[0], `${m[1]} ${m[2]}`));
  },
};

// A middle word that isn't a list item: "Lee, however, and ..." or "Reno, Nevada, and ...".
const NOT_A_LIST = new Set(('however though too then instead again meanwhile also yes no please therefore finally ' +
  'alabama alaska arizona arkansas california colorado connecticut delaware florida georgia hawaii idaho illinois indiana iowa kansas ' +
  'kentucky louisiana maine maryland massachusetts michigan minnesota mississippi missouri montana nebraska nevada ohio oklahoma oregon ' +
  'pennsylvania tennessee texas utah vermont virginia washington wisconsin wyoming canada mexico france england japan china italy spain germany').split(' '));

// A sentence that opens with one of these has a comma after its introduction: "After practice, players and coaches left."
const INTRO = /^(?:after|before|during|in|on|at|for|with|without|when|while|as|if|since|because|although|though|once|until|by|from|despite|like|unlike|this|last|next|today|tonight|yesterday|tomorrow|now|then|here|there|first|second|finally|instead|meanwhile|also|yes|no|still|however|[a-z]+ly|to|under|over|through|throughout|along|among|between|every|each|one|following|according)$/i;

/** Three or more of one kind: the earlier items, then the one before and or or. */
const listOf = (item: string, after: string, first = item) =>
  new RegExp(`(?<![\\p{L}\\p{N}’'-])(${first},[ \\u00a0](?:${item},[ \\u00a0]){0,9}?)(${item})(?=[ \\u00a0](?:and|or)[ \\u00a0]${item}${after})`, 'gu');
const words = (list: string) => `(?:${list.split(' ').join('|')})`;
const COLORS = words('red orange yellow green blue purple pink black white gray brown gold silver bronze maroon navy teal');
const SIZES = words('tiny small medium large extra-large big huge short tall long wide narrow');
/** The first word of a sentence has a capital. */
const eitherCase = (list: string) => list.replace(/(?<=[:|])[a-z]/g, (c) => `[${c.toUpperCase()}${c}]`);
const PLURAL = `[ \\u00a0](?!(?:was|has|does|always|means|looks)\\b)[a-z]{2,}(?<![sui])s(?![\\p{L}\\p{N}’'-])`;
const PERSON = `(?:co-)?(?:${[...ROLES].join('|')})[ \\u00a0]\\p{Lu}[\\p{L}’'-]+[ \\u00a0]\\p{Lu}[\\p{L}’'-]+(?![\\p{L}\\p{N}’'-])`;
// One kind per list: in "large, black and white photos," black and white is one thing.
const SURE_LISTS = [
  ...[COLORS, SIZES].map((list) => listOf(list, PLURAL, eitherCase(list))),
  listOf(PERSON, '(?![ \\u00a0]\\p{Lu})'),
];
const CONJUNCTION = /\b(?:after|before|when|whenever|while|as|if|since|because|although|though|once|until|unless|that)\b/i;

/** "When the flag is red, white and blue shirts sell": the first comma may end an introduction. */
function maybeIntro(ctx: TextContext, at: number): boolean {
  const clause = ctx.text.slice(0, at).split(/[!?:;,]\s+|(?<!\b(?:Mrs?|Ms|Dr|St|[A-Z]))\.\s+(?=\p{Lu})|\n|[“"”]/u).pop()!.trim();
  return CONJUNCTION.test(clause) || INTRO.test(clause.split(/\s+/)[0]) || /^(?:thanks|from|beside|alongside|[a-z]+(?:ed|ing))\b/i.test(clause);
}

/** House style, decided Nov. 30, 2026. AP leaves this comma out. */
export const houseOxfordComma: Rule = {
  id: 'house.oxford-comma', pack: 'house', category: 'Punctuation', title: 'Oxford comma',
  safe: false, inQuotes: 'apply',
  reason: 'In a list of three or more, put a comma before and or or.',
  why: 'Write red, white, and blue. The B uses the Oxford comma, though AP doesn’t.',
  find(ctx) {
    const sure = SURE_LISTS.flatMap((re) => regexHits(ctx, re, (m) => {
      if (maybeIntro(ctx, m.index) || (/^[A-Z]/.test(m[0]) && !ctx.isSentenceStart(m.index))) return null;
      const start = m.index + m[1].length;
      return { start, end: start + m[2].length, replacement: `${m[2]},` };
    }));
    const ends = regexHits(ctx, /(?<=\b([A-Za-z’'-]+), )((?:the |a |an )?[A-Za-z’'-]+)(?= (?:and|or) (?:the |a |an )?([A-Za-z’'-]+)(?:[.,;:?!”"]|$))/gm, (m) => {
      const [, first, middle, last] = m;
      const word = middle.replace(/^(?:the|a|an) /, '');
      if (NOT_A_LIST.has(word.toLowerCase()) || NOT_A_LIST.has(first.toLowerCase())) return null;
      const opening = ctx.text.slice(0, m.index).split(/[.!?]\s+|\n|[“"”]/).pop()!.trim().split(/\s+/)[0].replace(/,$/, '');
      if (INTRO.test(opening)) return null;
      // Names go with names and plain words with plain words; "Lee, freshman and captain" is a description, not a list.
      const caps = [first, word, last].map((w) => /^[A-Z]/.test(w));
      if (!(caps[0] === caps[1] && caps[1] === caps[2])) return null;
      if (/ing$/.test(word) && /ing$/.test(last) && !/ing$/.test(first)) return null; // "left, smiling and waving"
      if (/^(?:which|who|whose|where|when|but|so|not|he|she|they|it|we|you)$/i.test(word)) return null;
      return { start: m.index, end: m.index + m[0].length, replacement: `${middle},` };
    });
    return [...sure, ...ends];
  },
};

export const apSeasons: Rule = {
  id: 'ap.seasons', pack: 'ap', category: 'Dates', title: 'Seasons are lowercase',
  safe: false, inQuotes: 'apply',
  reason: 'Seasons are lowercase unless they’re part of a name.',
  why: 'Write in the fall and spring 2027. Capitalize a season only inside a formal name, like the Winter Olympics.',
  find(ctx) {
    return regexHits(ctx, /(?<=\b(?:in|during|this|last|next|the|since|until|every|each|by) )(Spring|Summer|Fall|Winter)\b(?![ -][A-Z]|-)/g, (m) =>
      ({ start: m.index, end: m.index + m[0].length, replacement: m[0].toLowerCase() }));
  },
};

export const apChildcare: Rule = {
  id: 'ap.childcare', pack: 'ap', category: 'Words', title: 'Childcare and daycare',
  safe: false, inQuotes: 'apply',
  reason: 'Childcare and daycare are each one word.',
  why: 'AP closed these up in its 58th edition, along with healthcare.',
  find(ctx) {
    return regexHits(ctx, /\b(child|day)[ -]care\b/gi, (m) => changed(m.index, m[0], matchCase(m[0], `${m[1].toLowerCase()}care`)));
  },
};

const SPELLINGS: Array<[RegExp, string]> = [
  [/\balright\b/gi, 'all right'],
  [/\bbarbeque\b/g, 'barbecue'],
  [/\bfarmer[’']?s[’'] market|\bfarmer[’']s market/g, 'farmers market'],
  [/(?<=[a-z,] )Internet\b(?! [A-Z])/g, 'internet'],
  [/\bcell[ -]phone/gi, 'cellphone'],
  [/\bweb[ -]page/gi, 'webpage'],
  [/\bt-shirt/g, 'T-shirt'],
];
export const apSpelling: Rule = {
  id: 'ap.spelling', pack: 'ap', category: 'Words', title: 'AP spelling',
  safe: false, inQuotes: 'apply',
  reason: 'This word has a set spelling.',
  why: 'Write all right, barbecue, farmers market, internet, cellphone, webpage and T-shirt.',
  find(ctx) {
    return SPELLINGS.flatMap(([re, to]) => regexHits(ctx, re, (m) =>
      changed(m.index, m[0], to === 'internet' ? to : matchCase(m[0], to))));
  },
};

export const AP_MORE_RULES: Rule[] = [apSmallNumbers, apMillions, apGradeHyphen, houseOxfordComma, apSeasons, apChildcare, apSpelling];
