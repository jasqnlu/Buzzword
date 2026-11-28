// Choosing the questions for a round: draft mistakes first, then cells that are
// filling up, then empty ones, with a review of a full cell at the end.

import type { Settings } from '../engine/types';
import { isGlowing } from './game';
import { sourcesFor } from './questions/index';
import type { Question, QuestionMode, QuestionSource, Rng } from './questions/types';
import { pick, shuffle } from './rng';
import type { FlaggedMap, HiveState } from './types';

export interface RoundQuestion { question: Question; mode: QuestionMode; targetRule: string; review: boolean }
export interface RoundOptions {
  state: HiveState;
  flagged: FlaggedMap;
  ruleIds: string[];
  rng: Rng;
  settings: Settings;
  focusRule?: string;
  size?: number;
  /** Today, YYYY-MM-DD: rules already answered right today go to the back. */
  day?: string;
}

/** Rules where the answer is about spaces: typing them is no fun, so they're always picked or dragged. */
const NO_TYPING = new Set(['house.one-space']);

const levelOf = (state: HiveState, id: string) => state.rules[id]?.level ?? 0;

/**
 * Glowing (newest flag first), then partly filled (lower first), then empty, then rules already
 * answered right today (a cell only gains once a day), then full. Ties are shuffled with `rng`.
 */
export function orderRules(ruleIds: string[], state: HiveState, flagged: FlaggedMap, opts: { day?: string; rng?: Rng } = {}): string[] {
  const ids = opts.rng ? shuffle(opts.rng, ruleIds) : ruleIds;
  const glowing = ids
    .filter((id) => isGlowing(flagged[id], state.rules[id]))
    .sort((a, b) => flagged[b].lastFlagged - flagged[a].lastFlagged);
  const rest = ids.filter((id) => !glowing.includes(id));
  const doneToday = (id: string) => opts.day !== undefined && state.rules[id]?.lastCorrectDay === opts.day;
  const partial = rest.filter((id) => [1, 2].includes(levelOf(state, id)) && !doneToday(id)).sort((a, b) => levelOf(state, a) - levelOf(state, b));
  const empty = rest.filter((id) => levelOf(state, id) === 0);
  const today = rest.filter((id) => [1, 2].includes(levelOf(state, id)) && doneToday(id));
  const full = rest.filter((id) => levelOf(state, id) === 3);
  return [...glowing, ...partial, ...empty, ...today, ...full];
}

const singles = (id: string) => sourcesFor(id).filter((s) => s.ruleIds.length === 1);
const multis = (id: string) => sourcesFor(id).filter((s) => s.ruleIds.length > 1);

function ask(source: QuestionSource, rng: Rng, settings: Settings, used: Set<string>): Question {
  let q = source.make(rng, settings);
  for (let tries = 0; tries < 6 && used.has(q.id); tries++) q = source.make(rng, settings);
  used.add(q.id);
  return q;
}

export function buildRound(opts: RoundOptions): RoundQuestion[] {
  const { state, flagged, ruleIds, rng, settings, focusRule } = opts;
  const known = ruleIds.filter((id) => sourcesFor(id).length > 0);
  const size = opts.size ?? (focusRule ? 3 : 5);

  let targets: string[];
  let reviewRule: string | undefined;
  if (focusRule) {
    targets = Array.from({ length: size }, () => focusRule);
  } else {
    const full = known.filter((id) => levelOf(state, id) === 3);
    const order = orderRules(known, state, flagged, { day: opts.day, rng });
    const main = full.length ? size - 1 : size;
    targets = order.slice(0, main);
    if (full.length) {
      const spare = full.filter((id) => !targets.includes(id));
      reviewRule = pick(rng, spare.length ? spare : full);
    }
  }

  const used = new Set<string>();
  let haveDrag = false;
  let haveBlanks = false;
  const round: RoundQuestion[] = targets.map((targetRule) => {
    const learning = levelOf(state, targetRule) === 0;
    const typing = !learning && !NO_TYPING.has(targetRule);
    let mode: QuestionMode;
    if (typing) {
      const wantBlanks = multis(targetRule).length > 0 && (!haveBlanks || rng() < 0.3);
      mode = wantBlanks ? 'blanks' : 'type';
    } else {
      mode = !haveDrag || rng() < 0.5 ? 'drag' : 'pick';
    }
    haveDrag ||= mode === 'drag';
    haveBlanks ||= mode === 'blanks';

    let pool: QuestionSource[];
    if (mode === 'blanks') pool = multis(targetRule);
    else if (mode === 'drag' && multis(targetRule).length && rng() < 0.5) pool = multis(targetRule);
    else pool = singles(targetRule).length ? singles(targetRule) : sourcesFor(targetRule);
    const question = ask(pick(rng, pool), rng, settings, used);
    if ((mode === 'pick' || mode === 'type') && question.slots.length !== 1) mode = mode === 'type' ? 'blanks' : 'drag';
    return { question, mode, targetRule, review: false };
  });

  if (reviewRule) {
    const mode: QuestionMode = NO_TYPING.has(reviewRule) ? 'pick' : 'type';
    const pool = singles(reviewRule).length ? singles(reviewRule) : sourcesFor(reviewRule);
    const question = ask(pick(rng, pool), rng, settings, used);
    round.push({ question, mode: question.slots.length === 1 ? mode : 'drag', targetRule: reviewRule, review: true });
  }
  return round;
}
