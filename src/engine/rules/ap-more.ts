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
    // "$1,500,000.00" -> "$1.5 million": zero cents on dollars go too. Without a $, ".00" isn't money, so leave it.
    return regexHits(ctx, /(?<![\d,.])(\$?)(\d{1,3}),(\d)00,000(,000)?(\.00)?(?![\d]|,\d|\.\d)/g, (m) =>
      m[5] && !m[1] ? null : changed(m.index, m[0], `${m[1]}${m[2]}${m[3] === '0' ? '' : `.${m[3]}`} ${m[4] ? 'billion' : 'million'}`));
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

// More words that end an introduction, and openings like "Asked about it," or "Given the rules,".
const MORE_INTRO = /^(?:sometimes|besides|afterwards|nevertheless|regardless|perhaps|always|nowadays|unless|whereas|whether|where|wherever|whenever|so|but|and|or|yet|even|just|only|not|of|across|around|beyond|near|inside|outside|behind|beside|toward|towards|against|within|upon|into|onto|past|above|below|beneath|amid|except|including|up|down|out|off|back|away|ahead|most|some|many|two|three|four|five|six|seven|eight|nine|ten|thanks|seconds|minutes|hours|days|weeks|months|years|moments|decades|given|known|shown|taken|seen|written|chosen|born|[a-z]+ed|[a-z]+ing)$/i;
const PLURAL_WORD = /^[a-z’'-]{2,}(?<![siu’'])s$/i;
const NOT_PLURAL = /^(?:has|was|does|is|his|its|us|yes|this|thus|always|news|series|means|whereas|perhaps|sometimes|besides)$/i;
// "sorted, boxed and delivered the cans," "washes, tags and hangs about," "a pizza lunch, a movie day and a trophy made."
const GOING_ON = /(?<![\p{L}’'-])(an? [a-z’'-]+(?: [a-z’'-]+)?|[A-Za-z’'-]+), (an? [a-z’'-]+(?: [a-z’'-]+)?|[a-z’'-]+) (?:and|or) ((?:an? |the )?[a-z’'-]+)(?= [a-z0-9])/gu;

