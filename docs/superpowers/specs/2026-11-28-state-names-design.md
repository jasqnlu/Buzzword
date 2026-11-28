# State names that know when they're needed (short design)

*Nov. 28, 2026 · small change*

## Why
`ap.state-names` only changes the **form** of a state after a city (`Santa Clara, Calif.` → `Santa Clara, California`). It never asks whether the state is **needed**. The B is a California paper, so for California places the state is noise: readers already know. This settles the spec's open question ("`Burlingame, CA` → `Burlingame, California` or just `Burlingame`?"): **drop it**.

## What changes
| Text | Today | After |
|---|---|---|
| `held in Santa Clara, Calif., on Saturday` | `…Santa Clara, California, on…` | `held in Santa Clara on Saturday` |
| `Burlingame, CA` / `Burlingame, California` | spelled out / untouched | `Burlingame` |
| `moved to Chicago, Ill.` | `Chicago, Illinois` | `Chicago` (AP stand-alone city) |
| `moved to Reno, Nev.` | `Reno, Nevada` | `Reno, Nevada` (unchanged behavior) |

- **New rule `ap.state-not-needed`** ("State not needed", category Places, `safe: true`): after a city, a state in any form is removed when the state is **California** (home state) or the city is on AP's **stand-alone cities** list (Atlanta, Baltimore, Boston, Chicago, Cincinnati, Cleveland, Dallas, Denver, Detroit, Honolulu, Houston, Indianapolis, Las Vegas, Los Angeles, Miami, Milwaukee, Minneapolis, New Orleans, New York, Oklahoma City, Philadelphia, Phoenix, Pittsburgh, St. Louis, Salt Lake City, San Antonio, San Diego, San Francisco, Seattle, Washington). It removes the state **and its commas**: the comma before it, plus the comma after it when the sentence goes on.
- **`ap.state-names`** keeps spelling out abbreviations, but skips any match the new rule handles, so the two never fight over the same words.
- **In quotes:** the new rule uses `inQuotes: 'skip'`, because removing words changes a quote. `ap.state-names` stays `apply` (form only).
- **Sentence-ending abbreviation:** `…Santa Clara, Calif. Burlingame will…` → `…Santa Clara. Burlingame will…` (the abbreviation's period was also the sentence's period, so it stays).
- **Home state is a constant** (`HOME_STATE = 'California'`), not a setting. Nobody else uses Buzzword.

## Approaches considered
1. **New rule + skip in the old one** (chosen): each rule has one job and one reason/why text, and the Hive can teach them as two separate cells.
2. Extend `ap.state-names` to sometimes delete: one rule with two different explanations, which is confusing in a card and a quiz.
3. A city gazetteer (know every California city): unnecessary, because the state written after the city already tells us it's California.

## Non-goals
Bare state names with no city (`she moved to Calif.`), datelines, and foreign cities.

## Done when
- Tests cover the table above, the mid-sentence comma, the sentence-ending period, a quote (untouched), and `Reno, Nev.` (still spelled out).
- The sample article's `Santa Clara, Calif.` becomes a removal, and `src/engine/sample.test.ts` is updated.
- `docs/spec.md`'s open question is marked decided, and `docs/ap-rule-notes.md` lists the stand-alone cities to **double-check against the Stylebook** during the trial (ends ~Dec. 23).
