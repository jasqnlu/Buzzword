// Links, email addresses and social handles are not prose: no rule may edit them.

// Top-level domains a bare address (no scheme or www) must end in. Lowercase only, so
// "U.S." or "the gym.Then" never look like a domain.
const TLDS = 'com|org|net|edu|gov|mil|io|co|ly|us|uk|ca|au|de|fr|jp|info|biz|app|dev|ai|gg|tv|fm|xyz|k12';

const PATTERNS: RegExp[] = [
  // Scheme or www: runs to the next space.
  /\b(?:https?|ftp):\/\/\S+/gi,
  /(?<![\w./@-])www\.[A-Za-z0-9-]+\.\S+/gi,
  // Email addresses.
  /(?<![\w.+-])[A-Za-z0-9][\w.+-]*@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g,
  // Bare domains with a known TLD, and any path after them: bhsathletics.org/jv, bit.ly/x
  new RegExp(`(?<![\\w./@-])(?:[A-Za-z0-9-]+\\.)+(?:${TLDS})(?![A-Za-z0-9-])(?::\\d+)?(?:/\\S*)?`, 'g'),
  // Social handles: @burlingame.jv
  /(?<![\w@])@[A-Za-z0-9_](?:[A-Za-z0-9_.]*[A-Za-z0-9_])?/g,
];

// Punctuation that ends the sentence, not the link.
const TRAILING = /[.,;:!?)\]}”"’'…]+$/;

/** Spans of URLs, email addresses and @handles in the text, as [start, end). */
export function findProtectedSpans(text: string): Array<[number, number]> {
  const spans: Array<[number, number]> = [];
  for (const re of PATTERNS) {
    re.lastIndex = 0;
    for (const m of text.matchAll(re)) {
      let value = m[0];
      // Keep a closing bracket that pairs with one inside the link.
      const trimmed = value.replace(TRAILING, '');
      value = trimmed + (value.slice(trimmed.length).startsWith(')') && trimmed.includes('(') ? ')' : '');
      if (value.length > 0) spans.push([m.index, m.index + value.length]);
    }
  }
  return spans.sort((a, b) => a[0] - b[0]);
}

// All-caps lines are headlines (or kickers and labels): the user decided (2026-12-14) that
// Buzzword leaves them alone. A line counts when it has at least two words of two or more
// letters (or is one such word on its own) and at most 10% of its letters are lowercase,
// which allows a stray "a.m." but keeps "The PTA met at 6pm." checked.
const CAPS_MAX_LOWER_SHARE = 0.1;

/** True when the line reads as an all-caps headline. */
export function isCapsLine(line: string): boolean {
  const words = line.match(/\p{L}{2,}/gu) ?? [];
  if (words.length === 0) return false;
  const upper = (line.match(/\p{Lu}/gu) ?? []).length;
  const lower = (line.match(/\p{Ll}/gu) ?? []).length;
  if (upper === 0) return false;
  if (words.length === 1) return lower === 0;
  return lower / (upper + lower) <= CAPS_MAX_LOWER_SHARE;
}

/** Spans of all-caps lines in the text (lines split on \n), as [start, end). */
export function findCapsLineSpans(text: string): Array<[number, number]> {
  const spans: Array<[number, number]> = [];
  let start = 0;
  for (const line of text.split('\n')) {
    if (isCapsLine(line)) spans.push([start, start + line.length]);
    start += line.length + 1;
  }
  return spans;
}
