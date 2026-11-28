// Answering one question in a round: grade each blank, move each rule's cell, pay honey.

import type { Settings } from '../engine/types';
import { answerHoney, applyAnswer, updateStreak } from './game';
import { gradeSlot, type SlotResult } from './grade';
import type { RoundQuestion } from './round';
import type { HiveState, Level } from './types';

export interface AnswerOutcome {
  slots: SlotResult[];
  /** Every blank right. */
  correct: boolean;
  levelChanges: Array<{ ruleId: string; from: Level; to: Level }>;
  honey: number;
  /** Right answers in a row in this round, after this one. */
  inRoundStreak: number;
}

export interface AnswerContext { day: string; now: number; inRoundStreak: number; settings: Settings }

export function answerQuestion(state: HiveState, rq: RoundQuestion, values: string[], ctx: AnswerContext): { state: HiveState; outcome: AnswerOutcome } {
  const { question } = rq;
  const slots = question.slots.map((_, i) => gradeSlot(question, i, values[i] ?? '', ctx.settings));
  const correct = slots.every((s) => s.correct);
  const inRoundStreak = correct ? ctx.inRoundStreak + 1 : 0;

  // A rule counts as right only if all of its blanks are right.
  const byRule = new Map<string, boolean>();
  question.slots.forEach((slot, i) => byRule.set(slot.ruleId, (byRule.get(slot.ruleId) ?? true) && slots[i].correct));

  const rules = { ...state.rules };
  const levelChanges: AnswerOutcome['levelChanges'] = [];
  for (const [ruleId, right] of byRule) {
    const before = rules[ruleId];
    const after = applyAnswer(before, right, ctx.day, ctx.now);
    rules[ruleId] = after;
    const from = before?.level ?? 0;
    if (after.level !== from) levelChanges.push({ ruleId, from, to: after.level });
  }

  const kind = rq.mode === 'type' || rq.mode === 'blanks' ? 'typed' : 'pick';
  const honey = slots.filter((s) => s.correct).length * answerHoney(kind, inRoundStreak);
  return {
    state: { ...state, rules, honey: state.honey + honey },
    outcome: { slots, correct, levelChanges, honey, inRoundStreak },
  };
}

/** After the last question: the day streak moves. */
export function finishRound(state: HiveState, day: string): HiveState {
  return { ...state, streak: updateStreak(state.streak, day) };
}
