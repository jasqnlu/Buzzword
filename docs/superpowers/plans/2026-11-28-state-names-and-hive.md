# State Names + The Hive Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Drop unneeded state names after California and AP stand-alone cities, then ship the Hive: a private, honeycomb-themed quiz game (with sounds, drag and drop and multi-blank questions) that teaches every Buzzword rule by heart and feeds on the user's own draft mistakes.

**Architecture:** The state change is one new engine rule. The Hive is a new extension page (`hive.html`, opened in a tab) built like the panel: plain TypeScript + SVG/CSS, bundled by `scripts/build.mjs`. All game logic (levels, streaks, scoring, round picking, grading, question generation) is pure TypeScript under `src/hive/` with Vitest tests. Only `src/hive/store.ts`, `src/hive/sound.ts` and the page code touch browser APIs. The background worker records which rules each check flagged. The panel gets "Visit the hive" and "Practice this rule" links.

**Tech Stack:** TypeScript 5.9, esbuild, Vitest 5, Chrome MV3 (`chrome.storage.sync`, `chrome.tabs.create`), Web Audio API, Pointer Events.

**Specs:** `docs/superpowers/specs/2026-11-28-state-names-design.md`, `docs/superpowers/specs/2026-11-28-hive-design.md`

## Global Constraints

- No new Chrome permissions in `scripts/build.mjs`'s manifest (`identity`, `storage`, `clipboardWrite`, `clipboardRead` stay the only ones).
- No new runtime dependencies. No framework, no audio files (sounds are synthesized with Web Audio).
- Nothing leaves the browser: no network calls from the Hive. Storage holds rule ids, levels, days, counts and scores, **never document text**.
- Explanations shown in the Hive come from each rule's `reason`/`why` in `RULE_INFO`. Never copy AP Stylebook wording.
- Question sentences use **made-up names only** (for example Sam Ortega, Maya Brooks, Dana Whitfield, Jordan Lee, Theo Park) and Burlingame-flavored situations.
- Extension pages can't run inline scripts: `hive.html` loads `hive.js`.
- Respect `prefers-reduced-motion` (no bee or honey animation) and keep every interactive element a labeled button or input.
- Days are local calendar dates, `YYYY-MM-DD`.
- The Hive is extension-only. The Apps Script add-on never shows Hive links.
- Run `npm test`, `npm run typecheck` and `npm run build` before every commit. All must pass.
- Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **First run / damaged storage:** `hive` or `hiveFlagged` missing, `null`, an old shape, or containing rule ids that no longer exist. The page should open with a fresh, valid state and ignore unknown ids (Task 2, Task 8 tests).
2. **Typed answers that are right but look different:** extra spaces, curly vs straight quotes/apostrophes, a trailing sentence period. These should be accepted. Wrong **case** (`nov. 5`) should not be, because capitalization is part of the style (Task 3 tests).
3. **Midnight:** a correct answer at 11:59 p.m. and another at 12:01 a.m. are two different days, both for cell filling and for the day streak. A gap day resets the streak to 1 (Task 2 tests).
4. **Settings changes:** with `percentStyle: 'symbol'` or `fillerStyle: 'ellipsis'`, questions and grading must follow the setting and never mark the user's current house style wrong (Task 3, Task 4a tests).
5. **A rule with no full cells, or every cell full:** round building must still return the right number of questions, and only add the review question when a full cell exists (Task 5 tests).

---

## Part 1: State names

### Task 1: `ap.state-not-needed`

**Files:**
- Modify: `src/engine/rules/ap.ts` (state section around `apStates`; `AP_RULES` list)
- Modify: `src/engine/rules.test.ts:97-104` (state tests)
- Modify: `src/engine/sample.test.ts` (one expected line)
- Modify: `docs/spec.md` (open question "Local state names" → decided), `docs/ap-rule-notes.md` §7 (list the stand-alone cities under "verify in Stylebook")

**Interfaces:**
- Produces: `export const apStateNotNeeded: Rule` (id `ap.state-not-needed`, pack `ap`, category `Places`, title `State not needed`, `safe: true`, `inQuotes: 'skip'`), `export const HOME_STATE = 'California'`, `export const STANDALONE_CITIES: string[]` (the 30 cities listed in the state-names design), `export function stateNotNeeded(city: string, stateFullName: string): boolean`.

- [ ] **Step 1: Write the failing tests** in `src/engine/rules.test.ts`, replacing the California cases in `fixes('state names', …)`:

```ts
fixes('state names', [
  ['She moved to Reno, NV last year.', 'She moved to Reno, Nevada last year.'],
  ['He lives in Portland, Ore. He likes it.', 'He lives in Portland, Oregon. He likes it.'],
  ['The trip went to Austin, TX.', 'The trip went to Austin, Texas.'],
]);
fixes('state not needed', [
  ['The meet was held in Santa Clara, Calif., on Saturday.', 'The meet was held in Santa Clara on Saturday.'],
  ['She moved to Fresno, CA last year.', 'She moved to Fresno last year.'],
  ['Burlingame, California, is close.', 'Burlingame is close.'],
  ['It is in Santa Clara, Calif. Burlingame is one of 24 teams.', 'It is in Santa Clara. Burlingame is one of 24 teams.'],
  ['He moved to Chicago, Ill., in June.', 'He moved to Chicago in June.'],
  ['They flew to Seattle, Washington.', 'They flew to Seattle.'],
]);
clean('state not needed in quotes', 'ap.state-not-needed', ['“I grew up in Fresno, California,” Brooks said.']);
clean('state not needed elsewhere', 'ap.state-not-needed', ['She moved to Reno, Nevada.', 'Thanks, OK, we will.']);
clean('state names', 'ap.state-names', ['Thanks, OK, we will.', 'He said, IN THE END, it worked.', 'She moved to Fresno, Calif., last year.']);
```

And in `src/engine/sample.test.ts`, replace `'ap.state-names | Calif. -> California.'` with `'ap.state-not-needed | , Calif -> '`.

- [ ] **Step 2: Run them and see them fail**

Run: `npx vitest run src/engine/rules.test.ts src/engine/sample.test.ts`
Expected: FAIL (the `state not needed` cases are unchanged or spelled out, and the sample line differs).

- [ ] **Step 3: Implement** `apStateNotNeeded`, `stateNotNeeded` and the skip in `apStates` in `src/engine/rules/ap.ts`, and add `apStateNotNeeded` to `AP_RULES` right after `apStates`.

Matching: a city (same capitalized-words pattern as `STATE_RE`), `, `, then a state written as a postal code, AP abbreviation **or full name**. The hit covers the comma before the state through the state, plus a following comma when there is one (`, Calif.,` → removed entirely). When the state is an abbreviation ending the sentence (`Calif.` followed by a space and a capital letter, or by the end of the text), leave its final period out of the hit so it stays as the sentence's period. `replacement: ''`. `stateNotNeeded` is true when `stateFullName === HOME_STATE` or `STANDALONE_CITIES` includes `city`. `apStates.find` returns no hit for matches where `stateNotNeeded` is true.

