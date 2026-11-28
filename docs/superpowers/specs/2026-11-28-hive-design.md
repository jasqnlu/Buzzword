# The Hive: a honeycomb game for learning AP and B style by heart

*Nov. 28, 2026 · project · replaces "Learn mode" in `docs/spec.md`*

## Intent
Reporters at The Burlingame B should **understand each AP and house style rule and know it by heart**, recalling `Nov. 5` or `3 p.m.` without looking anything up. Buzzword already fixes mistakes; the Hive teaches the rules behind them, as a game people want to come back to.

Who plays: any staff member, new or experienced, whenever they like. No one is ever forced to play.

## Goals
- A fun, beehive-themed game: every rule is a honeycomb cell that fills with honey as you learn it.
- Learning that sticks: recall over recognition, and "known by heart" only after correct answers on **different days**.
- **Mistake feed:** rules Buzzword flagged in *your own* drafts glow red and come up first.
- Easy to reach from the check screen, optional at every step.

## Non-goals
- Leaderboards, sharing, or anyone else seeing your progress (**everything stays private**).
- A server, accounts, or anything that sends data out of the browser.
- The Apps Script add-on version (extension only, for now).
- Questions written by AI at runtime.

## Anti-goals (would make this a failure even if it works)
- Blocking or slowing down fixing a draft. The check flow never waits on the game.
- Copying AP Stylebook wording. Every explanation is in our own words (`reason`/`why` from the rules).
- Real students' or staff names in questions. Use made-up names.
- Breaking the privacy policy's promise that nothing leaves the browser.

## Approaches considered
1. **Hive page inside the extension, in its own tab** (chosen). Plain TypeScript + SVG + CSS animations, same as the panel. Room for the full board, reuses the engine, no new libraries or permissions.
2. Full-screen overlay on top of the Google Doc: stays in the doc, but cramped and fights Docs' scrolling and shortcuts.
3. Option 1 with React and an animation library: smoother animation for less work, but adds a framework and weight to a codebase that has none.

Earlier choice: of three game directions (hive map, flight-path levels, timed arcade), the user picked **the hive map, with the arcade's streaks and honey score**. Learn mode's original "quiz before each suggestion" was dropped in favor of an optional link.

## What the user sees

### Entry points (decided)
- Bee panel: a **"Visit the hive 🍯"** button under the check buttons.
- Every flagged card: a **"Practice this rule 🐝"** link next to "Why?", "Find in doc" and "Ignore". It opens the Hive straight into a short round for that one rule.
- Both open `hive.html` in a **new tab**. The doc and panel stay as they are.

### The Hive page (decided: approved mockup `hive-look-v2`)
- Warm honey background. Title "The Hive", subtitle "Fill every cell to know The B's style by heart".
- **47 cells, one per rule**, grouped by the rule's category (Dates, Times, Numbers, Places, People, Quotes, Punctuation, Sports, Words), each labeled with the rule's short title.
- Cell look, from the user's reference image: glossy honey hexagon, a lighter inner oval, a white shine streak bottom-left and two shine dots.
  - **Empty wax** (pale, outlined): not started.
  - **One-third / two-thirds full**: honey level rises inside the cell.
  - **Full glossy honey**: known by heart.
  - **Red glow**: flagged in your drafts and not practiced since (mistake feed).
- **Burlingame bees** (the real Buzz mascot SVG) fly around on dotted flight paths, with gentle CSS animation.
- **Honey jar** (red B-colored lid, honey drip) fills with overall mastery and shows "12/47 by heart".
- **Day streak chip** ("🔥 4-day streak") and a running **honey score** (🍯).
- Big red **"▶ Play a round"** button: "5 questions · your draft mistakes come first".
- Clicking a cell shows that rule: title, our `why` text, an example, and "Practice this one".

