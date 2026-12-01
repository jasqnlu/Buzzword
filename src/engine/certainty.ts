// The last gate before a fix becomes a Docs suggestion. A rule can be right almost always and
// still be wrong here ("Black Friday, Nov. 27"), so anything that might be a name, a title, a
// speaker's own words or another meaning stays in the panel as a card. Nothing stops being flagged.

import type { Hit, TextContext } from './types';

/** Changing these words inside a quote would change what the speaker said. */
const WORD_CHOICE = new Set(['house.grade-names', 'house.vice-principal', 'house.jv', 'house.adviser', 'ap.money']);
/** Spellings that are often part of a proper name when capitalized mid-sentence. */
const MAYBE_NAME = new Set(['ap.ok', 'ap.toward', 'ap.email', 'ap.healthcare', 'ap.asylum-seeker', 'ap.grade-hyphen',
  'house.adviser', 'house.website', 'house.vice-principal', 'house.jv', 'house.grade-names']);
/** A capitalized word right after these usually means a name: "Oct. 7th Foundation", "5 AM Club". */
const NAME_AFTER = new Set(['ap.date-ordinal', 'ap.month-abbrev', 'ap.month-spelled', 'ap.month-year', 'ap.times', 'ap.millions', 'ap.percent', 'ap.money', 'house.ucsc', 'house.noon-midnight']);
const CALENDAR = /^(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day|^(?:Jan|Feb|March|April|May|June|July|Aug|Sept|Oct|Nov|Dec)/;
const SMALL_WORDS = /^(?:a|an|and|as|at|but|by|for|from|in|of|on|or|the|to|with)$/i;
/** Verbs that only report speech. The others carry meaning ("claimed") or an action ("laughed"). */
const PLAIN_SPEECH = new Set(['explained', 'stated', 'commented', 'remarked', 'noted', 'mentioned', 'replied', 'responded', 'answered']);

/** Inside quotation marks that hold a title ("Okay Computer") or single words, not a spoken sentence. */
export function inTitle(ctx: TextContext, start: number, end: number): boolean {
  if (!ctx.inQuote(start)) return false;
  const open = Math.max(ctx.text.lastIndexOf('“', start), ctx.text.lastIndexOf('"', start - 1));
  const tail = ctx.text.slice(end).search(/[”"]/);
  if (open < 0 || tail < 0) return false;
  const words = ctx.text.slice(open + 1, end + tail).match(/[A-Za-z0-9’'.-]+/g) ?? [];
  return words.length <= 8 && words.every((w) => /^[A-Z0-9]/.test(w) || SMALL_WORDS.test(w));
}

export function isUncertain(ctx: TextContext, id: string, hit: Hit): boolean {
  if (hit.uncertain) return true;
  const { text } = ctx;
  const original = text.slice(hit.start, hit.end);
  const before = text.slice(Math.max(0, hit.start - 40), hit.start);
  const after = text.slice(hit.end, hit.end + 40);
  const nextWord = /^[ \u00a0]+([A-Z][A-Za-z]*)/.exec(after)?.[1];
  const prevWord = /([A-Za-z’']+)[ \u00a0]+$/.exec(before)?.[1];

  if (!['house.one-space', 'house.punct-inside-quotes', 'ap.ellipsis'].includes(id) && inTitle(ctx, hit.start, hit.end)) return true;
  if (WORD_CHOICE.has(id) && ctx.inQuote(hit.start)) return true;
  if (MAYBE_NAME.has(id) && /^[A-Z]/.test(original) && (!ctx.isSentenceStart(hit.start) || (nextWord && id !== 'ap.ok'))) return true;
  if (NAME_AFTER.has(id) && nextWord && nextWord !== 'I' && !CALENDAR.test(nextWord) && !/\.$/.test(original)) return true;

  switch (id) {
    case 'ap.date-ordinal': return /^[ \u00a0-]*grade/.test(after); // "May 3rd graders enter?"
    case 'ap.percent': return after.startsWith('-');
    case 'ap.money': return /^,?[ \u00a0]+(?:and[ \u00a0]+)?\d+[ \u00a0]+cents/.test(after);
    case 'ap.state-names': return /^[A-Z]{2}$/.test(original); // MA, PA and CA are also degrees and jobs
    // "In 2026 Main Street closed", and "100 West Place Street" where West is part of the name.
    case 'ap.addresses': return /^(?:1[89]|20)\d\d\s/.test(original) || /^\d+\s+(?:North|South|East|West)\s+[A-Z]/.test(original);
    case 'house.noon-midnight': return /midnight/.test(hit.replacement ?? ''); // which day is it?
    case 'house.vice-principal': return !/^vice-principal/i.test(original); // other schools do have assistant principals
    case 'house.coach-lower': return /^Coach$/.test(original) || prevWord === 'a';
    case 'house.blue-devils': return /['’]s$/.test(original) || !/[BD]/.test(original);
    case 'house.said-verbs': return !PLAIN_SPEECH.has(original);
    case 'house.weekday-with-date': return !!prevWord && (/^(?:last|next|this|that|past|every|each|the|a)$/i.test(prevWord) || (/^[A-Z]/.test(prevWord) && prevWord !== 'On')); // "Black Friday", "next Tuesday, Dec. 8"
    case 'house.decades': return !/\bthe[ \u00a0]+(?:early |mid-|late )?$/i.test(before) || !/^(?:[.,;:)”"]|[ \u00a0]+(?:and|or)\b|\s*$)/.test(after);
    case 'house.fillers': {
      // Only a filler set off by a comma is surely a filler: "I think, um, we" or "Um, so we".
      const body = original + after;
      return /hmm|erm/i.test(original) || /^[,\s]*(?:[A-Za-z]+)-/.test(body) || !/^[ \u00a0]*,|^[A-Za-z]+(?:,|\.\.\.|…)/.test(original) || /\b(?:word|said|say|says|sound|‘)[ \u00a0]*$/.test(before);
    }
    default: return false;
  }
}
