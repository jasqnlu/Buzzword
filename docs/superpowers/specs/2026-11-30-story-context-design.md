# Story context design

Status: **approved 2026-12-01.** No code has been written.

Decided with the approval: The B uses the full name first, then the last name only, for students and adults alike. Name findings are alerts in the Buzzword panel, never comments or suggestions in the doc.

## Why

Most rules look at a few nearby words. `Junior League` and `Junior Sam Ortega` look alike, so Buzzword either proposes a wrong fix or misses a real mistake. It also can't check first and second references, which come up in nearly every story.

**Goal:** fewer wrong alerts and no new wrong suggestions, plus name checks.

## Constraints

- Rules only, no AI. No server. Everything runs in the browser.
- Everything new in this design is an alert in the panel. It never adds a comment or an automatic suggestion to the doc.
- Anything uncertain is an alert. An alert whose fix could break the sentence is a hint with no fix button.
- Real student names never go in the repo. The story map lives in memory for one check and is never saved.
- PR #6 ships without this.

## Approaches considered

| Way | Tradeoff | Choice |
|---|---|---|
| A. Story map: read the whole story, then run rules | Works right away. A name seen once can still fool it | **First** |
| B. Learn from Ignore and Reject | Needs use first. One person's mistake could teach it wrong | **Second, small** |
| C. Language model | Breaks the no-AI promise; sends drafts out or makes the extension much bigger | No |

## Part A: the story map

`buildStoryMap(text)` in a new `src/engine/story.ts`. Pure, no Google calls. `createContext` attaches it as `ctx.story`. Rules ask it questions; they don't each guess.

```ts
interface StoryMap {
  people: Person[];                  // full, first, last, every mention with its position
  named: Span[];                     // groups, events, titles of works
  personAt(offset: number): Person | null;
  namedAt(start: number, end: number): boolean;
}
```

### How it decides

**Evidence a capitalized pair is a person** (two kinds needed, one if marked ★):
- ★ next to a class year, job or title: `senior Maya Brooks`, `coach Sam Ortega`
- ★ the subject of said: `Maya Brooks said`
- the last word appears alone later, as a name
- followed by a comma and an age or description: `Maya Brooks, 17,`

**Evidence a capitalized phrase is a group, event or work:**
- ends in a group or event word: League, Club, Council, Center, Festival, Classic, Academy, Week, Day, Night
- is inside title quotation marks
- follows `the` mid-sentence: `the Junior League`

Repeating a phrase is not evidence: people's full names repeat too, and that repeat is what `house.last-name-after` looks for.

If both or neither fit, the map says nothing and the rule acts as it does today. A wrong guess must never turn an alert into a suggestion.

### What existing rules gain

| Rule | Today | With the map |
|---|---|---|
| `house.grade-names` | `Junior League` gets an alert offering `junior` | No alert for a named group. `Junior Sam Ortega` keeps its alert |
| `ap.job-titles` | Stops names using a word list | Asks `namedAt` as well |
| `house.oxford-comma` | Needs punctuation right after the list | Also flags adjective lists before a plural noun: `red, white and blue shirts`. Names known to be people count as list items |
| `house.noon-midnight` | `12 a.m. Monday` offers `midnight` | Hint with no button when a day or date follows. Needs no map |

### New rules (alerts, outside quotes only, not in the Hive at first)

| Rule | Flags | Skips |
|---|---|---|
| `house.full-name-first` | A known person's last name used before the full name | Names with no full form anywhere in the story |
| `house.last-name-after` | The full name used again | People who share a last name, photo captions, headlines, names inside quotes |
| `house.family-first-name` | Two people share a last name and a later mention uses only that last name | Plural family names (`the Ortegas`) |
| `house.asb-first` | `ASB` before `Associated Student Body (ASB)` | ASB officer titles, such as `ASB President` |

UC second references, publish dates, story type (news or feature) and the staff list are **not** in this design.

### Selections

**Check selection** gives rules only the selected text, so a full name above the selection would look missing. `planCheck` will build the map from the whole story and pass it to `check(text, { story })`, with rules still running only on the selection. Map positions are whole-story positions, so the plan also passes where the selection starts (`storyOffset`), and rules look up `offset + storyOffset`. If the selection can't be matched to the whole story, name rules stay off.

### Pending suggestions

Text inside a pending suggestion is hidden from rules today. If the hidden part touches a name, the map treats that name as unknown instead of guessing.

## Part B: learning from choices (after A)

- After the same rule is ignored or rejected for the same phrase in **two different docs**, Buzzword stops flagging that phrase. One click never teaches it.
- The phrase is the flagged text plus the capitalized word after it, so ignoring `Junior League` doesn't silence `Junior Sam Ortega`.
- Stored in `chrome.storage.local` as a hash with a random key made on that computer, plus a hash of each doc ID so two docs can be counted. No phrase text is saved. Someone with access to that computer's storage could still test guesses against a short phrase's hash, so the privacy policy must not call it impossible to reverse. The current policy says that about its hashes and needs the same correction.
- Today a tracked suggestion stores only a fingerprint and rule, so it must also store the phrase hash for a later rejection to count.
- A **Forget what Buzzword learned** button in Style settings, with a count.
- It only hides alerts. It never adds suggestions, and it can't turn a rule off completely.
- **It is per computer.** With no server, one reporter's choices don't teach anyone else's Buzzword.
- `PRIVACY.md` and the website privacy page change before this ships.

## Testing

1. Unit tests for the map: people, groups, shared last names, hyphenated and apostrophe names, single-name sources.
2. `fixtures/correct.ts` sentences still get no suggestion.
3. A new list of sentences where an alert must not offer a given fix.
4. A dozen made-up stories marked by hand with every real mistake. Record wrong alerts and misses before and after. **Ship only if wrong alerts go down and no suggestion is wrong.**
5. The jazz and sample drafts, then the built extension in Chromium with a fake doc.
6. Building the map takes under 50 ms on a 2,000-word story.

## Order

Each step is its own commit, and can ship alone:

1. The marked stories and the starting score, plus the `12 a.m.` hint
2. The story map and its tests
3. Existing rules use it
4. Name rules and whole-story selections
5. Part B, after A has been used on real drafts

## What would make this a failure

- A wrong automatic edit
- Name alerts noisy enough that reporters skip the panel
- Any story text or name saved or sent anywhere

## Left to the builder

Exact word lists, scoring details and file layout, within the rules above.