### A round (decided: mockup)
- 5 questions (3 when started from one rule). Header: "Question 3 of 5", where the rule came from ("From your draft · Time of day"), the **in-round streak** chip and the honey earned.
- Question types (added Nov. 28 at the user's request: multi-blank typing and drag and drop):
  1. **Pick the hex**: a sentence with the wrong part highlighted, and 3 glossy answer hexes to choose from.
  2. **Drag the honey**: a sentence with 1–3 blanks and a tray of answer chips (small honey hexes), including 1–2 wrong decoys. Drag each chip into a blank. Also works without a mouse: click or press Enter on a chip, then on a blank. Uses pointer events, so it works with touch on Chromebooks and tablets.
  3. **Type the fix**: one highlighted part to rewrite in our style.
  4. **Fill the blanks**: a sentence with **2 or 3 typed blanks**, each a different spot to fix. A blank can belong to a different rule than its neighbor (`The rally is on [Nov. 5] at [3 p.m.]`), so one question can practice two rules at once.
- Each blank is graded on its own and turns green or red. A question is "correct" for a rule only if every blank for that rule is right.
- After each answer: right/wrong, honey earned, and the rule's explanation in our own words with the correct form in bold.
- End of round: the cells you worked on fill with an animation, the jar updates and Buzz does the happy sparkle.

## Rules of the game (my proposals, accepted in conversation)
- **Filling a cell:** each correct answer adds one-third of honey. A cell can gain at most one-third per day, and it can only become **full** if its correct answers span **at least two different days**.
- **Wrong answers:** drop a full cell to two-thirds and a partly full cell by one-third (never below empty). That's the cost of not knowing it by heart.
- **Picking questions for a round,** in order: glowing (draft-mistake) rules, most recent first; then partly full; then empty; plus **one review question** from a full cell if any exist, so known rules stay known.
- **Question types by level:** an empty cell starts with "pick the hex" or "drag the honey"; from one-third full, at least half the questions are typed ("type the fix" or "fill the blanks"). A round has at least one drag question and at least one multi-blank question whenever the picked rules allow it, so rounds feel varied.
- **Multi-rule questions:** in "drag the honey" and "fill the blanks", each blank credits **its own** rule's cell (a right date blank fills the Dates cell even if the time blank was wrong).
- **Honey score:** 10 per correct pick or dragged blank, 20 per correct typed blank, ×2 while the in-round streak is 3 or more. The score is just for fun. Mastery comes only from cell levels.
- **Day streak:** consecutive local calendar days with at least one finished round.
- **Mistake glow:** a rule glows after a check flags it, and stops glowing once the user answers a question for that rule correctly after it was flagged.

## Sound effects (added Nov. 28 at the user's request)
- Short, cheerful sounds **made in the browser with the Web Audio API** (my call): no audio files, so nothing to license or download, and the extension stays small.
  - **Correct:** a quick rising "bzzt-ding" (a buzzy tone sliding up into a chime).
  - **Wrong:** a soft low "bonk", never harsh.
  - **Chip picked up / dropped in a blank:** a tiny buzz / a soft "plop".
  - **Streak of 3+:** a little chime that rises with each extra right answer.
  - **Cell fills by a third:** a honey "glug". **Cell becomes full:** a short happy fanfare with Buzz's sparkle.
  - **Round finished:** a jar "clink".
- A **🔊 / 🔇 button** in the top corner, remembered in the Hive state. Sounds start **on** (my call), quiet volume.
- Sounds only play after the user clicks something (browsers block audio before that anyway) and never in the background tab.

## Question bank
- `src/hive/questions/`: one module per rule (or per small group of rules), exporting **generators** that build questions with fresh values (random months, days, times, amounts, made-up names, Bay Area places). Rules that can't be templated (Dr., honorifics, room numbers, stutters, slang spellings and so on) get **hand-written** questions: at least 5 per rule.
- Every question has: the sentence, one or more **slots** (each with its rule id, the wrong original text, the correct answer(s), and wrong options used as hex choices or drag decoys), and the explanation for each slot's rule (taken from the rule's `reason`/`why` so it never drifts).
- Questions use made-up names and Burlingame-flavored situations (rallies, bake sales, games, clubs), never real people.