- [ ] **Step 4: Run the full suite**

Run: `npm test`
Expected: PASS (all files, including the jazz and sample fixtures).

- [ ] **Step 5: Update the docs and commit**

Mark the spec's "Local state names" question `[x]` with "Decided Nov. 28: drop the state for California and AP stand-alone cities." In `ap-rule-notes.md` §7, add the stand-alone city list under a "verify against the Stylebook during the trial" note.

```bash
git add src/engine docs/spec.md docs/ap-rule-notes.md
git commit -m "Drop the state after California and AP stand-alone cities"
```

---

## Part 2: The Hive

### Task 2: Game state and rules of the game

**Files:**
- Create: `src/hive/types.ts`, `src/hive/game.ts`
- Test: `src/hive/game.test.ts`

**Interfaces:**
- Produces (`src/hive/types.ts`):
```ts
export type Level = 0 | 1 | 2 | 3;
export interface RuleProgress { level: Level; lastCorrectDay?: string; lastCorrectAt?: number }
export interface Streak { days: number; lastDay?: string }
export interface HiveState { version: 1; sound: boolean; honey: number; streak: Streak; rules: Record<string, RuleProgress> }
export interface FlagEntry { lastFlagged: number; count: number }
export type FlaggedMap = Record<string, FlagEntry>;
```
- Produces (`src/hive/game.ts`):
  `emptyState(): HiveState` (sound `true`, honey 0, streak `{ days: 0 }`, rules `{}`) ·
  `sanitizeState(raw: unknown, ruleIds: string[]): HiveState` ·
  `sanitizeFlagged(raw: unknown, ruleIds: string[]): FlaggedMap` ·
  `localDay(d: Date): string` ·
  `applyAnswer(p: RuleProgress | undefined, correct: boolean, day: string, now: number): RuleProgress` ·
  `isGlowing(flag: FlagEntry | undefined, p: RuleProgress | undefined): boolean` ·
  `updateStreak(s: Streak, day: string): Streak` ·
  `answerHoney(kind: 'pick' | 'typed', inRoundStreak: number): number` ·
  `recordFlags(prev: FlaggedMap, ruleIds: string[], now: number): FlaggedMap` ·
  `masteredCount(state: HiveState): number`

Storage note: the spec's single `hive` key is split in two, `hive` (written only by the Hive page) and `hiveFlagged` (written only by the background worker), so the two writers never overwrite each other.

- [ ] **Step 1: Write the failing tests** in `src/hive/game.test.ts`:

```ts
describe('applyAnswer', () => {
  it('adds one third per day', () => {
    let p = applyAnswer(undefined, true, '2026-12-01', 1);
    expect(p.level).toBe(1);
    p = applyAnswer(p, true, '2026-12-01', 2);
    expect(p.level).toBe(1); // same day: no more honey
    p = applyAnswer(p, true, '2026-12-02', 3);
    expect(p.level).toBe(2);
    p = applyAnswer(p, true, '2026-12-03', 4);
    expect(p.level).toBe(3); // full only after several different days
  });
  it('drains a third when wrong, never below empty', () => {
    expect(applyAnswer({ level: 3 }, false, '2026-12-04', 5).level).toBe(2);
    expect(applyAnswer({ level: 0 }, false, '2026-12-04', 5).level).toBe(0);
  });
  it('treats 11:59 p.m. and 12:01 a.m. as different days', () => {
    const a = applyAnswer(undefined, true, localDay(new Date(2026, 11, 1, 23, 59)), 1);
    expect(applyAnswer(a, true, localDay(new Date(2026, 11, 2, 0, 1)), 2).level).toBe(2);
  });
});
describe('updateStreak', () => {
  it('counts consecutive days and resets after a gap', () => {
    expect(updateStreak({ days: 0 }, '2026-12-01')).toEqual({ days: 1, lastDay: '2026-12-01' });
    expect(updateStreak({ days: 1, lastDay: '2026-12-01' }, '2026-12-01')).toEqual({ days: 1, lastDay: '2026-12-01' });
    expect(updateStreak({ days: 1, lastDay: '2026-12-01' }, '2026-12-02').days).toBe(2);
    expect(updateStreak({ days: 4, lastDay: '2026-12-01' }, '2026-12-03').days).toBe(1);
    expect(updateStreak({ days: 4, lastDay: '2026-12-31' }, '2027-01-01').days).toBe(5);
  });
});
describe('answerHoney', () => {
  it('pays 10 / 20 and doubles at a streak of 3', () => {
    expect(answerHoney('pick', 1)).toBe(10);
    expect(answerHoney('typed', 2)).toBe(20);
    expect(answerHoney('pick', 3)).toBe(20);
    expect(answerHoney('typed', 5)).toBe(40);
  });
});
describe('glow', () => {
  it('glows until a correct answer after the flag', () => {
    expect(isGlowing({ lastFlagged: 100, count: 1 }, undefined)).toBe(true);
    expect(isGlowing({ lastFlagged: 100, count: 1 }, { level: 1, lastCorrectAt: 50 })).toBe(true);
    expect(isGlowing({ lastFlagged: 100, count: 1 }, { level: 1, lastCorrectAt: 150 })).toBe(false);
    expect(isGlowing(undefined, undefined)).toBe(false);
  });
  it('recordFlags counts repeats and keeps the newest time', () => {
    const f = recordFlags(recordFlags({}, ['ap.times'], 1), ['ap.times', 'ap.money'], 2);
    expect(f).toEqual({ 'ap.times': { lastFlagged: 2, count: 2 }, 'ap.money': { lastFlagged: 2, count: 1 } });
  });
});
describe('sanitize', () => {
  const ids = ['ap.times', 'ap.money'];
  it.each([undefined, null, 'x', 42, { rules: 'nope' }, { version: 9 }])('fresh state from %s', (raw) => {
    expect(sanitizeState(raw, ids)).toEqual(emptyState());
  });
  it('keeps valid progress and drops unknown rules and bad levels', () => {
    const s = sanitizeState({ version: 1, sound: false, honey: 30, streak: { days: 2, lastDay: '2026-12-01' },
      rules: { 'ap.times': { level: 2 }, 'gone.rule': { level: 3 }, 'ap.money': { level: 7 } } }, ids);
    expect(s.rules).toEqual({ 'ap.times': { level: 2 } });
    expect(s.sound).toBe(false);
    expect(s.honey).toBe(30);
  });
  it('drops unknown or malformed flags', () => {
    expect(sanitizeFlagged({ 'ap.times': { lastFlagged: 1, count: 1 }, 'gone.rule': { lastFlagged: 1, count: 1 }, 'ap.money': 'x' }, ids))
      .toEqual({ 'ap.times': { lastFlagged: 1, count: 1 } });
  });
});
```

