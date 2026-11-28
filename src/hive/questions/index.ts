// Every question source in the Hive. bank.test.ts checks each one against the real rule engine.

import { COMBO_SOURCES } from './combos';
import { DATE_SOURCES } from './dates';
import { NUMBER_SOURCES } from './numbers';
import { TIME_SOURCES } from './times';
import type { QuestionSource } from './types';

export const BANK: QuestionSource[] = [
  ...DATE_SOURCES,
  ...TIME_SOURCES,
  ...NUMBER_SOURCES,
  ...COMBO_SOURCES,
];

export function sourcesFor(ruleId: string): QuestionSource[] {
  return BANK.filter((s) => s.ruleIds.includes(ruleId));
}