## Grading typed answers
1. Normalize: trim, collapse spaces, curly/straight quotes, a trailing period.
2. Match against the question's accepted answers: correct.
3. Otherwise run the real rule engine (`check()`) on the typed sentence. If **this rule** still fires: wrong, and show that rule's hint. If it doesn't fire but the answer still doesn't match: wrong, and show the correct answer (prevents "delete everything" answers).

## Data and storage
- `chrome.storage.sync`, under one key `hive`. It's private to the user's Google account and lets progress follow them across their Chrome devices when Chrome sync is on. **My call.** Size is tiny (~47 small entries, well under the 8 KB per-item limit).
  ```ts
  interface HiveState {
    sound: boolean;
    rules: Record<string, { level: 0 | 1 | 2 | 3; lastCorrectDay?: string; correctDays: string[] /* max 3 */ }>;
    flagged: Record<string, { lastFlagged: number; count: number }>; // mistake feed
    honey: number;
    streak: { days: number; lastDay?: string };
  }
  ```
- **Mistake feed source:** after each check, the background worker adds every flagged rule id (both suggestions and cards) to `flagged`. Rule ids and counts only, never document text.

## Code layout (builder may adjust)
- `src/hive/game.ts`: the pure game logic (levels, streaks, round picking, scoring, grading). Fully unit-tested, no Chrome APIs.
- `src/hive/questions/*.ts`: the question bank + tests.
- `src/hive/hive.ts` + `hive.css`: the page (renders the SVG board, rounds and animations), reading and writing `chrome.storage.sync`.
- `scripts/build.mjs`: writes `dist-extension/hive.html` + `hive.js` (extension pages can't run inline scripts). The fonts load the same way as `panel.html`.
- Panel (`src/sidebar/app.ts`): the two entry points. Opening the tab goes through the background worker (`chrome.tabs.create`, no new permission needed). In the Apps Script add-on, the entry points are hidden.
- `scripts/store-assets.mjs`: the mascot and glossy cell drawings can be shared with the page.

## Constraints
- **No new Chrome permissions.** The store listing stays the same apart from the description.
- **Privacy policy and store Privacy tab:** add that Buzzword keeps your Hive progress (rule levels, streak, honey score and which rules were flagged in your checks, never document text) in Chrome's storage, synced by Chrome if sync is on.
- Respect `prefers-reduced-motion`: bees and honey stop animating, and the board still works.
- Keyboard and screen readers: every cell, answer hex and drag chip is a real button with a label. Drag and drop always has the click-then-click alternative, and every blank is a labeled input.
- Works in light only (it's a honey-colored game), with readable contrast on the cell labels.
- Explanations come from each rule's `reason`/`why`, so the Hive and the cards always agree.

## Testing
- Unit tests for every game rule above (filling, the two-day requirement, wrong-answer drops, round order, streaks and scoring, grading).
- **Question bank self-check:** for every generated question, the engine must **flag the rule** on the wrong sentence and **not flag it** on each correct answer, and every wrong option must actually be wrong. This catches questions that teach the wrong thing.
- A manual run in the extension: start from a card's "Practice this rule", play a full round, check the cells and the jar, then come back the next day to fill a cell.

## Settled during review (my calls)
- **What you type:** "type the fix" and each "fill the blanks" blank ask for **that part only**, not the whole sentence. Grading puts the typed text back into the sentence and runs the engine on the full sentence.
- **Settings apply:** questions and grading follow the user's Buzzword settings (percent as word or `%`, fillers deleted or replaced with an ellipsis), so the Hive never contradicts the checker while those EIC questions are open.
- **Every rule needs questions:** a test fails if any rule in `RULE_INFO` has fewer than 5 questions or no generator. New rules (like `ap.state-not-needed`) get a cell the moment they ship.
- **Days are local calendar dates** (`YYYY-MM-DD` in the user's time zone) for streaks and the two-day rule.
- **Writes:** progress is saved once per answered question (well within Chrome's sync write limits). If saving fails, the round continues and shows a small "progress not saved" note.

## Left to the builder
Exact animation timing; how cells are arranged inside each category group; the wording of encouragement messages; how many hand-written questions beyond 5 per rule.