- [ ] **Step 2: Run them and see them fail**

Run: `npx vitest run src/hive/game.test.ts`
Expected: FAIL (cannot find `./game`).

- [ ] **Step 3: Implement `src/hive/types.ts` and `src/hive/game.ts`**

`applyAnswer`: correct and `day !== p.lastCorrectDay` → level + 1 (max 3), and set `lastCorrectDay = day`, `lastCorrectAt = now`. Correct on the same day → only `lastCorrectAt = now`. Wrong → level − 1 (min 0). Because a cell gains at most one third per day, "full needs at least two different days" holds automatically. `updateStreak` works out "yesterday" from the date string (no time zone math on timestamps). `masteredCount` counts `level === 3`.

- [ ] **Step 4: Run them and see them pass**

Run: `npx vitest run src/hive/game.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/hive/types.ts src/hive/game.ts src/hive/game.test.ts
git commit -m "Hive: game state, levels, streaks and honey"
```

### Task 3: Question model and grading

**Files:**
- Create: `src/hive/questions/types.ts`, `src/hive/grade.ts`, `src/hive/rng.ts`
- Test: `src/hive/grade.test.ts`

**Interfaces:**
- Produces (`src/hive/questions/types.ts`):
```ts
import type { Settings } from '../../engine/types';
export type Rng = () => number; // [0, 1)
/** One blank in a sentence. `wrong` is what a careless draft says; `answers[0]` is shown as the fix. */
export interface Slot { ruleId: string; wrong: string; answers: string[]; options: string[] /* ≥ 2 wrong choices */ }
/** Text pieces and slot indexes, in order: ['The rally is on ', 0, ' at ', 1, '.'] */
export interface Question { id: string; parts: Array<string | number>; slots: Slot[] }
export interface QuestionSource {
  id: string;
  /** Every rule any of its slots can test. */
  ruleIds: string[];
  make(rng: Rng, settings: Settings): Question;
  /** Options this source knows the engine can't flag (explain why in a comment). */
  unflaggableOptions?: boolean;
}
export type QuestionMode = 'pick' | 'drag' | 'type' | 'blanks';
```
- Produces (`src/hive/rng.ts`): `seededRng(seed: number): Rng` (mulberry32), `pick<T>(rng: Rng, items: readonly T[]): T`, `shuffle<T>(rng: Rng, items: readonly T[]): T[]`
- Produces (`src/hive/grade.ts`):
  `normalizeAnswer(typed: string, expected: string): string` ·
  `fillSentence(q: Question, values: string[]): { text: string; ranges: Array<[number, number]> }` ·
  `interface SlotResult { correct: boolean; expected: string; hint?: string }` ·
  `gradeSlot(q: Question, slot: number, value: string, settings: Settings): SlotResult`

- [ ] **Step 1: Write the failing tests** in `src/hive/grade.test.ts`, using this fixture:

```ts
const q: Question = { id: 't', parts: ['The rally is on ', 0, ' at ', 1, ' in the quad.'], slots: [
  { ruleId: 'ap.date-ordinal', wrong: 'Nov. 5th', answers: ['Nov. 5'], options: ['November 5th', 'Nov 5'] },
  { ruleId: 'ap.times', wrong: '3:00 pm', answers: ['3 p.m.'], options: ['3:00 p.m.', '3 PM'] },
] };
const S = DEFAULT_SETTINGS;
it('fills slots and reports ranges', () => {
  const { text, ranges } = fillSentence(q, ['Nov. 5', '3 p.m.']);
  expect(text).toBe('The rally is on Nov. 5 at 3 p.m. in the quad.');
  expect(text.slice(...ranges[1])).toBe('3 p.m.');
});
it('accepts extra spaces and curly quotes', () => {
  expect(gradeSlot(q, 0, '  Nov.  5 ', S).correct).toBe(true);
});
it('drops a sentence period the answer does not have', () => {
  expect(gradeSlot(q, 0, 'Nov. 5.', S).correct).toBe(true);
  expect(gradeSlot(q, 1, '3 p.m', S).correct).toBe(false); // the period in p.m. is part of the style
});
it('rejects wrong case', () => {
  expect(gradeSlot(q, 0, 'nov. 5', S).correct).toBe(false);
});
it('gives the rule hint when the rule still fires', () => {
  const r = gradeSlot(q, 1, '3:00 p.m.', S);
  expect(r.correct).toBe(false);
  expect(r.expected).toBe('3 p.m.');
  expect(r.hint).toBeTruthy();
});
it('rejects a blank that dodges the rule but is not the answer', () => {
  expect(gradeSlot(q, 1, 'later', S)).toMatchObject({ correct: false, expected: '3 p.m.' });
});
it('follows the percent setting', () => {
  const pq: Question = { id: 'p', parts: ['About ', 0, ' of seniors voted.'], slots: [
    { ruleId: 'ap.percent', wrong: '40 per cent', answers: ['40%'], options: ['40 percent', '40 pct.'] }] };
  expect(gradeSlot(pq, 0, '40%', { ...S, percentStyle: 'symbol' }).correct).toBe(true);
});
it('seededRng repeats for the same seed', () => {
  expect([seededRng(7)(), seededRng(7)()]).toEqual([seededRng(7)(), seededRng(7)()]);
});
```

- [ ] **Step 2: Run them and see them fail**

Run: `npx vitest run src/hive/grade.test.ts`
Expected: FAIL (modules missing).

- [ ] **Step 3: Implement** the three files.

`normalizeAnswer`: trim, collapse whitespace to one space, curly quotes and apostrophes → straight, and drop one trailing `.` only if `expected` doesn't end with `.`. Case is kept. `gradeSlot` follows the spec's three steps. The engine check is `check(text, { settings })` on `fillSentence(q, values)`, where the other slots get `answers[0]`, and it looks for an issue with `ruleId === slot.ruleId` overlapping that slot's range. Its `hint ?? reason` becomes `hint`.

- [ ] **Step 4: Run them and see them pass**

Run: `npx vitest run src/hive/grade.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/hive/questions/types.ts src/hive/grade.ts src/hive/rng.ts src/hive/grade.test.ts
git commit -m "Hive: question model and answer grading"
```

### Task 4a: Question bank: framework, self-check, Dates/Times/Numbers

**Files:**
- Create: `src/hive/questions/index.ts` (the `BANK` registry), `src/hive/questions/words.ts` (shared pools: made-up names, places, events, clubs), `src/hive/questions/dates.ts`, `src/hive/questions/times.ts`, `src/hive/questions/numbers.ts`, `src/hive/questions/combos.ts`
- Test: `src/hive/questions/bank.test.ts`