/** Do the three items have one clear shape, so the first comma can't end an introduction? */
function sameShape(first: string, middle: string, last: string, afterOf: boolean): boolean {
  const withA = (w: string) => /^an? /.test(w);
  if (withA(first) && withA(middle) && withA(last)) return true; // a pizza lunch, a movie day and a trophy
  if (first.includes(' ') || middle.includes(' ')) return false;
  const plural = (w: string) => PLURAL_WORD.test(w) && !NOT_PLURAL.test(w);
  if (plural(first) && plural(middle) && (last.includes(' ') || plural(last))) return true; // scenes, songs and a short film
  if (last.includes(' ')) return false;
  if ([first, middle, last].every((w) => /^[a-z’'-]{2,}ed$/i.test(w))) return true; // sorted, boxed and delivered
  return afterOf; // racks of denim, flannel and corduroy
}

/** Three or more of one kind: the earlier items, then the one before and or or. */
const listOf = (item: string, after: string) =>
  new RegExp(`(?<![\\p{L}\\p{N}’'-])((?:${item},[ \\u00a0]){1,10}?)(${item})(?=[ \\u00a0](?:and|or)[ \\u00a0]${item}${after})(?<!black(?=[ \\u00a0]and[ \\u00a0]white))`, 'gu');
const words = (list: string) => `(?:${list.split(' ').join('|')})`;
const COLORS = words('red orange yellow green blue purple pink black white gray brown gold silver bronze maroon navy teal');
const SIZES = words('tiny small medium large extra-large big huge short tall long wide narrow');
const PLURAL = `[ \\u00a0](?!(?:was|has|does|always|means|looks)\\b)[a-z]{2,}(?<![sui])s(?![\\p{L}\\p{N}’'-])`;
const PERSON = `(?:co-)?${words([...ROLES].join(' '))}[ \\u00a0]\\p{Lu}[\\p{L}’'-]+[ \\u00a0]\\p{Lu}[\\p{L}’'-]+(?![\\p{L}\\p{N}’'-])`;

/** A whole sentence so far that is only a plain subject and a verb, so the first comma can't end an introduction. */
const opening = (verbs: string) => new RegExp('(?:(?:He|She|They|We|I|You|It|Everyone)|' +
  '(?!(?:Besides|Perhaps|Always|Sometimes|Unless|Whereas|Afterwards|Regardless) )[A-Z][a-z]+s|' +
  '(?:The|A|An|Our|Their|His|Her|My|Its)(?: (?!(?:day|night|week|month|year|time|moment|minute|second|instant|morning|season|way|more)\\b)[a-z]+){1,2}?)' +
  `(?: (?:have|has|had|were|are|was))?(?: also)? ${words(verbs)}(?: (?:some|an?|the))? $`);
const MET = opening('met interviewed thanked named chose elected picked selected invited honored joined featured beat');
const WORE = opening('wore wear wears wearing bought sold bring brings brought made had have has gave got waved painted');
// One kind per list, and black and white can be one thing: "large, black and white photos."
const SURE_LISTS: Array<[RegExp, RegExp]> = [
  [listOf(COLORS, PLURAL), WORE], [listOf(SIZES, PLURAL), WORE], [listOf(PERSON, '(?![ \\u00a0]\\p{Lu})'), MET],
];

/** Does the sentence so far fit? A subject after "Rev." or "U.S." may not be its start. */
function opens(ctx: TextContext, at: number, re: RegExp): boolean {
  const from = Math.max(0, at - 120);
  const m = re.exec(ctx.text.slice(from, at).replace(/ /g, ' '));
  if (!m) return false;
  const start = from + m.index;
  return ctx.isSentenceStart(start) && !/(?:\b[A-Z][a-z]{0,4}|\.[A-Z])\.\s$/.test(ctx.text.slice(Math.max(0, start - 12), start));
}

/** House style, decided Nov. 30, 2026. AP leaves this comma out. */
export const houseOxfordComma: Rule = {
  id: 'house.oxford-comma', pack: 'house', category: 'Punctuation', title: 'Oxford comma?',
  safe: false, inQuotes: 'apply',
  reason: 'It needs one if this is a list of three or more separate things.',
  why: 'Counts as a list: three or more separate things in a row, like red, white, and blue or sorted, boxed, and delivered. ' +
    'Not a list: an introduction before the first comma (After practice, players and coaches left), a description after a name (Maya Brooks, a junior and captain), ' +
    'or two words that make one thing (black and white photos). The B uses the Oxford comma, though AP doesn’t.',
  find(ctx) {
    const sure = SURE_LISTS.flatMap(([re, before]) => regexHits(ctx, re, (m) => {
      if (!opens(ctx, m.index, before)) return null;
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
    const going = regexHits(ctx, GOING_ON, (m) => {
      const [, first, middle, last] = m;
      const sentence = ctx.text.slice(0, m.index).split(/[.!?]\s+|\n|[“"”]/).pop()!;
      if (sentence.includes(',') || /[;:—]/.test(sentence)) return null;
      const opening = (sentence.trim().split(/\s+/)[0] || first.split(' ')[0]).replace(/,$/, '');
      const opensWithFirst = sentence.trim() === '';
      // "Now he washes, tags and hangs": an adverb, then a subject, isn't an introduction.
      const subjectNext = /^\S+\s+(?:he|she|they|we|i|you)\s/i.test(sentence.trim() + ' ') && /^(?:now|then|today|tonight|yesterday|tomorrow|still|also|[a-z]+ly)$/i.test(opening);
      if (!opensWithFirst && !subjectNext && (INTRO.test(opening) || MORE_INTRO.test(opening))) return null;
      if (opensWithFirst && (INTRO.test(first) || MORE_INTRO.test(first) || /[A-Z]/.test(middle + last))) return null;
      if (!opensWithFirst && /[A-Z]/.test(first)) return null;
      const bare = (w: string) => w.replace(/^(?:an?|the) /, '').split(' ')[0].toLowerCase();
      if ([first, middle, last].some((w) => NOT_A_LIST.has(bare(w))) || /^(?:which|who|whose|where|when|but|so|not|he|she|they|it|we|you|i)$/.test(bare(middle))) return null;
      if (!sameShape(first, middle, last, /\bof $/.test(sentence))) return null;
      const start = m.index + first.length + 2;
      return { start, end: start + middle.length, replacement: `${middle},` };
    });
    // A question, not a fix: Buzzword can't always tell a list from an introduction or a description.
    return [...sure, ...ends, ...going].map(({ start, end }) => {
      const item = ctx.text.slice(start, end);
      const rest = /^[ \u00a0](?:and|or)[ \u00a0](?:(?:the|a|an)[ \u00a0])?[\p{L}’'-]+/u.exec(ctx.text.slice(end))?.[0] ?? '';
      return { start, end: end + rest.length, hint: `Does this need an Oxford comma? If it’s a list, add a comma after “${item}.”` };
    });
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

/** Hand lookup, Dec. 15, 2026: vice titles are two words with no hyphen. Vice principal is house.vice-principal's. */
export const apVice: Rule = {
  id: 'ap.vice', pack: 'ap', category: 'People', title: 'No hyphen after vice',
  safe: true, inQuotes: 'apply',
  reason: 'Vice titles are two words, with no hyphen.',
  why: 'Write vice president, vice chair and vice chancellor, not vice-president. Vice on its own (a vice-like grip) and vice versa aren’t titles.',
  find(ctx) {
    // Only the hyphen changes, so each word keeps its capital: Vice-President -> Vice President.
    return regexHits(ctx, /(?<![\w@#/.-])(vice)-(president|chancellor|chair(?:wo)?m[ae]n|chairpersons?|chairs?)(s?)(?![\w-])/gi, (m) =>
      changed(m.index, m[0], `${m[1]} ${m[2]}${m[3]}`));
  },
};

const feet = (n: string) => `${n} ${n === '1' ? 'foot' : 'feet'}`;
const inches = (n: string) => `${n} ${n === '1' ? 'inch' : 'inches'}`;
/** Hand lookup, Dec. 15, 2026: heights use figures and spelled-out units, hyphenated before a noun. */
export const apHeights: Rule = {
  id: 'ap.heights', pack: 'ap', category: 'Numbers', title: 'Write out heights',
  safe: false, inQuotes: 'apply', quiz: false,
  reason: 'Spell out feet and inches instead of using marks.',
  why: 'Write 6 feet, 2 inches tall, or a 6-foot-2-inch player before a noun. Not 6\'2". ' +
    'Marks after a number can mean other things too, like minutes and seconds, so check that it’s a height.',
  find(ctx) {
    // 6'2", 6’2”, 5′11″, 6' 2", 6'2, 6''... and feet alone: 6'. Never 1990's or '90s: no digit or letter before.
    return regexHits(ctx, /(?<![\w.,:$'’‘′])(\d{1,2})[  ]?['’′](?:[  ]?(\d{1,2}(?:\.\d+)?)(?:[  ]?(?:["”″]|['’′]{2}))?)?(?![\w'’′"”″])/g, (m) => {
      const [, ft, inch] = m;
      if (inch && Number(inch) >= 12) return null; // 3' 26" is minutes and seconds, not a height
      if (!inch) {
        // Feet alone: a ’ after a number may close a single quote (‘Score 6’) instead.
        const open = ctx.text.lastIndexOf('‘', m.index);
        if (open >= 0 && !ctx.text.slice(open, m.index).includes('’') && !/\n/.test(ctx.text.slice(open, m.index))) return null;
      }
      const whole = inch && Number(inch) !== 0;
      const tall = whole ? `${feet(ft)}, ${inches(inch)} tall` : `${feet(ft)} tall`;
      const noun = whole ? `a ${ft}-foot-${inch}-inch player` : `a ${ft}-foot player`;
      return { start: m.index, end: m.index + m[0].length, hint: `Is this a height? Write it out: “${tall},” or “${noun}” before a noun.` };
    });
  },
};

export const AP_MORE_RULES: Rule[] = [apSmallNumbers, apMillions, apGradeHyphen, houseOxfordComma, apSeasons, apChildcare, apSpelling, apVice, apHeights];
