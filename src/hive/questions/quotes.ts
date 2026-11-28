import { pick } from '../rng';
import type { QuestionSource } from './types';
import { GRADES, lastName, person, question, slot } from './words';

/** Short quotes with no mistakes of their own. Each ends where the attribution's comma goes. */
const QUOTES = [
  'We practiced every day for this', 'The whole school showed up', 'It was the best night of the year',
  'I didn’t expect so many people', 'We want every club to feel welcome', 'The food sold out in an hour',
  'Everyone worked really hard', 'It felt like a home game',
];
const VERBS = ['explained', 'noted', 'stated', 'exclaimed', 'remarked', 'shared'];

// Hand-written: a filler between two words of a quote.
const FILLER_LINES: Array<[before: string, a: string, b: string, after: string]> = [
  ['“I ', 'think', 'we', ' can win the league,” '],
  ['“The play ', 'was', 'really', ' fun to write,” '],
  ['“We raised ', 'a lot', 'more', ' than last year,” '],
  ['“Honestly, ', 'I', 'didn’t', ' expect to win,” '],
  ['“The new schedule ', 'gives', 'us', ' more time to study,” '],
];
// Hand-written: a stutter from the recording.
const STUTTER_LINES: Array<[before: string, wrong: string, right: string, extra: string, after: string]> = [
  ['“', 'I-I think', 'I think', 'I I I think', ' the play is ready,” '],
  ['“', 'We-we', 'We', 'We we we', ' never gave up,” '],
  ['“', 'It-it', 'It', 'It it it', ' was so loud in the gym,” '],
  ['“The ', 'the the the', 'the', 'the-the', ' crowd was huge,” '],
  ['“My ', 'mom-mom', 'mom', 'mom mom mom', ' came to every game,” '],
];
// Hand-written: a quote that starts or ends with an ellipsis.
const EDGE_LINES: Array<[before: string, wrong: string, right: string, other: string, after: string]> = [
  ['“', '... we', 'We', '…we', ' finally won the league,” '],
  ['“We knew we could ', 'win ...', 'win', 'win…', ',” '],
  ['“', '... the', 'The', '…the', ' crowd kept us going,” '],
  ['“It was worth every ', 'minute ...', 'minute', 'minute…', ',” '],
  ['“', '... and', 'And', '…and', ' that’s why we came back,” '],
];
// Hand-written: spoken spellings.
const SLANG_LINES: Array<[before: string, wrong: string, right: string, other: string, after: string]> = [
  ['“We’re ', 'gonna', 'going to', 'wanna', ' win this thing,” '],
  ['“I ', 'wanna', 'want to', 'gonna', ' study marine biology,” '],
  ['“You ', 'gotta', 'got to', 'gonna', ' show up every day,” '],
  ['“It was ', 'kinda', 'kind of', 'sorta', ' scary at first,” '],
  ['“The test was ', 'sorta', 'sort of', 'kinda', ' easy,” '],
];

const said = (rng: () => number) => `${lastName(rng)} said.`;

export const QUOTE_SOURCES: QuestionSource[] = [
  {
    id: 'quotes.fillers',
    ruleIds: ['house.fillers'],
    make(rng, settings) {
      const [before, a, b, after] = pick(rng, FILLER_LINES);
      const filler = pick(rng, ['um', 'uh']);
      const right = settings.fillerStyle === 'ellipsis' ? `${a} ... ${b}` : `${a} ${b}`;
      return question(`quotes.fillers:${before}:${settings.fillerStyle}`, [before, 0, after + said(rng)], [
        slot('house.fillers', `${a}, ${filler}, ${b}`, [right], [`${a}, um, ${b}`, `${a}, uh, ${b}`]),
      ]);
    },
  },
  {
    id: 'quotes.stutter',
    ruleIds: ['house.stutter'],
    make(rng) {
      const [before, wrong, right, extra, after] = pick(rng, STUTTER_LINES);
      return question(`quotes.stutter:${wrong}`, [before, 0, after + said(rng)], [
        slot('house.stutter', wrong, [right], [wrong, extra]),
      ]);
    },
  },
  {
    id: 'quotes.said-verbs',
    ruleIds: ['house.said-verbs'],
    make(rng) {
      const verb = pick(rng, VERBS);
      const q = pick(rng, QUOTES);
      return question(`quotes.said-verbs:${q}`, [`“${q},” ${lastName(rng)} `, 0, '.'], [
        slot('house.said-verbs', verb, ['said'], [verb, ...VERBS.filter((v) => v !== verb)].slice(0, 3)),
      ]);
    },
  },
  {
    id: 'quotes.says',
    ruleIds: ['house.says'],
    // "is saying" is wrong for the same reason as "says" (news is past tense), but the engine only looks for "says".
    unflaggableOptions: true,
    make(rng) {
      const q = pick(rng, QUOTES);
      return question(`quotes.says:${q}`, [`“${q},” ${lastName(rng)} `, 0, '.'], [
        slot('house.says', 'says', ['said'], ['says', 'is saying']),
      ]);
    },
  },
  {
    id: 'quotes.said-order',
    ruleIds: ['house.said-order'],
    make(rng) {
      const q = pick(rng, QUOTES);
      const who = `${pick(rng, GRADES)} ${person(rng)}`;
      return question(`quotes.said-order:${q}:${who}`, [`“${q},” `, 0, '.'], [
        slot('house.said-order', `said ${who}`, [`${who} said`], [`said ${who}`, `says ${who}`]),
      ]);
    },
  },
  {
    id: 'quotes.ellipsis-edge',
    ruleIds: ['ap.quote-ellipsis-edge'],
    make(rng) {
      const [before, wrong, right, other, after] = pick(rng, EDGE_LINES);
      return question(`quotes.ellipsis-edge:${wrong}`, [before, 0, after + said(rng)], [
        slot('ap.quote-ellipsis-edge', wrong, [right], [wrong, other]),
      ]);
    },
  },
  {
    id: 'quotes.slang',
    ruleIds: ['ap.slang-spelling'],
    make(rng) {
      const [before, wrong, right, other, after] = pick(rng, SLANG_LINES);
      return question(`quotes.slang:${wrong}`, [before, 0, after + said(rng)], [
        slot('ap.slang-spelling', wrong, [right], [wrong, other]),
      ]);
    },
  },
];
