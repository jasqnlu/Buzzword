// Alert-only rules from public AP summaries and The B's own guide. The AP ones were checked by
// hand in the Stylebook (Nov. 30, 2026); see docs/ap-rule-notes.md. They stay alerts because a
// pattern can't always tell a word from part of a name. Wording is ours.

import type { Category, Hit, Pack, QuoteMode, Rule, TextContext } from '../types';
import { inTitle } from '../certainty';
import { capitalize, changed, inNamedGroup, regexHits } from './helpers';

type Fix = string | ((m: RegExpExecArray, ctx: TextContext) => string | null);
const NUM: Record<string, string> = { one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9' };
const TENS: Record<string, string> = { ten: '10', twenty: '20', thirty: '30', forty: '40', fifty: '50', sixty: '60', seventy: '70', eighty: '80', ninety: '90' };
const TEENS: Record<string, string> = { ten: '10', eleven: '11', twelve: '12', thirteen: '13', fourteen: '14', fifteen: '15', sixteen: '16', seventeen: '17', eighteen: '18', nineteen: '19' };
const AGES = [...Object.keys(NUM), ...Object.keys(TEENS)].join('|');
const NUMS = Object.keys(NUM).join('|');
/** Not the tail of a bigger number: twenty-six, one hundred five. */
const WHOLE = '(?<![A-Za-z]-)(?<!\\b(?:hundred|thousand|and) )\\b';
/** A figure can't start a sentence, so leave spelled-out numbers there alone. */
const figure = (word: string, at: number, ctx: TextContext) => (ctx.isSentenceStart(at) ? null : { ...NUM, ...TENS, ...TEENS }[word.toLowerCase()] ?? null);

/** Not in the Hive: a hard topic, a fix that would rewrite a quote, and house rules still being tried out. */
const NO_QUIZ = new Set(['ap.suicide', 'ap.brackets', 'house.class-names', 'house.who-that', 'house.group-it', 'house.mix-ups']);

function card(id: string, category: Category, title: string, reason: string, why: string, inQuotes: QuoteMode, fixes: Array<[RegExp, Fix]>, hint?: string): Rule {
  return {
    id, category, title, reason, inQuotes, pack: id.split('.')[0] as Pack, safe: false, why,
    ...(NO_QUIZ.has(id) ? { quiz: false as const } : {}),
    find: (real) => {
      // Nonbreaking spaces count as spaces; same length, so offsets still line up.
      const ctx = { ...real, text: real.text.replace(/\u00a0/g, ' ') };
      return fixes.flatMap(([re, to]) => regexHits(ctx, re, (m): Hit | null => {
        if (id !== 'ap.no-en-dash' && inTitle(ctx, m.index, m.index + m[0].length)) return null;
        const out = typeof to === 'string' ? cased(m, ctx, to) : to(m, ctx);
        if (out === null) return null;
        return hint ? { start: m.index, end: m.index + m[0].length, hint } : changed(m.index, m[0], out);
      }));
    },
  };
}

/** Lowercase fixes: capital at a sentence start, and leave names ("the Endzone Club") and ALL CAPS alone. */
function cased(m: RegExpExecArray, ctx: TextContext, to: string): string | null {
  if (!/^[a-z]/.test(to) || !/^[A-Z]/.test(m[0])) return ctx.isSentenceStart(m.index) ? capitalize(to) : to;
  const after = ctx.text.slice(m.index + m[0].length);
  if (/^[A-Z][A-Z -]+$/.test(m[0]) || /^[a-z]* [A-Z]/.test(after)) return null;
  return ctx.isSentenceStart(m.index) ? capitalize(to) : to;
}

/** "Pre-season" and "Pre-Season" join; "Post-Warriors" and "PRE-SEASON" stay as they are. */
const prefix = (m: RegExpExecArray, ctx: TextContext) =>
  (/^[a-z]+-[A-Z]|^[A-Z]{2}/.test(m[0]) ? null : cased(m, ctx, m[0].replace('-', '').toLowerCase()));
const lower = (m: RegExpExecArray, ctx: TextContext) => (ctx.isSentenceStart(m.index) ? null : m[0].toLowerCase());
const jobTitle = (m: RegExpExecArray, ctx: TextContext) => (inNamedGroup(ctx, m) ? null : lower(m, ctx));

export const GUIDE_RULES: Rule[] = [
  // ------------------------------------------------------------ Numbers
  card('ap.ages', 'Numbers', 'Ages use figures', 'Use a figure for an age, with hyphens before a noun.', 'Write a 5-year-old girl and the 16-year-old. No hyphens in: she is 16 years old.', 'apply', [
    [new RegExp(`${WHOLE}(${AGES})[- ]year[- ]old(s?)\\b`, 'gi'), (m, ctx) => { if (/^[A-Z]/.test(m[0])) return null; const n = figure(m[1], m.index, ctx); return n && `${n}-year-old${m[2]}`; }],
    [/\b(\d{1,3})(?: year[- ]old|-year old)(s?)\b/g, (m, ctx) => (ctx.isSentenceStart(m.index) ? null : `${m[1]}-year-old${m[2]}`)],
    [new RegExp(`${WHOLE}(${AGES}) years old\\b`, 'gi'), (m, ctx) => { const n = figure(m[1], m.index, ctx); return n && `${n} years old`; }],
  ]),
  card('ap.measurements', 'Numbers', 'Size and distance', 'Use figures for sizes, distances, speeds and temperatures.', 'Write 6 feet, 3 miles and 80 degrees, and hyphenate before a noun: a 6-foot wall. Spell out zero degrees.', 'apply', [
    [new RegExp(`${WHOLE}(?<!\\b(?:whole|own|on|both) )(${NUMS})(?= (?:feet|inches|miles|yards|meters|kilometers|pounds|miles per hour)\\b)`, 'gi'), (m, ctx) => figure(m[1], m.index, ctx)],
    [new RegExp(`${WHOLE}(${Object.keys(TENS).join('|')})(?= degrees\\b(?! of\\b))`, 'gi'), (m, ctx) => figure(m[1], m.index, ctx)],
    // "a 6 foot wall" and "a six-foot wall", but not "he is 6 feet tall".
    [new RegExp(`(?<=\\b(?:a|an|the) )(${NUMS})[- ](foot|mile|pound|inch|meter)(?= (?!and\\b|or\\b|to\\b|tall\\b|wide\\b|long\\b|high\\b|deep\\b)[a-z]+)`, 'g'), (m) => `${NUM[m[1]]}-${m[2]}`],
    [/(?<=\b(?:a|an|the) )(\d+) (foot|mile|pound|inch|meter)(?= (?!and\b|or\b|to\b|tall\b|wide\b|long\b|high\b|deep\b)[a-z]+)/g, (m) => `${m[1]}-${m[2]}`],
    [/(?<![\d.,-])0(?= degrees\b)/g, (m, ctx) => (ctx.isSentenceStart(m.index) ? 'Zero' : 'zero')],
  ]),
  card('ap.yardage', 'Sports', 'Yardage uses figures', 'Use a figure. Gains and plays take a hyphen; yard lines don’t.', 'Write a 9-yard gain, a 5-yard run and the 5 yard line.', 'apply', [
    [new RegExp(`${WHOLE}(${NUMS})[- ]yard(?= (?:gain|loss|run|rush|pass|reception|penalty|touchdown|field goal)\\b)`, 'gi'), (m, ctx) => { const n = figure(m[1], m.index, ctx); return n && `${n}-yard`; }],
    [new RegExp(`${WHOLE}(${NUMS})[- ]yard line\\b`, 'gi'), (m, ctx) => { const n = figure(m[1], m.index, ctx); return n && `${n} yard line`; }],
    [/\b(\d{1,2})-yard line\b/g, (m) => `${m[1]} yard line`],
  ]),
  card('ap.scores', 'Sports', 'Scores use a hyphen', 'Write scores as figures with a hyphen.', 'Write won 28-14, not won 28 to 14. Votes do use to: 12 to 9.', 'apply', [
    // A score ends the phrase; "won 10 to 12 games" counts something.
    [/(?<=\b(?:won|lost|fell|winning|losing|victory|defeat|score (?:was|of)|(?:beat|defeated)(?: the)?(?: [A-Z][a-z]+){1,4}|(?:won|lost) the (?:game|match)) )(\d{1,3}) to (\d{1,3})\b(?=[.,;:”")]|$| (?:on|at|against|over|in|and|to|Mon|Tues|Wednes|Thurs|Fri|Satur|Sun))/gm, (m) => `${m[1]}-${m[2]}`],
    // "a 3 to 0 win," but not "a 4 to 1 vote."
    [/(?<=\b(?:a|an|the) )(\d{1,3}) to (\d{1,3})(?= (?:win|loss|victory|defeat|lead|deficit|shutout|upset|comeback)\b)/g, (m) => `${m[1]}-${m[2]}`],
  ]),
  card('ap.rank', 'Numbers', 'Rankings use No.', 'Write rankings as No. and a figure.', 'Write the No. 1 team, not the number one team or the #1 team.', 'apply', [
    [/\bnumber[- ](one|two|three|four|five|six|seven|eight|nine)(?= (?:ranked|team|seed|player|school|song|choice|priority|reason|spot|goal)s?\b)|(?<=\branked )number (one|two|three|four|five|six|seven|eight|nine)\b/g, (m) => `No. ${NUM[m[1] ?? m[2]]}`],
    [/(?<![\w&])#(\d{1,3})(?= (?:ranked|team|seed|player|school|song|choice|priority|reason|spot|goal)s?\b)/g, (m) => `No. ${m[1]}`],
  ]),
  card('ap.no-en-dash', 'Punctuation', 'Hyphen or long dash', 'AP uses hyphens in ranges and long dashes between phrases.', 'Write Jan. 1-4 and 9-11 a.m. Use a long dash with a space on each side in sentences.', 'apply', [
    [/(?<=\d) ?– ?(?=\d)/g, (m, ctx) => (/[+=×]|equation/.test(ctx.text.slice(Math.max(0, m.index - 24), m.index + 12)) ? null : '-')],
    [/(?<=\b(?:won|lost|fell|was|Jan\.|Feb\.|March|April|May|June|July|Aug\.|Sept\.|Oct\.|Nov\.|Dec\.|pages|from) \d{1,3})(?: - | -|- )(?=\d{1,3}\b)/g, '-'],
    [/(?<=(?:day|\d|\.m\.)) ?– ?(?=(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day|(?:Jan|Feb|March|April|May|June|July|Aug|Sept|Oct|Nov|Dec)|\d)(?<!\d ?– ?(?=\d))/g, '-'],
    [/(?<=[A-Za-z,”"]) (?:–|--) (?=[A-Za-z“"])(?!(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day)/g, ' — '],
    [/(?<=[a-z])--(?=[a-z])/g, ' — '],
  ]),

  // ------------------------------------------------------------ People
  card('ap.job-titles', 'People', 'Job descriptions are lowercase', 'Job descriptions aren’t formal titles, so keep them lowercase.', 'Write teacher Dana Lee and professor Sam Ortega. Professor Emeritus and formal titles like Principal are capitalized right before a name.', 'apply', [
    [/(?<=\b(?:the|met|with|and|by|from|to|[a-z]+) |, )(?:Professor|Teacher|Counselor|Custodian|Librarian|Host)(?= [A-Z][A-Za-z’'.]+ [A-Z][a-z]+)(?! (?:[A-Z][a-z]+ )*(?:Emeritus|Body|Union|Council|Board|Week|Award|Breakfast|Visit|Series|Office|Club|Appreciation|Association|Day|Night))/g, jobTitle],
    [/(?<=[A-Z][a-z]+ )Host(?= [A-Z][a-z]+ [A-Z][a-z]+)/g, jobTitle],
  ]),
  card('ap.title-after-name', 'People', 'Title after a name', 'A title after a name is lowercase.', 'Write Dana Lee, principal of the school. Capitalize it only right before the name: Principal Dana Lee.', 'apply', [
    [/(?<=[A-Z][a-z]+ [A-Z][A-Za-z’']+, (?:the |a |former )?)(?:Principal|Superintendent|Mayor|Governor|Senator|Director|President|Captain|Professor)(?= (?:of|at|for) (?:the|our|[A-Z])|,)/g, (m) => m[0].toLowerCase()],
  ]),
  card('ap.degrees', 'People', 'Academic degrees', 'It’s a bachelor’s degree, a master’s degree and an associate degree.', 'Bachelor of Arts and Master of Science have no apostrophe. It’s better to say someone has a doctorate. Use Ph.D. sparingly, after a full name.', 'apply', [
    [/\bbachelors?[’']? degree|\bbachelor degree/gi, 'bachelor’s degree'],
    [/\bmasters?[’']? degree|\bmaster degree/gi, 'master’s degree'],
    [/(?<=\b(?:a|her|his|their|earned|has) )(bachelor|master)s(?= in\b)/g, (m) => `${m[1]}’s`],
    [/\bassociates?[’']?s? degree/gi, 'associate degree'],
    // Swallow a sentence's own period so it isn't doubled.
    [/\bPhD\b\.?/g, () => 'Ph.D.'],
  ]),
  card('ap.suicide', 'Words', 'Careful wording', 'Avoid “committed suicide.”', 'Write died by suicide or killed himself, herself or themselves. Talk with your adviser and editors before publishing.', 'skip', [
    [/\bcommit(?:s|ted|ting)? suicide\b/gi, () => ''],
  ], 'Use died by suicide, and check with an editor'),
  card('ap.acronym-parens', 'Words', 'Acronym in parentheses', 'Skip the acronym in parentheses unless readers will recognize it later.', 'For anything else, use a short description on second reference. The B makes one exception: Associated Student Body (ASB).', 'apply', [
    [/(?<=[A-Z][a-z]+ )\((?!ASB|MVP|USA|UC|AWS|BHS|(?:CA|NY|TX|WA|OR|NV|AZ|IL|MA|FL|DC)\))[A-Z]{2,6}\)/g, () => ''],
  ], 'Drop it, or keep it only if readers will recognize it later'),

  // ------------------------------------------------------------ Dates and places
  card('ap.holidays', 'Dates', 'Holiday names', 'Holiday names have set spellings and apostrophes.', 'Write Presidents Day, Indigenous Peoples Day, April Fools’ Day, New Year’s Eve and Christmas.', 'apply', [
    [/\bPresident(?:[’']s|s[’']) Day\b/g, 'Presidents Day'],
    [/\bIndigenous People(?:[’']s|s[’']) Day\b/g, 'Indigenous Peoples Day'],
    [/\bApril Fool(?:[’']s|s) Day\b/g, 'April Fools’ Day'],
    [/\bNew Years[’']?(?= (?:Eve|Day|resolutions?)\b)/g, 'New Year’s'],
    [/\bXmas\b/gi, (m, ctx) => (ctx.inQuote(m.index) || /^ [A-Z]/.test(ctx.text.slice(m.index + 4)) ? null : 'Christmas')],
    [/\bblack history month\b|\bBlack history month\b/g, 'Black History Month'],
    [/\bdaylight savings(?: time)?\b/gi, (m, ctx) => (ctx.isSentenceStart(m.index) ? 'Daylight saving time' : 'daylight saving time')],
  ]),
  card('ap.last-next-day', 'Dates', 'Skip “last” and “next”', 'The verb already shows which day you mean.', 'Write The team won Tuesday, not The team won last Tuesday. Use the date if it’s more than a week away.', 'skip', [
    [/(?<!\b(?:the|a|[A-Za-z]+[’']s?|my|our|their|his|her|its) )\b(?:last|next) (?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day\b(?! (?:of|before|after|in)\b)(?!,? (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.? \d)/gi, () => ''],
  ], 'Use just the day, or the date'),
  card('ap.street-plural', 'Places', 'Two streets', 'Lowercase the plural: Sixth and Seventh streets.', 'Capitalize Street with one name, but not streets after two.', 'apply', [
    [/(?<=\b(?:[A-Z][a-z]+|\d+(?:st|nd|rd|th)) and (?:[A-Z][a-z]+|\d+(?:st|nd|rd|th)) )(?:Streets|Avenues|Boulevards|Roads|Drives)\b(?! [A-Z])/g, (m) => m[0].toLowerCase()],
  ]),

  // ------------------------------------------------------------ Words
  card('ap.prefixes', 'Words', 'No hyphen after the prefix', 'Pre-, post-, re- and out- usually join without a hyphen.', 'Write preseason, postgame and reschedule. Keep it before a capital (un-American, pre-K), with a doubled prefix, and where the meaning would change (re-sign).', 'apply', [
    [/(?<!-)\b(pre|post)-(season|game|heat|school|test|pandemic|election|war|register)(ed|s|ing|er)?\b/gi, prefix],
    [/(?<!-)\b(re)-(elect|schedule|open|write|wrote|build|apply|applie|use|start|take)(d|ed|s|ing|ion)?\b/gi, prefix],
    [/\b(co)-(operat(?:e|es|ed|ing|ion|ive))\b/gi, prefix],
    [/\b(pre)-(eminent)\b/gi, prefix],
    [/\b(un|anti|non)([A-Z][a-z]{3,})\b/g, (m) => `${m[1]}-${m[2]}`],
    [/(?<!-)\b(out)-(perform|score|play|run|ran|last)(d|ed|s|ing|ning)?\b(?!['’]s)/gi, prefix],
  ]),
  card('ap.sports-words', 'Sports', 'Sports spelling', 'This sports word has a set spelling.', 'Write halftime, playoff, kickoff, quarterback, touchdown, end zone, goal line, running back, tight end, hole-in-one and esports.', 'apply', [
    [/\bhalf[- ]time(?= (?:show|score|lead|performance)\b)|(?<=\bat )half[- ]time\b/gi, 'halftime'],
    [/(?<!\b(?:to|will|can|would|could|should|must|may|might) )(?<=\b(?:the|a|an|first|second|this|that|opening|state|league|section) )(?:play-off|kick-off|hand-off)(?=s?\b)/gi, (m, ctx) => cased(m, ctx, m[0].replace('-', '').toLowerCase())],
    [/\bquarter-back(?=s?\b)/gi, 'quarterback'],
    [/\btouch-down(?=s?\b)/gi, 'touchdown'],
    [/\bendzone\b/gi, 'end zone'],
    [/\bgoalline\b(?! stand)/gi, 'goal line'],
    [/\brunningback(?=s?\b)/gi, 'running back'],
    [/\bon-sides? kick\b|\bonsides kick\b/gi, 'onside kick'],
    [/\bhole in one\b(?! of\b)/gi, 'hole-in-one'],
    [/\be-sports\b|\beSports\b/gi, (m, ctx) => (m[0] === 'esports' || m[0] === 'Esports' || /^ [A-Z]/.test(ctx.text.slice(m.index + m[0].length)) ? null : ctx.isSentenceStart(m.index) ? 'Esports' : 'esports')],
  ]),
  card('ap.tech-names', 'Words', 'Tech spelling', 'This tech word has a set spelling.', 'Write YouTube, Wi-Fi, Bluetooth, Chromebook, iPhone, smartphone, smartwatch, earbuds and generative AI.', 'apply', [
    [/(?<![@#./\w-])(?:youtube|Youtube|You Tube)\b(?![.@/\w])/g, (m, ctx) => (/ /.test(m[0]) && ctx.inQuote(m.index) ? null : 'YouTube')],
    [/(?<![@#./\w-])(?:wifi|WiFi|Wifi|WIFI|wi-fi|Wi-fi|wi fi)\b(?!\.\w|[@/])/g, () => 'Wi-Fi'],
    [/(?<![@#./\w-])bluetooth\b(?!\.\w|[@/])/g, () => 'Bluetooth'],
    [/(?<![@#./\w-])(?:chromebook|ChromeBook|Chrome [Bb]ook)(?=s?\b)(?!s?(?:\.\w|[@/]))/g, () => 'Chromebook'],
    [/(?<![@#./\w-])(?:iphone|Iphone)(?=s?\b)(?!s?(?:\.\w|[@/]))/g, () => 'iPhone'],
    [/(?<![@#./\w-])(?:ipad|Ipad)(?=s?\b)(?!s?(?:\.\w|[@/]))/g, () => 'iPad'],
    [/\bsmart[- ]phone(?=s?\b)(?! policy)/gi, 'smartphone'],
    [/\bsmart[- ]watch(?=(?:es)?\b)/gi, 'smartwatch'],
    [/\bear[- ]bud(?=s?\b)/gi, 'earbud'],
    [/(?<!-)\bgen ?AI\b/gi, (m, ctx) => (ctx.inQuote(m.index) || /^ [A-Z]/.test(ctx.text.slice(m.index + m[0].length)) ? null : ctx.isSentenceStart(m.index) ? 'Generative AI' : 'generative AI')],
  ]),
  card('ap.ly-hyphen', 'Punctuation', 'No hyphen after -ly', 'Don’t put a hyphen after an adverb ending in -ly.', 'Write a newly built gym. Words like family-owned keep theirs, because family isn’t an adverb.', 'apply', [
    [/\b(newly|highly|recently|fully|locally|environmentally|widely|freshly|poorly|badly|closely|clearly|carefully|specially|specifically|privately|publicly|federally|nationally|completely|heavily|lightly|brightly|deeply|finely|critically|previously|equally|rapidly|slowly|quickly|strongly|fairly|really|extremely|commonly|socially|academically|financially|individually|beautifully|easily)-(?=[a-z])/gi, (m) => `${m[1]} `],
  ]),
  card('ap.comprise', 'Words', 'Composed of', 'It’s composed of, not comprised of.', 'The whole comprises its parts: The band comprises 12 players, or is composed of 12 players.', 'skip', [[/\bcomprised of\b/gi, 'composed of']]),
  card('ap.syllabuses', 'Words', 'Syllabuses', 'The plural is syllabuses.', 'Write syllabuses, not syllabi.', 'skip', [[/\bsyllabi\b(?![’'])/gi, 'syllabuses']]),
  card('ap.principal', 'Words', 'Principal or principle', 'A school leader is a principal.', 'A principle is a basic truth or belief.', 'apply', [
    [/(?<=\b(?:vice|assistant|school’s|our|the new) )principle(?= (?:[A-Z]|said|told|spoke|announced|at\b))|(?<=\bvice[ -])principle(?=s?\b)/g, 'principal'],
    [/(?<=\b[Tt]he )principle(?= (?:said|told|spoke|announced)\b)/g, 'principal'],
    [/\bPrinciple(?= [A-Z][a-z]+ [A-Z][a-z]+)/g, () => 'Principal'],
  ]),

  card('ap.underway', 'Words', 'Underway', 'Underway is one word.', 'Write The project is underway.', 'apply', [[/\bunder[ -]way\b(?! (?:too|of)\b)/gi, 'underway']]),
  card('ap.premiere', 'Words', 'Premier or premiere', 'A premiere is a first showing. Premier means first in rank.', 'Write the film’s world premiere and a premier program.', 'apply', [
    [/(?<=\b(?:world|season|series|film|movie) )premier\b(?! (?:league|team))/g, 'premiere'],
    [/\bpremier(?= (?:night|screening|party)\b)/g, 'premiere'],
    [/(?<=\ba )premiere(?= (?:program|school|team|college|athlete|venue)\b)/g, 'premier'],
  ]),
  card('ap.farther', 'Words', 'Farther or further', 'Farther is for distance. Further is for time or degree.', 'Write ran 2 miles farther and further discussion.', 'skip', [
    [/(?<=\b(?:miles|feet|yards|blocks|meters) )further\b(?! (?:discussion|details))/g, 'farther'],
    [/\bfurther(?= (?:down the (?:road|street|field|hall)|than \d+ (?:miles|feet|yards))\b)/g, 'farther'],
    [/\bfarther(?= (?:discussion|information|notice|questions|details|study|changes)\b)/gi, 'further'],
  ]),
  card('ap.lay-lie', 'Words', 'Lay or lie', 'Lay takes an object. Lie doesn’t.', 'Write She is lying on the floor, but She is laying the book on the floor.', 'skip', [
    [/(?<=\b(?:is|are|was|were) )laying(?= on the (?:floor|ground|bed|grass|field|couch|beach|track|stage)(?:[.,;]|$| (?:after|before|when|while|during)\b))/gm, 'lying'],
  ]),
  card('ap.company', 'Punctuation', 'No comma before Inc.', 'Don’t put a comma before Inc., Co., Corp. or Ltd.', 'Write PepsiCo Inc.', 'apply', [
    [/(?<=[A-Z][A-Za-z]+), (?=(?:Inc|Corp|Co|Ltd)\.)/g, () => ' '],
  ]),
  card('ap.city-of', 'Places', 'City is lowercase', 'Lowercase city in the city of Burlingame.', 'Capitalize it only in a name, like Redwood City or City Council.', 'apply', [
    [/(?<=\b(?:the|The) )City(?= of (?:(?:San|South|Santa|Foster|Redwood|Daly|Menlo|Palo|Los|New) [A-Z][a-z]+|[A-Z][a-z]+)(?! [A-Z])\b)(?! of (?:Angels|Light|Lights|Hope|Industry|San\b(?! [A-Z])|God|Stars)\b)/g, () => 'city'],
  ]),
  card('ap.brackets', 'Quotes', 'No brackets in quotes', 'Don’t use square brackets in a quote.', 'Paraphrase, or explain it outside the quote. Don’t change the speaker’s words.', 'only', [
    [/\[[^\]\n]{1,60}\]/g, () => ''],
  ], 'Paraphrase or explain outside the quote'),
  card('ap.titled', 'Words', 'Titled', 'A work is titled. A person is entitled to something.', 'Write a book titled “Home,” not entitled “Home.”', 'skip', [[/\bentitled(?=,? [“"])/g, 'titled']]),
  card('ap.amid', 'Words', 'Amid, among, while', 'Use amid, among and while.', 'Not amidst, amongst or whilst.', 'skip', [
    [/\bamidst\b/gi, 'amid'], [/\bamongst\b/gi, 'among'], [/\bwhilst\b/gi, 'while'],
  ]),

  // ------------------------------------------------------------ The B's own guide
  card('house.class-names', 'People', 'Class names are lowercase', 'School subjects are lowercase, except languages.', 'Write biology and math, but AP Statistics and Spanish.', 'apply', [
    [/(?<=\b(?:in|take|takes|taking|took|teach|teaches|teaching|taught|study|studies|studying|likes) )(?:Biology|Chemistry|Physics|Math|Algebra|Geometry|Trigonometry|Calculus|Statistics|Economics|History|Psychology)\b(?! (?:[A-Z0-9]|Club)|, a (?:play|film|movie|book|show))/g, lower],
    [/(?<=\b(?:[Hh]er|[Hh]is|[Tt]heir|[Mm]y|[Oo]ur|a|[Tt]he) )(?:Biology|Chemistry|Physics|Math|Algebra|Geometry|Calculus|Economics|History|Psychology)(?= (?:class|department|teacher|test|homework)\b)/g, lower],
  ]),
  card('house.who-that', 'Words', 'Who for people', 'Use who for people and that for things.', 'Write students who play, not students that play.', 'skip', [
    [/(?<!\b(?:told|tell|tells|reminded|remind|reminds|warned|warn|warns|assured|assure|said|says|inform|informed|informs|convinced|promised|showed) (?:the |her |his |their |our |all )?(?:[a-z]+ )?)\b(students?|teachers?|people|players?|coaches|athletes?|musicians?|parents?|person|girl|boy) that(?= (?:are|is|were|was|have|had|want|wants|attend|attended|joined|need|needs|play|plays)\b(?!-))/gi, (m) => `${m[1]} who`],
  ]),
  card('house.group-it', 'Sports', 'A team is “it”', 'A team, band or club is one group, so use its.', 'Write The team played its best, or Team members played their best.', 'skip', [
    [/(?<=\b(?:team|band|club|ensemble|squad|choir|orchestra|cast) (?:has (?:been )?|is |was |will )?(?:played|won|lost|finished|practiced|performed|improved|opened|ended|celebrated|working on|practicing|playing|performing)(?: (?:all|all of|most of|one of|with|in|at))? )their\b(?= (?:best|season|game|games|first|last|second|final|match|win|title|repertoire|performance|show|set|record|opener|concert)\b)/gi, 'its'],
  ]),
  card('house.mix-ups', 'Words', 'Commonly mixed up', 'These two words are easy to mix up.', 'Its and your show ownership. It’s means it is, you’re means you are, and their means belonging to them.', 'apply', [
    [/\bits(?= (?:a|an|the|been|not)\b(?! (?:cappella|la carte)\b)(?!-))/g, (m, ctx) => (ctx.isSentenceStart(m.index) ? 'It’s' : 'it’s')],
    [/\bIts(?= (?:a|an|the|been|not)\b(?! (?:cappella|la carte)\b)(?!-))/g, () => 'It’s'],
    [/\b([Yy])our(?= (?:welcome[.,!”"]|going to\b|not\b(?!-)))/g, (m) => `${m[1]}ou’re`],
    [/(?<=\b(?:on|in|to|with|for|of|lost|their|and|have|bring|brought|like|love) )there(?= (?:own|teammates|classmates)\b)/g, 'their'],
    [/(?<=\b(?:will|would|could|may|might|can) )effect\b(?! (?:a |an |the |real |lasting |any |some |positive |social )?(?:[a-z]+ )?(?:change|reform)s?\b)/g, 'affect'],
    [/(?<=\b(?:an|the|any|no|big|major) )affect\b(?= on)/g, 'effect'],
  ]),
];