**Interfaces:**
- Consumes: `QuestionSource`, `Question`, `Rng`, `seededRng`, `pick`, `shuffle` (Task 3), `check`, `RULE_INFO`, `DEFAULT_SETTINGS` (engine).
- Produces: `export const BANK: QuestionSource[]` and `export function sourcesFor(ruleId: string): QuestionSource[]` in `src/hive/questions/index.ts`. Later tasks append their sources to `BANK`.

Rules covered here: `ap.date-ordinal`, `ap.month-abbrev`, `ap.month-spelled`, `ap.month-year`, `house.weekday-with-date`, `ap.times`, `house.noon-midnight`, `ap.time-no-ampm`, `ap.time-redundant`, `ap.money`, `ap.percent` (both settings), `house.more-than`, `house.decades`, `house.numeral-start`. `combos.ts` has at least three 2–3-slot sources mixing rules (date + time, money + more-than, month + percent) for "fill the blanks" and "drag the honey".

- [ ] **Step 1: Write the self-check test** in `bank.test.ts`. It runs for **every** source in `BANK`, so later tasks inherit it:

```ts
const SETTINGS = [DEFAULT_SETTINGS, { ...DEFAULT_SETTINGS, percentStyle: 'symbol' as const, fillerStyle: 'ellipsis' as const }];
describe.each(BANK.map((s) => [s.id, s] as const))('%s', (_id, source) => {
  it.each(SETTINGS.flatMap((st) => [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => [seed, st] as const)))('seed %i', (seed, settings) => {
    const q = source.make(seededRng(seed), settings);
    expect(q.slots.length).toBeGreaterThanOrEqual(1);
    expect(q.slots.length).toBeLessThanOrEqual(3);
    for (const slot of q.slots) expect(source.ruleIds).toContain(slot.ruleId);
    const wrong = fillSentence(q, q.slots.map((s) => s.wrong));
    const right = fillSentence(q, q.slots.map((s) => s.answers[0]));
    const flagsIn = (text: string, i: number, range: [number, number]) =>
      check(text, { settings }).some((iss) => iss.ruleId === q.slots[i].ruleId && iss.start < range[1] && range[0] < iss.end);
    q.slots.forEach((slot, i) => {
      expect(flagsIn(wrong.text, i, wrong.ranges[i]), `wrong "${slot.wrong}" should break ${slot.ruleId}`).toBe(true);
      expect(flagsIn(right.text, i, right.ranges[i]), `answer "${slot.answers[0]}" should pass ${slot.ruleId}`).toBe(false);
      expect(slot.options.length).toBeGreaterThanOrEqual(2);
      for (const opt of slot.options) {
        expect(slot.answers.map((a) => normalizeAnswer(a, a))).not.toContain(normalizeAnswer(opt, slot.answers[0]));
        if (!source.unflaggableOptions) {
          const values = q.slots.map((s, j) => (j === i ? opt : s.answers[0]));
          const f = fillSentence(q, values);
          expect(flagsIn(f.text, i, f.ranges[i]), `option "${opt}" should break ${slot.ruleId}`).toBe(true);
        }
      }
    });
  });
});
it('has multi-slot questions for fill-the-blanks', () => {
  expect(BANK.some((s) => s.make(seededRng(1), DEFAULT_SETTINGS).slots.length >= 2)).toBe(true);
});
it('uses only made-up names', () => {
  const text = BANK.flatMap((s) => [1, 2, 3].map((n) => fillSentence(s.make(seededRng(n), DEFAULT_SETTINGS), [])).map((f) => f.text)).join(' ');
  for (const real of ['Kilponen', 'Kendall', 'Yamamoto', 'Gallagher', 'Lugerner', 'Elena Yu']) expect(text).not.toContain(real);
});
```
(`fillSentence(q, [])` fills every slot with `answers[0]`. Make it fall back that way.)

- [ ] **Step 2: Run it and see it fail**

Run: `npx vitest run src/hive/questions/bank.test.ts`
Expected: FAIL (`BANK` missing).

- [ ] **Step 3: Implement the registry, shared pools and the four source files** for the rules listed above. Each generator picks fresh values with `rng` (months, days 1–28, hours, minutes, amounts, names, events). Percent sources read `settings.percentStyle` to choose `answers`.

- [ ] **Step 4: Run it and see it pass**

Run: `npx vitest run src/hive/questions/bank.test.ts`
Expected: PASS. If a generated sentence trips an *unrelated* rule, change the sentence pools, not the test.

- [ ] **Step 5: Commit**

```bash
git add src/hive/questions src/hive/grade.ts
git commit -m "Hive: question bank framework and date, time and number questions"
```

### Task 4b: Places, People, Words and Sports questions

**Files:**
- Create: `src/hive/questions/places.ts`, `src/hive/questions/people.ts`, `src/hive/questions/wording.ts`, `src/hive/questions/sports.ts`
- Modify: `src/hive/questions/index.ts` (register them)

Rules: `ap.addresses`, `ap.state-names`, `ap.state-not-needed`, `house.ucsc`, `house.room-number`, `house.school-name`, `house.grade-names`, `house.vice-principal`, `house.honorifics`, `house.doctor`, `ap.ok`, `ap.toward`, `ap.email`, `ap.healthcare`, `ap.asylum-seeker`, `house.adviser`, `house.website`, `house.jv`, `house.coach-lower`, `house.blue-devils`, `house.mens-womens`, `house.pr-sb`. Templated wherever the rule is a pattern. **Hand-written, at least 5 sentences each** for `house.room-number`, `house.school-name`, `house.honorifics`, `house.doctor` (a source can pick one of its hand-written items with `rng`).

- [ ] **Step 1: Register the new sources** in `BANK`. The Task 4a self-check now covers them.

- [ ] **Step 2: Run it and see it fail**

Run: `npx vitest run src/hive/questions/bank.test.ts`
Expected: FAIL (`Cannot find module './places'` and similar) until the files exist.

- [ ] **Step 3: Write the four source files** using the shared pools.

- [ ] **Step 4: Run it and see it pass**

Run: `npx vitest run src/hive/questions/bank.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/hive/questions
git commit -m "Hive: place, people, word and sports questions"
```

### Task 4c: Quotes and Punctuation questions + coverage

**Files:**
- Create: `src/hive/questions/quotes.ts`, `src/hive/questions/punctuation.ts`
- Modify: `src/hive/questions/index.ts`, `src/hive/questions/bank.test.ts`

