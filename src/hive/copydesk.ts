// Copy desk: a short story with unmarked errors, some lines already correct. Pure logic, no DOM.

import type { Settings } from '../engine/types';
import { fillSentence } from './grade';
import { buildRound, type RoundOptions, type RoundQuestion } from './round';
import { answerQuestion, type AnswerOutcome } from './session';
import type { HiveState } from './types';
import { shuffle } from './rng';

export interface StoryLine { rq: RoundQuestion; text: string; clean: boolean }
export interface LineResult { correct: boolean; clean: boolean; expected: string; outcome?: AnswerOutcome }

/** Four lines with errors and two that are already right, mixed together. */
export function buildStory(opts: Omit<RoundOptions, 'size' | 'focusRule' | 'rewriteAll'>): StoryLine[] {
  const picked = buildRound({ ...opts, size: 6, rewriteAll: true });
  return shuffle(opts.rng, picked.map((rq, i) => {
    const clean = i >= 4;
    const values = rq.question.slots.map((s) => (clean ? s.answers[0] : s.wrong));
    return { rq, clean, text: fillSentence(rq.question, values).text };
  }));
}

/** Correct lines left alone earn a little honey; only lines with errors move a cell. */
export function gradeStory(state: HiveState, lines: StoryLine[], typed: string[], ctx: { day: string; now: number; settings: Settings }) {
  let next = state;
  let honey = 0;
  let streak = 0;
  const results: LineResult[] = lines.map((line, i) => {
    const expected = fillSentence(line.rq.question, []).text;
    if (line.clean) {
      const correct = typed[i].trim() === line.text.trim();
      streak = correct ? streak + 1 : 0;
      if (correct) {
        honey += 10;
        next = { ...next, honey: next.honey + 10 };
      }
      return { correct, clean: true, expected };
    }
    const { state: after, outcome } = answerQuestion(next, line.rq, [typed[i]], { ...ctx, inRoundStreak: streak });
    next = after;
    streak = outcome.inRoundStreak;
    honey += outcome.honey;
    return { correct: outcome.correct, clean: false, expected, outcome };
  });
  return { state: next, results, honey };
}
