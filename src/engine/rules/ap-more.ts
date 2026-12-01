// More AP rules, from docs/ap-rule-notes.md (checked against the 58th edition) and published
// reports of its changes. Reasons are written in our own words.

import type { Rule } from '../types';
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

export const apSerialComma: Rule = {
  id: 'ap.serial-comma', pack: 'ap', category: 'Punctuation', title: 'No comma before “and”',
  safe: false, inQuotes: 'apply',
  reason: 'A simple list has no comma before and or or.',
  why: 'Write red, white and blue. Keep the last comma only when the list is confusing without it.',
  find(ctx) {
    return regexHits(ctx, /(?<=\b[A-Za-z’'-]+, )([A-Za-z’'-]+),(?= (?:and|or) [A-Za-z“"])/g, (m) => {
      if (NOT_A_LIST.has(m[1].toLowerCase())) return null;
      return { start: m.index, end: m.index + m[0].length, replacement: m[1] };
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

export const AP_MORE_RULES: Rule[] = [apSmallNumbers, apMillions, apGradeHyphen, apSerialComma, apSeasons, apChildcare, apSpelling];