Rules: `house.fillers` (both `fillerStyle`s), `house.stutter`, `house.said-verbs`, `house.said-order`, `house.says`, `ap.quote-ellipsis-edge`, `ap.slang-spelling`, `ap.ellipsis`, `house.one-space`, `house.punct-inside-quotes`, `house.exclamation`, `house.acronym-plural`. Hand-written (at least 5 each) for `house.stutter`, `ap.quote-ellipsis-edge`, `ap.slang-spelling`, `house.exclamation`, `house.acronym-plural`.

- [ ] **Step 1: Add the coverage test** to `bank.test.ts`:

```ts
it('covers every rule the engine knows', () => {
  for (const id of Object.keys(RULE_INFO)) expect(sourcesFor(id).length, id).toBeGreaterThan(0);
});
it('has at least 5 distinct questions per rule', () => {
  for (const id of Object.keys(RULE_INFO)) {
    const seen = new Set(sourcesFor(id).flatMap((s) => Array.from({ length: 12 }, (_, n) =>
      fillSentence(s.make(seededRng(n + 1), DEFAULT_SETTINGS), []).text)));
    expect(seen.size, id).toBeGreaterThanOrEqual(5);
  }
});
```

- [ ] **Step 2: Run it and see it fail**

Run: `npx vitest run src/hive/questions/bank.test.ts`
Expected: FAIL, listing the quote and punctuation rule ids.

- [ ] **Step 3: Write the two source files and register them.**

- [ ] **Step 4: Run the whole suite**

Run: `npm test`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/hive/questions
git commit -m "Hive: quote and punctuation questions; every rule covered"
```

### Task 5: Building a round

**Files:**
- Create: `src/hive/round.ts`
- Test: `src/hive/round.test.ts`

**Interfaces:**
- Consumes: `HiveState`, `FlaggedMap`, `isGlowing` (Task 2), `BANK`, `sourcesFor` (Task 4), `Rng`, `pick`, `shuffle` (Task 3).
- Produces:
```ts
export interface RoundQuestion { question: Question; mode: QuestionMode; targetRule: string; review: boolean }
export interface RoundOptions { state: HiveState; flagged: FlaggedMap; ruleIds: string[]; rng: Rng; settings: Settings; focusRule?: string; size?: number }
export function orderRules(ruleIds: string[], state: HiveState, flagged: FlaggedMap): string[];
export function buildRound(opts: RoundOptions): RoundQuestion[];
```

Order: glowing (newest `lastFlagged` first), then levels 1–2 (lower level first), then level 0 (in `ruleIds` order), then level 3. Size: 5, or 3 with `focusRule` (every question then targets that rule and there's no review). Without a focus rule, if any cell is full, the last question is a `review: true` question for a full rule. Modes: a target at level 0 gets `pick` (1 slot) or `drag`; level ≥ 1 gets `type` (1 slot) or `blanks` (≥ 2 slots) for at least half the round. A round has at least one `drag` and one `blanks` when the chosen rules have a multi-slot source.

- [ ] **Step 1: Write the failing tests**

```ts
const ids = Object.keys(RULE_INFO);
const base = { flagged: {}, ruleIds: ids, rng: seededRng(3), settings: DEFAULT_SETTINGS };
it('puts draft mistakes first, newest first', () => {
  const flagged = { 'ap.money': { lastFlagged: 1, count: 1 }, 'ap.times': { lastFlagged: 9, count: 2 } };
  expect(orderRules(ids, emptyState(), flagged).slice(0, 2)).toEqual(['ap.times', 'ap.money']);
});
it('builds 5 questions, no review when nothing is full', () => {
  const r = buildRound({ ...base, state: emptyState() });
  expect(r).toHaveLength(5);
  expect(r.some((q) => q.review)).toBe(false);
});
it('adds one review question when a cell is full', () => {
  const state = { ...emptyState(), rules: { 'ap.ok': { level: 3 as const } } };
  const r = buildRound({ ...base, state });
  expect(r.filter((q) => q.review)).toEqual([expect.objectContaining({ targetRule: 'ap.ok' })]);
});
it('still builds 5 when every cell is full', () => {
  const state = { ...emptyState(), rules: Object.fromEntries(ids.map((id) => [id, { level: 3 as const }])) };
  expect(buildRound({ ...base, state })).toHaveLength(5);
});
it('focus rounds are 3 questions on that rule', () => {
  const r = buildRound({ ...base, state: emptyState(), focusRule: 'ap.times' });
  expect(r).toHaveLength(3);
  expect(r.every((q) => q.question.slots.some((s) => s.ruleId === 'ap.times'))).toBe(true);
});
it('mixes in drag and multi-blank questions', () => {
  const state = { ...emptyState(), rules: { 'ap.date-ordinal': { level: 1 as const }, 'ap.times': { level: 1 as const } } };
  const modes = buildRound({ ...base, state }).map((q) => q.mode);
  expect(modes).toContain('drag');
  expect(modes).toContain('blanks');
});
it('asks for typing at least half the time once cells have honey', () => {
  const state = { ...emptyState(), rules: Object.fromEntries(ids.map((id) => [id, { level: 1 as const }])) };
  const typed = buildRound({ ...base, state }).filter((q) => q.mode === 'type' || q.mode === 'blanks');
  expect(typed.length).toBeGreaterThanOrEqual(3);
});
it('matches modes to slot counts', () => {
  for (let seed = 1; seed < 30; seed++) for (const q of buildRound({ ...base, rng: seededRng(seed), state: emptyState() })) {
    if (q.mode === 'pick' || q.mode === 'type') expect(q.question.slots).toHaveLength(1);
    if (q.mode === 'blanks') expect(q.question.slots.length).toBeGreaterThanOrEqual(2);
  }
});
```

- [ ] **Step 2: Run them and see them fail**

Run: `npx vitest run src/hive/round.test.ts`
Expected: FAIL (module missing).

- [ ] **Step 3: Implement `src/hive/round.ts`**

- [ ] **Step 4: Run them and see them pass**

Run: `npx vitest run src/hive/round.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/hive/round.ts src/hive/round.test.ts
git commit -m "Hive: round building with mistake-first order and mixed modes"
```

### Task 6: Answering inside a round

**Files:**
- Create: `src/hive/session.ts`
- Test: `src/hive/session.test.ts`

**Interfaces:**
- Consumes: `applyAnswer`, `answerHoney`, `updateStreak` (Task 2), `gradeSlot`, `SlotResult` (Task 3), `RoundQuestion` (Task 5).
- Produces:
```ts
export interface AnswerOutcome {
  slots: SlotResult[];
  correct: boolean;              // every slot right
  levelChanges: Array<{ ruleId: string; from: Level; to: Level }>;
  honey: number;
  inRoundStreak: number;         // after this answer
}
export function answerQuestion(state: HiveState, rq: RoundQuestion, values: string[],
  ctx: { day: string; now: number; inRoundStreak: number; settings: Settings }): { state: HiveState; outcome: AnswerOutcome };
