# Hive follow-ups

Small issues found in the final review of the Hive branch (Nov. 28, 2026). None of them lose progress or teach a wrong rule. Each entry says where the problem is and how to fix it.

## Open issues

### 1. Streak chip shows a broken streak
- **Where:** `src/hive/board.ts` (`chips`, `boardView`) and the chips in `src/hive/play.ts`
- **What happens:** If your last round was three days ago, the board still says "5-day streak" until you finish another round. The streak only resets in `finishRound`.
- **Fix:** When drawing, show 0 if `streak.lastDay` is before yesterday. `game.ts` has a private `dayBefore` helper you can reuse. Add a test in `board.test.ts`.

### 2. Two checks finishing at once can lose a flag count
- **Where:** `src/hive/store.ts`, `addFlags`. It reads `hiveFlagged`, then writes it back.
- **What happens:** If checks in two docs finish at the same moment, one rule's count (or a new entry) can be lost. The only effect is a slightly lower count, or a missing red glow.
- **Fix:** Queue `addFlags` calls in the background worker so they run one at a time, for example by chaining each call onto the previous promise.

### 3. A drag can get stuck
- **Where:** the pointer handlers in `src/hive/play.ts`
- **What happens:** If you release the mouse outside the browser window, `pointerup` may never arrive. The ghost chip and the `drag` state stay until your next click.
- **Fix:** Call `setPointerCapture(e.pointerId)` on `pointerdown`, or clear `drag` on `lostpointercapture` and on window `blur`.

### 4. A typed "…" is marked wrong without saying why
- **Where:** the `punct.ellipsis` and `quotes.fillers` questions (with the ellipsis setting), graded in `src/hive/grade.ts`
- **What happens:** The single "…" character is marked wrong. That's correct for AP, but the feedback only shows the expected `a ... b`.
- **Fix:** If the typed answer contains `…`, add a hint: "Type three periods, not the … character."

## Known limits, decided on purpose

- **An open Hive tab doesn't show new red glows.** After a new check, refresh the Hive tab to see them. A `chrome.storage.onChanged` listener in `src/hive/page.ts` could update the board live.
- **Playing in two tabs at once can lose a little honey.** When two tabs save, the merge keeps the larger honey total instead of adding both tabs' earnings. Rule progress is merged correctly, with the newest answer winning.
- **The big-city list needs checking.** Verify `STANDALONE` in `src/engine/rules/ap.ts` against the AP Stylebook during the trial, which ends around Dec. 23. Also see `docs/ap-rule-notes.md` §7.

## Not checked automatically

These need a person:

- whether the sounds play, how they sound, and that 🔇 silences them
- that the bees and the glow stop moving with macOS "Reduce motion" on
