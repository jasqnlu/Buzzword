// Every question source in the Hive. bank.test.ts checks each one against the real rule engine.

import { AP_MORE_SOURCES } from './ap-more';
import { COMBO_SOURCES } from './combos';
import { DATE_SOURCES } from './dates';
import { GUIDE_SOURCES } from './guides';
import { NUMBER_SOURCES } from './numbers';
import { PEOPLE_SOURCES } from './people';
import { PLACE_SOURCES } from './places';
import { PUNCTUATION_SOURCES } from './punctuation';
import { QUOTE_SOURCES } from './quotes';
import { SPORT_SOURCES } from './sports';
import { TIME_SOURCES } from './times';
import type { QuestionSource } from './types';
import { WORDING_SOURCES } from './wording';

export const BANK: QuestionSource[] = [
  ...DATE_SOURCES,
  ...TIME_SOURCES,
  ...NUMBER_SOURCES,
  ...PLACE_SOURCES,
  ...PEOPLE_SOURCES,
  ...WORDING_SOURCES,
  ...SPORT_SOURCES,
  ...QUOTE_SOURCES,
  ...PUNCTUATION_SOURCES,
  ...AP_MORE_SOURCES,
  ...GUIDE_SOURCES,
  ...COMBO_SOURCES,
];

export function sourcesFor(ruleId: string): QuestionSource[] {
  return BANK.filter((s) => s.ruleIds.includes(ruleId));
}