export function finishRound(state: HiveState, day: string): HiveState; // updates the day streak
```

Each slot is graded with `gradeSlot`. A rule counts as correct only if **all** its slots are right. Each distinct rule in the question gets one `applyAnswer`. Honey: for every right slot, `answerHoney(kind, streak)`, where `kind` is `'typed'` for `type`/`blanks` modes and `'pick'` otherwise, and `streak` is the in-round streak including this question when the whole question is right. A wrong question resets the in-round streak to 0.

- [ ] **Step 1: Write the failing tests**

```ts
const two: RoundQuestion = { mode: 'blanks', targetRule: 'ap.times', review: false, question: { id: 'x',
  parts: ['The rally is on ', 0, ' at ', 1, '.'], slots: [
  { ruleId: 'ap.date-ordinal', wrong: 'Nov. 5th', answers: ['Nov. 5'], options: ['November 5th', 'Nov 5'] },
  { ruleId: 'ap.times', wrong: '3:00 pm', answers: ['3 p.m.'], options: ['3:00 p.m.', '3 PM'] }] } };
const ctx = { day: '2026-12-01', now: 10, inRoundStreak: 0, settings: DEFAULT_SETTINGS };
it('credits each blank to its own rule', () => {
  const { state, outcome } = answerQuestion(emptyState(), two, ['Nov. 5', '3:00 pm'], ctx);
  expect(state.rules['ap.date-ordinal'].level).toBe(1);
  expect(state.rules['ap.times']?.level ?? 0).toBe(0);
  expect(outcome.correct).toBe(false);
  expect(outcome.inRoundStreak).toBe(0);
  expect(outcome.honey).toBe(20); // one typed blank right
});
it('doubles honey from the third right answer in a row', () => {
  const { outcome } = answerQuestion(emptyState(), two, ['Nov. 5', '3 p.m.'], { ...ctx, inRoundStreak: 2 });
  expect(outcome.inRoundStreak).toBe(3);
  expect(outcome.honey).toBe(80);
});
it('finishRound moves the day streak', () => {
  expect(finishRound(emptyState(), '2026-12-01').streak).toEqual({ days: 1, lastDay: '2026-12-01' });
});
```

- [ ] **Step 2: Run them and see them fail**

Run: `npx vitest run src/hive/session.test.ts`
Expected: FAIL

- [ ] **Step 3: Implement `src/hive/session.ts`**

- [ ] **Step 4: Run them and see them pass**

Run: `npx vitest run src/hive/session.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/hive/session.ts src/hive/session.test.ts
git commit -m "Hive: answering questions, per-blank credit and streak honey"
```

### Task 7: Sound effects

**Files:**
- Create: `src/hive/sound.ts`
- Test: `src/hive/sound.test.ts`

**Interfaces:**
- Produces:
```ts
export type SoundName = 'correct' | 'wrong' | 'pickup' | 'drop' | 'streak' | 'fill' | 'full' | 'finish';
export interface Sounds { play(name: SoundName, step?: number): void; setEnabled(on: boolean): void; readonly enabled: boolean }
export function createSounds(enabled: boolean, makeContext?: () => AudioContext, isHidden?: () => boolean): Sounds;
```

The `AudioContext` is created lazily on the first `play` (after a click). A master gain of `0.15` sets the quiet volume. Sounds, from the spec: correct = a buzzy tone sliding up into a chime; wrong = a soft low "bonk"; pickup = a tiny buzz; drop = a soft "plop"; streak = a chime whose pitch rises with `step`; fill = a honey "glug"; full = a short happy fanfare; finish = a jar "clink". Keep each under 0.8 s. Use oscillators (`sawtooth` for buzz, `sine`/`triangle` for chimes) and gain envelopes.

- [ ] **Step 1: Write the failing tests** with a fake context:

```ts
function fakeCtx() {
  const made: string[] = [];
  const node = () => ({ connect: () => node(), disconnect() {}, start() {}, stop() {}, type: '', frequency: param(), gain: param() });
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const ctx = { currentTime: 0, destination: {}, createOscillator: () => { made.push('osc'); return node(); }, createGain: () => node(), resume: async () => {} };
  return { ctx: ctx as unknown as AudioContext, made };
}
it.each(['correct', 'wrong', 'pickup', 'drop', 'streak', 'fill', 'full', 'finish'] as const)('%s makes sound', (name) => {
  const f = fakeCtx();
  createSounds(true, () => f.ctx, () => false).play(name, 2);
  expect(f.made.length).toBeGreaterThan(0);
});
it('is silent when muted or hidden, and creates no context until played', () => {
  let created = 0;
  const f = fakeCtx();
  const make = () => { created++; return f.ctx; };
  const s = createSounds(false, make, () => false);
  s.play('correct');
  expect(created).toBe(0);
  createSounds(true, make, () => true).play('correct');
  expect(f.made).toHaveLength(0);
});
```

- [ ] **Step 2: Run them and see them fail**

Run: `npx vitest run src/hive/sound.test.ts`
Expected: FAIL

- [ ] **Step 3: Implement `src/hive/sound.ts`** (default `makeContext = () => new AudioContext()`, default `isHidden = () => document.hidden`).

- [ ] **Step 4: Run them and see them pass**

Run: `npx vitest run src/hive/sound.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/hive/sound.ts src/hive/sound.test.ts
git commit -m "Hive: synthesized sound effects"
```

### Task 8: Mistake feed and the panel's Hive links

**Files:**
- Create: `src/hive/store.ts`
- Modify: `src/shared/types.ts` (`InitialState`), `src/extension/background.ts` (`getInitialState`, `runCheck`, new `openHive` handler), `src/sidebar/app.ts` (buttons + click handling), `src/sidebar/styles.css` (`.btn-hive`), `preview/mock.ts` (same feed + `openHive` → `window.open('hive.html…')`)
- Test: `src/hive/store.test.ts`

**Interfaces:**
- Consumes: `recordFlags`, `sanitizeState`, `sanitizeFlagged`, `emptyState` (Task 2).
- Produces:
```ts
// src/shared/types.ts
export interface InitialState { settings: Settings; userEmail?: string; /** Show Hive links (extension and preview only). */ hive?: boolean }
// src/hive/store.ts
export interface KeyValue { get(key: string): Promise<unknown>; set(key: string, value: unknown): Promise<void> }
export const chromeSync: KeyValue;                       // chrome.storage.sync, touched only inside get/set (safe to import in the preview and tests)
export function localKV(prefix?: string): KeyValue;      // localStorage, prefix 'buzzword.'
export async function loadHive(kv: KeyValue, ruleIds: string[]): Promise<{ state: HiveState; flagged: FlaggedMap; settings: Settings }>;
export async function saveHive(kv: KeyValue, state: HiveState): Promise<void>;
export async function addFlags(kv: KeyValue, ruleIds: string[], now: number): Promise<void>;
```
Keys: `hive`, `hiveFlagged`, `settings` (the same `settings` key the background already uses).
- Background handler: `async openHive(_docId: string, ruleId?: string): Promise<void>` → `chrome.tabs.create({ url: chrome.runtime.getURL(ruleId ? \`hive.html?rule=${encodeURIComponent(ruleId)}\` : 'hive.html') })`.

- [ ] **Step 1: Write the failing tests** with an in-memory `KeyValue`:

```ts
const mem = (): KeyValue => { const m = new Map<string, unknown>(); return { get: async (k) => m.get(k), set: async (k, v) => { m.set(k, v); } }; };
it('loads a fresh hive from empty storage with default settings', async () => {
  const r = await loadHive(mem(), ['ap.times']);
  expect(r).toEqual({ state: emptyState(), flagged: {}, settings: DEFAULT_SETTINGS });
});
it('addFlags accumulates and loadHive returns them', async () => {
  const kv = mem();
  await addFlags(kv, ['ap.times', 'ap.times'], 5);
  await addFlags(kv, ['ap.times'], 9);
  expect((await loadHive(kv, ['ap.times'])).flagged).toEqual({ 'ap.times': { lastFlagged: 9, count: 3 } });
});
it('survives junk in storage', async () => {
  const kv = mem();
  await kv.set('hive', 'garbage'); await kv.set('hiveFlagged', [1, 2]); await kv.set('settings', { percentStyle: 'symbol' });
  const r = await loadHive(kv, ['ap.times']);
  expect(r.state).toEqual(emptyState());
  expect(r.flagged).toEqual({});
  expect(r.settings.percentStyle).toBe('symbol');
});
```

- [ ] **Step 2: Run them and see them fail**

Run: `npx vitest run src/hive/store.test.ts`
Expected: FAIL

- [ ] **Step 3: Implement `src/hive/store.ts`**, then wire it in:
  - `background.ts`: `getInitialState` returns `{ settings, hive: true }`. In `runCheck`, after `saveStore`, call `addFlags(chromeSync, [...result.suggested, ...result.flags].map((c) => c.ruleId), Date.now())` and ignore its errors (the check result still returns). Add `openHive`.
  - `app.ts`: keep `hive` from the initial state. When it's true, render `<button class="btn btn-hive" data-act="visit-hive">Visit the hive 🍯</button>` under the check buttons, and in each card's actions `<button class="link" data-act="practice">Practice this rule 🐝</button>`. `visit-hive` → `call('openHive')`. `practice` → `call('openHive', c.ruleId)`. In the Apps Script add-on, `hive` is undefined, so neither shows.
  - `preview/mock.ts`: initial state `hive: true`, record flags with `addFlags(localKV(), …)`, and `openHive` opens `hive.html` / `hive.html?rule=…` in a new window.

- [ ] **Step 4: Run everything**

Run: `npm test && npm run typecheck && npm run build`
Expected: PASS, and the build succeeds.

- [ ] **Step 5: Commit**

```bash
git add src/hive/store.ts src/hive/store.test.ts src/shared/types.ts src/extension/background.ts src/sidebar preview/mock.ts
git commit -m "Hive: mistake feed and panel links"
```

### Task 9: The Hive page: board, jar, bees and build

**Files:**
- Create: `src/hive/art.ts` (SVG defs and drawings), `src/hive/board.ts` (board HTML), `src/hive/page.ts` (entry: load state, render, route), `src/hive/hive.css`, `preview/hive-template.html`
- Modify: `scripts/build.mjs` (write `dist-extension/hive.html` + `hive.js` and `preview/hive.html`), `.gitignore` (`preview/hive.html`)
- Test: `src/hive/board.test.ts`

**Interfaces:**
- Consumes: `loadHive`, `saveHive`, `chromeSync`, `localKV` (Task 8), `isGlowing`, `masteredCount` (Task 2), `RULE_INFO`, `MASCOT_SVG`.
- Produces:
```ts
// src/hive/art.ts
export const CELL_DEFS: string;   // <svg><defs> with hexclip, gloss, empty, fill1, fill2, full, redglow (from the approved mockup)
export function cellSvg(level: Level, glowing: boolean): string;
export function jarSvg(mastered: number, total: number): string;
export function beeSvg(extraClass?: string): string;      // MASCOT_SVG with class "bee is-ready" + extraClass
// src/hive/board.ts
export interface CellView { ruleId: string; title: string; category: Category; level: Level; glowing: boolean }
export interface BoardView { cells: CellView[]; mastered: number; total: number; streakDays: number; honey: number; sound: boolean }
export const CATEGORY_ORDER: Category[]; // Dates, Times, Numbers, Places, People, Quotes, Punctuation, Sports, Words
export function boardView(state: HiveState, flagged: FlaggedMap): BoardView;
export function renderBoard(v: BoardView): string;
```

The look follows mockup `hive-look-v2` (in `.superpowers/brainstorm/…/hive-look-v2.html`) and the user's reference image: glossy honey cells with a lighter inner oval, a white shine streak bottom-left and two shine dots; empty pale wax; one-third and two-thirds honey levels; red glow; dotted bee flight paths; a jar with a red lid and a honey drip; the "🔥 N-day streak" chip, 🍯 honey score, 🔊/🔇 toggle; the red "▶ Play a round" button with "5 questions · your draft mistakes come first". Bees float with CSS keyframes, turned off under `prefers-reduced-motion: reduce`. Each cell is a `<button data-rule="…">`. Clicking a cell opens a rule sheet (title, `why`, "Practice this one").

`page.ts` picks storage with `typeof chrome !== 'undefined' && chrome.storage ? chromeSync : localKV()`. The preview build sets `BUZZ_PREVIEW = true` and uses `localKV()`. `?rule=<id>` starts a focus round right away (Task 10).

- [ ] **Step 1: Write the failing tests**

```ts
it('draws one cell per rule, grouped in category order', () => {
  const v = boardView(emptyState(), {});
  expect(v.cells).toHaveLength(Object.keys(RULE_INFO).length);
  expect(v.cells.map((c) => CATEGORY_ORDER.indexOf(c.category))).toEqual([...v.cells.map((c) => CATEGORY_ORDER.indexOf(c.category))].sort((a, b) => a - b));
});
it('labels cells for screen readers with level and glow', () => {
  const html = renderBoard(boardView({ ...emptyState(), rules: { 'ap.times': { level: 1 } } }, { 'ap.times': { lastFlagged: 1, count: 1 } }));
  expect(html).toContain('data-rule="ap.times"');
  expect(html).toContain('aria-label="Time of day: 1 of 3 full, flagged in your drafts"');
});
it('shows the jar count, streak and honey', () => {
  const html = renderBoard({ cells: [], mastered: 12, total: 48, streakDays: 4, honey: 230, sound: true });
  expect(html).toContain('12/48');
  expect(html).toContain('4-day streak');
  expect(html).toContain('230');
});
```

- [ ] **Step 2: Run them and see them fail**

Run: `npx vitest run src/hive/board.test.ts`
Expected: FAIL

- [ ] **Step 3: Implement** `art.ts`, `board.ts`, `hive.css`, `page.ts` (board + rule sheet + sound toggle saved to `state.sound`), and the build outputs. `hive.html` links Google Fonts the same way `panel.html` does, inlines `hive.css` + `bee.css` in `<style>` and loads `<script src="hive.js">`.

- [ ] **Step 4: Check it**

Run: `npm test && npm run typecheck && npm run build`, then serve `preview/` (`cd preview && python3 -m http.server 4178`) and open `http://127.0.0.1:4178/hive.html`.
Expected: tests pass, and the page shows the glossy board, the jar at 0/48, bees and the Play button. Take a 1280×800 screenshot to compare with the mockup.

- [ ] **Step 5: Commit**

```bash
git add src/hive scripts/build.mjs preview/hive-template.html .gitignore
git commit -m "Hive: the honeycomb board, jar and bees"
```

### Task 10: Playing a round: pick, drag, type, blanks

**Files:**
- Create: `src/hive/play.ts` (round screen), `src/hive/drag.ts` (pointer-events drag and drop plus click-click)
- Modify: `src/hive/page.ts`, `src/hive/hive.css`
- Test: `src/hive/drag.test.ts`

**Interfaces:**
- Consumes: `buildRound` (Task 5), `answerQuestion`, `finishRound` (Task 6), `createSounds` (Task 7), `saveHive` (Task 8), `renderBoard` (Task 9), `seededRng` (seed from `Date.now()`).
- Produces:
```ts
// src/hive/drag.ts: pure placement logic, used by the DOM layer
export interface Placement { blanks: Array<string | null>; tray: string[] }
export function startPlacement(chips: string[], blanks: number): Placement;
export function place(p: Placement, chip: string, blank: number): Placement; // a chip already in that blank goes back to the tray
export function unplace(p: Placement, blank: number): Placement;
export function dragChips(rq: RoundQuestion, rng: Rng): string[]; // each slot's answers[0] + 1–2 decoys from the slots' options, shuffled
```

The screen follows the mockup's right panel: "Question N of 5", the source line ("From your draft · <rule title>" when glowing, "Review" when `review`), streak and honey chips, the sentence with blanks, then the mode-specific input:
- `pick`: three glossy answer hexes (`answers[0]` + two `options`, shuffled).
- `drag`: a tray of honey chips. Drag with pointer events, or click a chip and then a blank (Enter/Space on the keyboard). Pickup and drop sounds play.
- `type`: one labeled input.
- `blanks`: 2–3 labeled inputs, one per slot.

"Check" grades with `answerQuestion`, colors each blank green or red, shows each wrong blank's `expected` in bold, the rule's `why` from `RULE_INFO`, and the honey earned. Then it plays sounds: `correct`/`wrong`, `streak` (step = in-round streak) at 3+, `fill` per level up, `full` when a cell reaches 3. The state is saved after every answer. If saving fails, show "Progress not saved" and keep going. After the last question: `finishRound`, save, `finish` sound, the board comes back with the changed cells animating their honey rising and Buzz sparkling. `?rule=` starts `buildRound({ focusRule })` right away.

- [ ] **Step 1: Write the failing tests**

```ts
it('places, swaps back to tray, and unplaces', () => {
  let p = startPlacement(['Nov. 5', '3 p.m.', 'Nov 5'], 2);
  p = place(p, 'Nov 5', 0);
  p = place(p, 'Nov. 5', 0);
  expect(p.blanks).toEqual(['Nov. 5', null]);
  expect(p.tray).toContain('Nov 5');
  p = unplace(p, 0);
  expect(p.blanks).toEqual([null, null]);
  expect(p.tray).toHaveLength(3);
});
it('drag chips include every answer and at least one decoy', () => {
  const rq = buildRound({ state: emptyState(), flagged: {}, ruleIds: Object.keys(RULE_INFO), rng: seededRng(4), settings: DEFAULT_SETTINGS })
    .find((q) => q.mode === 'drag')!;
  const chips = dragChips(rq, seededRng(1));
  for (const s of rq.question.slots) expect(chips).toContain(s.answers[0]);
  expect(chips.length).toBeGreaterThan(rq.question.slots.length);
});
```

- [ ] **Step 2: Run them and see them fail**

Run: `npx vitest run src/hive/drag.test.ts`
Expected: FAIL

- [ ] **Step 3: Implement `drag.ts`, then `play.ts`, and wire them into `page.ts`.**

- [ ] **Step 4: Check it**

Run: `npm test && npm run typecheck && npm run build`. Then in the preview (`hive.html`), play a full round with each mode: drag with the mouse, drag with keyboard click-click, type a right answer with extra spaces, and check that a wrong blank shows its hint. Use `?rule=ap.times` for a focus round. Check that sounds play and the 🔇 toggle silences them, and that the board shows the filled cells after the round. Turn on macOS "Reduce motion" and check the bees stop.
Expected: everything above works in the preview, and in the unpacked extension from a card's "Practice this rule 🐝".

- [ ] **Step 5: Commit**

```bash
git add src/hive
git commit -m "Hive: play rounds with pick, drag, type and fill-the-blanks"
```

### Task 11: Privacy, docs, version and package

**Files:**
- Modify: `PRIVACY.md`, `docs/website-context.md`, `docs/spec.md` (Learn mode section → "Replaced by the Hive", with a link to the design), `README.md` (a short "The Hive" section and the preview URL), `package.json` (version `0.2.0`)

- [ ] **Step 1: Update `PRIVACY.md` "What Buzzword saves"** with: "Your Hive progress: how full each rule's cell is, your streak, your honey score, whether sound is on, and which rules were flagged in your checks (rule names and counts only). It's kept in Chrome's storage. If Chrome sync is on, Chrome syncs it to your own Google account so it follows you to your other computers. No one else can see it." Change the effective date. Mirror the same facts in `docs/website-context.md`.

- [ ] **Step 2: Bump the version and package it**

Run: `npm version 0.2.0 --no-git-tag-version && npm test && npm run typecheck && npm run package`
Expected: PASS, and `Packed release/buzzword-0.2.0.zip`. `unzip -p release/buzzword-0.2.0.zip manifest.json` shows the same four permissions as before and contains `hive.html` in the zip listing.

- [ ] **Step 3: Commit**

```bash
git add PRIVACY.md docs README.md package.json package-lock.json
git commit -m "Hive: privacy policy, docs and version 0.2.0"
```
