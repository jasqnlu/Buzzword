# House rule map: The B style guide → Buzzword rules

Source: `the-b-style-guide.md`. AP details: `ap-rule-notes.md`.
**House rules win over AP** (the guide says AP applies only where it doesn't specify a rule).

Tiers: **Safe** = pattern rule, automatic suggestion OK · **Sidebar** = flag only, a human decides · **Context** = later context rule · **LLM** = later optional LLM pass · **Out** = not a text rule, or out of scope

---

## ⚠️ Where the guide disagrees with current AP (decide before coding)

| Topic | The B guide | Current AP (checked Nov. 23) | Recommendation |
|---|---|---|---|
| **Percent** | Word: `16 percent`, never `%`. The guide says this *is* AP style. | `%` sign since **2019**. | **Decided Nov. 30: the % sign is the default.** The word form is still a setting. |
| **over / more than** | `more than` with numbers | `over` is fine (since 2014) | Keep the house rule: it's an explicit choice, and an easy safe rule. |
| **Day of the week with a date** | Never together. | Fine. | **Decided Dec. 1: keep both.** Buzzword doesn't flag or teach against it. |
| **Midnight** | 12 a.m. → `midnight` | Avoid `midnight` when the day is unclear | House wins, so `12 a.m. → midnight` becomes **safe** again. |
| **Year in dates** | Omit if within 12 months of publication | Omit if in the current year | House wins. Context rule (needs the publish date). |
| **Dr.** | Medical doctors only | Medical, dental, optometry, osteopathic, podiatry and veterinary doctors | Minor. Follow AP, or confirm with the EIC. |

Agrees with AP (verified): `adviser`, `website`, `email`, contractions, a.m./p.m., ages, month abbreviations. Nice memory aid from the guide: *abbreviate months longer than five letters*. That gives exactly AP's list.

---

## Safe pattern rules (strong MVP candidates)

These are cheap, almost always wrong when they match, and they come up a lot in student drafts.

| id | Wrong → Right | Notes |
|---|---|---|
| `house.grade-names` | `10th grader(s)` → `sophomore(s)`; 11th → junior; 12th → senior; 9th → freshman | Also lowercase `Sophomore/Junior/Senior` mid-sentence, **except** before an officer title (`Sophomore Vice President`) |
| `house.vice-principal` | `vice-principal` → `vice principal` (sure); `assistant principal` → `vice principal` (alert); mid-sentence `Vice Principal` with no name after it → `vice principal` | Decided by the user Dec. 15, 2026: follow AP and read the guide's "not Vice Principals" as the no-name case. Capitalized right before a name (`Vice Principal Dana Lee`, never flagged); lowercase after a name or with no name (`Dana Lee, the vice principal`). Lowercase `vice principal Dana Lee` is a question card, no fix ("the school's vice principal Dana Lee" is debatable). `Vice Principal` before other capitalized words (`Vice Principal Office`) is a card too |
| `house.website-email` | `web site`, `Web site`, `e-mail` → `website`, `email` | Merges with AP rule 10 |
| `house.site-url` | `theburlingameb.org` (any case) → `TheBurlingameB.org` | |
| `house.adviser` | `advisor` → `adviser` | |
| `house.one-space` | two or more spaces after a period → one | Formatting rule |
| `house.punct-inside-quotes` | `”,` → `,”`  ·  `”.` → `.”` | |
| `house.said-verbs` | `,” Smith explained.` → `,” Smith said.` (retorted, explained, replied, blurted, noted, confirmed, smiled, lamented, stated, exclaimed...) | Only right after a closing quote |
| `house.said-order` | `,” said Lee.` → `,” Lee said.` | Only when the subject is 1–3 words or a class year + name. Long titles are exempt, so longer subjects go to Sidebar |
| `house.jv` | `junior varsity`, `J.V.` → `JV` | |
| `house.varsity-lower` | `Varsity` mid-sentence → `varsity` | |
| `house.coach-lower` | `Head Coach`, `Coach`, `Assistant Coach` before a name → lowercase | Not at the start of a sentence |
| `house.blue-devils` | `Blue Devil's`, `blue devils`, `devils` → `Blue Devils` / `Devils` | |
| `house.decade-apostrophe` | `1960's` → `1960s`; `'90's` → `'90s` | Acronym plurals (`UC's`) go to Sidebar, since they might be possessive |
| `house.ucsc` | `UCSC` → `UC Santa Cruz` | |
| `house.more-than` | `over 20` → `more than 20` (over + figure) | Test against sports scores (`a 3-2 win over Aragon` has no figure after `over`) |
| `house.midnight-noon` | `12 a.m.` → `midnight`, `12 p.m.` → `noon`, `12 noon` → `noon` | Replaces AP rule 6 |

## Sidebar flags (Buzzword spots it, a human fixes it)

- `Mr.` / `Mrs.` / `Ms.` before a name → use the full name first, then the last name.
- Exclamation marks outside quotes (no exclamation marks).
- `PR`, `SB` → `personal record`, `season best` (PR can also mean public relations, so a human checks).
- `boy's` / `girl's` / `boys` / `girls` + a sport → `men's` / `women's`.
- Sentence starting with a numeral (except years). The fix needs the number spelled out. Could become Safe for simple numbers later.
- `says` after a quote → `said` (features are exempt, and Buzzword can't tell which kind of story it is).
- Room numbers not in `A112` form (`Room A-112`, `room 112`).
- `Dr.` before a name (check that the person is a medical doctor).
- Contractions outside quotes (noisy; maybe off by default).
- `Burlingame High School` / `BHS` → `Burlingame`. Probably Safe, but `Burlingame High School graduate` reads oddly as `Burlingame graduate`, so check with the EIC.

Name rules (use the story map, alerts only, not in the Hive):

- `house.full-name-first`: a person's first mention should use the full name.
- `house.last-name-after`: after the first mention, use the last name only.
- `house.family-first-name`: flags a last name two people share, once both are named.
- `house.asb-first`: write out `Associated Student Body (ASB)` before using `ASB`.

## Context rules (later, need first/second-reference tracking)

- UC names: `UC Davis` → `UCD`, `UCSB`, `UCSD` on second reference; `UC Berkeley` → `Berkeley` or `Cal`; UCLA always; no abbreviation for Irvine, Riverside or Merced.
- Officer titles: capitalized before a name (`ASB Vice President`), lowercase as a description.
- Class names: lowercase subjects (`math`, `biology`) unless it's a language or a full special-class name (`AP Statistics`, `ROP Desktop Publishing`).
- Team or band as `it`, not `their`/`them`.
- Other schools' mascots only after the school is named, and capitalized.
- One quote per paragraph; new speaker = new paragraph.
- Ages always in figures (except at the start of a sentence).
- Composition titles in quotes (jazz draft: song titles).

## LLM pass (later, optional)

- Past tense only (features are exempt).
- Backing into quotes ("When asked about..., Brown said...").
- Buildings or districts doing things ("DJUSD plans...").
- since/because, who/that, affect/effect, its/it's, your/you're, their/there. These are grammar, a spec non-goal, but the guide lists them as common mistakes. Worth reconsidering for v2.
- Quotes used only for facts.

## Out of scope for text rules

- **Flush-left alignment**: possible later as a Docs *formatting* check (paragraph alignment), not a text rule.
- **Captions**: full names, present tense, no repeating the headline. These belong to the Phase 2 caption checks.
- **Read the sports section for your sport**: a training reminder, not a rule.

---

## Effect on the MVP

The spec's MVP is 10 AP rules. The guide adds about 18 safe rules that are cheaper than most AP rules and fire more often in student drafts (said-verbs, punctuation inside quotes, grade names, double spaces). Suggested MVP: the AP rules that survived the check, plus the safe house rules above. The architecture already supports this with two rule packs, `ap` and `house`. Where both packs have a rule for the same thing, the `house` rule replaces the `ap` one (percent, midnight).

**Oxford comma (decided Nov. 30, 2026):** The B uses it (`house.oxford-comma`). Since Dec. 1 the alert is a question with no fix button: “Does this need an Oxford comma?”, with what counts as a list and what doesn't.

**Questions, not fixes (Dec. 1, 2026):** when the right fix depends on what the writer means, the alert asks and explains instead of offering a Suggest button. Besides the Oxford comma, that covers `over` before a number (`house.more-than`: an amount, or a place like `over two defenders`?), `says` (`house.says`: is the whole story a present-tense feature?) and a capitalized class year mid-sentence (`house.grade-names`: part of a title or group name?). `10th grader` → `sophomore` still gets a fix. This replaces `No Oxford commas` in the Nov. 23 guide copy, and differs from AP.

## Story map score

`src/engine/score.test.ts` checks 12 marked stories (6 held out) and compares Buzzword's alerts with the mistakes marked by hand. Fewer is better.

| Set | Wrong alerts: before, story map, now | Misses: before, story map, now | Wrong suggestions |
|---|---|---|---|
| All 12 stories | 20, 14, 3 | 48, 34, 22 | 0 |
| Held 6 | 11, 9, 3 | 26, 18, 16 | 0 |

The Dec. 1 fixes: class years that start a group's name (`the Junior Devils`), `says` in a present-tense feature, `a 3 to 0 win`, speakers after a quote (`director Grant Ito explained`), and Oxford commas in lists that keep going (`sorted, boxed and delivered the cans`). The Oxford change caught 6 of 8 practice misses but none of the 10 held ones, so it fits the practice stories better than real drafts.

The stories were written by the builders, so real drafts may score differently. `house.family-first-name` caught none of its five marks: the marked names start sentences without “said,” or the story doesn’t clearly show two people. It does fire in clear cases, such as `“Great,” Ortega said` after both Ortegas are named.
