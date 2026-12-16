# AP rule notes for Buzzword

Checked against AP Stylebook Online (58th edition), Nov. 23, 2026, during the free trial.
Written in our own words, not AP's. Don't paste Stylebook text here.

Legend: ✅ the spec rule is right · ⚠️ the spec rule needs a change · 🆕 a new rule or test case

---

## MVP rules

### 1–2. Months (`months`, `dates`) ✅
- Only **Jan., Feb., Aug., Sept., Oct., Nov., Dec.** are abbreviated, and only with a specific day. March, April, May, June and July are never abbreviated.
- Spell out the month when it stands alone or has only a year: `January 2016`, not `Jan. 2016`.
- Month + year: **no comma** between them (`January 2016`). Month + day + year: put commas around the year (`Feb. 14, 2025, was...`).
- Fix template: `Sept.`, not `Sep.`. The three-letter forms without periods are for tables only.
- 🆕 Tests: `October 2026` → no flag · `Sep. 5` → `Sept. 5` · `Mar. 3` → `March 3`.

### 3. No date ordinals (`dates`) ✅
- Date numbers never take st/nd/rd/th.
- 🆕 Must **not** flag ordinals that aren't dates: `27th Annual CSM Jazz Festival`, `the 10th third-grader`.

### 4. Percent (`percent, percentage, percentage points`) ⚠️
- Use `%` right after the number with no space: `45%`.
- Under 1%: leading zero (`0.6%`).
- ⚠️ **At the start of a sentence, spell out both the number and the word**: `Eighty-nine percent of...`. So `45 percent` at the start of a sentence must **not** become `45%`. The rule needs a sentence-start check.
- `zero percent` stays spelled out.
- `percentage` (no number) is correct and shouldn't be flagged.

### 5. Times (`times`, `a.m., p.m.`) ✅ with additions
- Use figures, lowercase `a.m.`/`p.m.` with periods. Use a colon only when there are minutes: `3 p.m.`, `3:30 p.m.`
- So `3:00 PM` → `3 p.m.`; `6pm` → `6 p.m.`; `6 PM` → `6 p.m.`
- 🆕 Ranges are fine as `9-11 a.m.` and `9 a.m. to 5 p.m.`
- 🆕 Sidebar-only flag for redundancy: `10 a.m. this morning`, `10 p.m. tonight`.
- `4 o'clock` is allowed. Don't flag it.
- 🆕 From the jazz draft: `starts at 8:30` has no a.m./p.m. Flag in the sidebar only (Buzzword can't guess which).

### 6. Noon / midnight (`noon`, `midnight`) ⚠️ **spec was partly wrong**
- `noon`: never put 12 in front. `12 noon` → `noon`; `12 p.m.` → `noon` (safe).
- ⚠️ `midnight`: AP now says to **avoid `midnight` when the day could be unclear** and to write `11:59 p.m. Thursday` or `12:01 a.m. Friday` instead. So `12 a.m.` → `midnight` is **not** a safe automatic fix. Make `12 a.m.` / `midnight` a sidebar-only flag.

### 7. State names (`state names`) ✅ with a local twist
- In body text, spell out state names, alone or after a city: `Burlingame, California`.
- No state is needed if it's the same as the dateline. **Decided Nov. 28:** The B drops the state for California places (`Santa Clara, Calif.,` → `Santa Clara`), rule `ap.state-not-needed`.
- AP also lets major U.S. cities stand alone. Buzzword's list, **to verify against the Stylebook during the trial (ends ~Dec. 23)**: Atlanta, Baltimore, Boston, Chicago, Cincinnati, Cleveland, Dallas, Denver, Detroit, Honolulu, Houston, Indianapolis, Las Vegas, Los Angeles, Miami, Milwaukee, Minneapolis, New Orleans, New York, Oklahoma City, Philadelphia, Phoenix, Pittsburgh, St. Louis, Salt Lake City, San Antonio, San Diego, San Francisco, Seattle, Washington.
- Abbreviations are OK in lists, tables, and **credit lines** (photo credits), so don't run this rule on the Photos table.
- 🆕 Also catch the older abbreviations in body text: `Calif.` → `California`.

### 8. Money (`dollars`, `cents`) ✅
- `$` + figures: `5 dollars` → `$5`. Casual uses with no figure stay as words ("give me a dollar").
- Under a dollar: `5 cents` (spelled-out word, figure number). `$0.05` → `5 cents` is a candidate rule.
- Millions: `$4.35 million`, no hyphen even before a noun (`$300 billion budget`). At most two decimal places.

### 9. Addresses (`addresses`) ⚠️ **broader than the spec**
- Only **Ave., Blvd., St.** are abbreviated, and only with a house number: `123 Main St.`
- Without a number, spell them out: `Main Street`.
- ⚠️ All other street words (Road, Drive, Lane, Terrace, Circle, Alley...) are **always spelled out**, so `123 Oak Rd.` → `123 Oak Road`. This is the reverse fix, and it's also safe.
- Numbered streets: First through Ninth spelled out, 10th and up in figures: `7 Fifth Ave.`, `100 21st St.`
- Compass points abbreviated only with a number: `222 E. 42nd St.`, but `East 42nd Street`.

### 10. Word list ✅ with additions
- `okay` → `OK` (`OK'd`, `OK'ing`, `OKs`)
- `towards` → `toward`
- `e-mail` → `email`. ⚠️ But other e- words **keep** the hyphen: `e-book`, `e-reader`, `e-commerce`. The rule must match `e-mail` only.
- 🆕 New in the 58th edition: **`healthcare` is now one word** (`health care` → `healthcare`).
- 🆕 New in the 58th edition: `asylum-seeker` → `asylum seeker` (no hyphen).

### 🆕 11. Ellipsis (`ellipsis` in Punctuation)
- Three periods, spaced like a word: one space before and after. `musician…You` → `musician ... You`
- If the text before it is a complete sentence, it ends with its own period, then a space, then the ellipsis.
- MVP-safe part: replace the single `…` character and fix the spacing. The complete-sentence period needs context, so keep it sidebar-only.
- Never start or end a direct quote with an ellipsis. That's a candidate sidebar flag.

---

## ⚠️ Quotes: AP disagrees with part of our plan

AP's quotations entry says:
- **Formatting rules DO apply inside quotes** when quoting *spoken* words: numbers, abbreviations, money, titles (`No. 1`, `St.`, `Gov.`, `$3`). So rules 1–9 run inside quotes. ✅
- **Word choice must NOT be changed in quotes.** AP's own example says not to change a speaker's `towards` to `toward`. So rule 10's `towards` must **skip quoted text**. `okay` → `OK` and `e-mail` → `email` are spelling and formatting, so they can still apply. (We should confirm this distinction.)
- **Written** quotes (from a letter, post, or statement) keep the writer's own style. Buzzword can't tell spoken from written, so this needs a human.
- **Filler words:** AP says small slips *may* be removed, but **only by replacing them with an ellipsis**, and with great care. Deleting `um`/`uh` outright is a **house-style choice that differs from AP**. The EIC should decide this knowingly.
- `gonna`/`wanna`: AP says don't use these spellings unless the speaker meant them for emphasis. Sidebar-only flag.
- AP no longer uses `(sic)`. Paraphrase instead.

---

## Later context rules (checked now so they're ready)

- **Numbers** (`numerals`): spell out one through nine, figures for 10 and up. Ages and units of measure always use figures (`5-year-old`). Time spans spell out one through nine (`eight years` ✅, `a six-year plan`). Spell out any number that starts a sentence (except years). From the jazz draft: `3 adjudicators` → `three adjudicators`.
- **Serial comma** (`comma`): no comma before and/or in a simple series. Keep it only if leaving it out would cause confusion. Jazz draft: `Ratings Scuffle Shuffle, Curveball, and Madrid` → drop the last comma.
- **Composition titles**: put song, album, book and movie titles in quotes. Capitalize everything except articles and prepositions/conjunctions of three letters or fewer (unless they come first or last). Jazz draft: song titles need quotes.
- **Titles** (`titles`): capitalize *formal* titles directly before a name. Lowercase *occupational* descriptions. Lowercase titles set off by commas or used without a name. Jazz draft: `CSM Jazz Festival Host Rob Delgado` → `host`. `Director of Music Dana Whitfield` depends on whether the school treats it as a formal title.
- **Grades** (`grade, grader`): no hyphen in most cases: `fourth grade student`, `first grader` (2019 change).
- **Millions** (`millions, billions, trillions`): `1.5 million`, not `1 1/2 million`. Keep the word in both halves of a range (`$2 million to $4 million`).
- **Years** (`years`): leave out the year for dates in the current year. Include it, with commas, for other years.

---

## Added Nov. 30, 2026 (`src/engine/rules/ap-more.ts`)

| Rule | Where it comes from | Type |
|---|---|---|
| `ap.small-numbers` | Notes above, checked against the 58th edition | Card |
| `ap.serial-comma` | Removed Nov. 30: The B uses the Oxford comma (`house.oxford-comma`) | None |
| `ap.millions` | Notes above, checked against the 58th edition | Suggestion |
| `ap.grade-hyphen` | Notes above, checked against the 58th edition | Suggestion |
| `ap.percent`: `%` is the default, with no space and a leading zero | Notes above, checked against the 58th edition | Suggestion |
| `ap.childcare` | Poynter and PR Newswire reports on the 58th edition | Card until verified. **Verify** |
| `ap.seasons` | PR Newswire report, longstanding rule | Card. **Verify** |
| `ap.spelling` | `barbecue`, `farmers market`: PR Newswire. `all right`: ACES. The rest (`internet`, `cellphone`, `webpage`, `T-shirt`) were written from general knowledge of AP style | Card until verified. **Verify every entry** |

**Not added, because only one report mentions them. Check these in the Stylebook:** `ceasefire` (one word as a noun), `fanbase`, `primetime`, `lipsync`, `jumpscare`, the spelling of `dox`, periods in bulleted lists, video game titles, and temperatures (figures except zero).

---

## Rules from public guides, added Nov. 30, 2026 (`src/engine/rules/guides.ts`)

Written in our own words from public summaries. An editor then looked up the AP rules in the Stylebook by hand and reported the results on Nov. 30, 2026 (short notes below). All are alerts, because a pattern can't always tell a word from part of a name.

Sources: **S** [SJSU Writing Center, AP Style, 2024](https://gcp-web.sjsu.edu/writingcenter/docs/handouts/AP%20Style-2024.pdf) (56th edition) · **K** [Kennesaw State Writing Center](https://campus.kennesaw.edu/current-students/academics/writing-center/resources/docs/style-specific/ap-general-rules.pdf) · **P9** [PR Newswire, Sept. 2026](https://mediablog.prnewswire.com/2026/09/09/ap-style-sept-2026/) · **P3** [March 2026](https://mediablog.prnewswire.com/2026/03/18/ap-style-march-2026) · **P12** [Dec. 2025](https://mediablog.prnewswire.com/2025/12/10/ap-style-december-2025) · **A** [ACES, April 2026](https://aceseditors.org/2026/04/24/ap-announces-stylebook-changes-healthcare-tops-list/) · **R** [PRSA, 2024](https://prsa.org/article/looking-at-the-latest-edition-of-the-ap-stylebook-ST-June24) · **B** The B's guide · **N** notes above · **G** general knowledge

| Rule | Source | Look up |
|---|---|---|
| `ap.ages` | S, K, B, N | ages |
| `ap.measurements` | S, K, N | dimensions, distances, temperatures |
| `ap.yardage` | P9 (yard lines, gains); other nouns: G | football |
| `ap.scores` | S (figures), P9 (hyphen) | scores |
| `ap.rank` | [UAMS](https://communications.uams.edu/web/kb/ap-style/) and [NIU](https://web.news.niu.edu/?p=206) (`No. 1`); no `#`: G | No. |
| `ap.no-en-dash` | S; spaced long dash: [Poynter, Jan. 2026](https://www.poynter.org/reporting-editing/2026/common-ap-style-mistakes-ren-laforme-rants/); `--`: G | dash, hyphen |
| `ap.job-titles` | K, B, N; word list: G. Sources disagree on professor | titles |
| `ap.title-after-name` | K, B, N | titles |
| `ap.degrees` | P9 | academic degrees |
| `ap.suicide` | P9 | suicide |
| `ap.acronym-parens` | K (never), S (unless recognizable). Sources differ; The B keeps ASB | abbreviations and acronyms |
| `ap.holidays` | P9, P3, P12; `daylight saving time`: S | each holiday |
| `ap.last-next-day` | S | time element |
| `ap.street-plural` | K | capitalization |
| `ap.prefixes` | R, [Poynter 2024](https://poynter.org/?p=1108666), [NAB](https://nab.org/styleGuide/prefixes.asp); some listed words: G | prefixes |
| `ap.sports-words` | P9, P3, P12. Kick off, play off and hand off stay two words as verbs; eSports is fine in formal names | each word |
| `ap.tech-names` | S, P12; `iPad`/`iPhone`: S | each word |
| `ap.ly-hyphen` | K, UAMS, [Missouri State](https://blogs.missouristate.edu/brand/2019/05/09/associated-press-style-guide-updates/) (adverbs); word list: G | hyphen |
| `ap.comprise` | UAMS (active voice); A only says to keep the words apart | compose, comprise |
| `ap.syllabuses` | P9 | syllabus |
| `ap.principal` | P9 | principal, principle |
| `house.class-names`, `house.who-that`, `house.group-it`, `house.mix-ups` | B | none needed; tried out as alerts first |

**Also learned:** our stand-alone city list matches all 30 in S (56th edition). S supports `internet`; S and P12 support `smartphone`. Temperatures, listed above as not added, are now in `ap.measurements` as an alert.

**Read but not used:** Purdue OWL (its notice forbids rewriting), Journalist's Resource (no-derivatives license), a 2014 high school sports guide (contradicts itself). Not read: Arkansas Pressbooks (refused automated reading), Auburn and Xavier (missing pages).

**Independent check, Nov. 30, 2026:** a second Claude agent tested all 25 with about 340 sentences and re-read the sources. Its false alarms are now regression tests in `guides.test.ts`. Secondary sources aren't the Stylebook, so the hand lookups below matter more.

### Hand lookups, reported Nov. 30, 2026

All 24 listed rules were confirmed, including `ap.childcare`, `ap.seasons` and `ap.spelling`. Notes:

- Temperatures: figures, but spell out zero.
- Professor Emeritus is capitalized.
- Degrees: better to say someone has a doctorate. Use Ph.D. sparingly.
- Prefixes: keep the hyphen before a capital and with doubled prefixes. `reelect` is closed up.
- Kickoff and playoff are nouns; kick off and play off are the verbs.
- Comprise: active voice only.
- Yard lines have no hyphen (`the 5 yard line`); gains do (`a 9-yard gain`). Looked up twice. P9 writes `5-yard line`, but the Stylebook lookup wins.
- Hyphens: before a noun in ages and measurements (`a 6-foot man`), never with spaces around them, none after -ly adverbs.
- Same vowel twice usually takes a hyphen (`anti-inflation`), but reelect, preeminent and cooperate are closed up.
- Not checked by a rule: compound modifiers such as `small-business owner`, because a pattern can't tell which words go together.

Also confirmed and added as alerts: `ap.underway`, `ap.premiere`, `ap.farther`, `ap.lay-lie`, `ap.company`, `ap.city-of`, `ap.brackets`, `ap.titled`, `ap.amid`.
Not answered, so not added: `myself`, quotation marks around slang, how to write school years.

Not in the Hive: `ap.suicide` (not a game topic), `ap.brackets` (the fix would change a quote) and the four `house.*` rules in that file (still being tried out).

### Hand lookups, reported Dec. 15, 2026

- Vice: vice titles are two words with no hyphen (vice president, vice principal). New safe rule `ap.vice` fixes vice-president, vice-chair(man/woman) and vice-chancellor and keeps each word's capital. Vice-principal is fixed by `house.vice-principal`. Capitalizing vice principal before a name is **settled** (user's decision, Dec. 15, 2026): capitalized right before a name (Vice Principal Dana Lee), lowercase after a name or with no name (Dana Lee, the vice principal). This applies a 2019 Ask the Editor answer about "principal" to vice principal, which is the user's reading, and reads The B guide's "not Vice Principals" as the no-name case. `house.vice-principal` no longer lowercases a title before a name: the hyphen fix keeps the capitals when a name follows, a capitalized title with no name after it is lowercased (sure only when punctuation, a lowercase word or the end follows; otherwise a card), and lowercase "vice principal Dana Lee" is a question card with no fix.
- Dimensions: heights use figures with the units written out (5 feet, 6 inches tall), hyphenated before a noun (the 5-foot-6-inch man, the 5-foot man). New card `ap.heights` asks about marks like 6'2" and 6’. A card, not a fix, because marks after a number can mean minutes and seconds. Not in the Hive.
- Dollars and cents: figures with $ ($4, $1.01, $2.50), which `ap.money` already does. Dropping .00 is **settled** (Dec. 15, 2026): the entry's examples never show .00, so whole dollars lose it. `ap.money` now fixes $5.00 → $5 and $1,000.00 → $1,000 (safe, inside quotes too, since it's formatting), including either end of a range ($5.00-$7.50 → $5-$7.50). Cents stay when there are some ($38.01). It skips $0.00, $5.00 million, amounts of a million or more ($1,500,000.00), longer decimals and links. New Hive question `numbers.zero-cents`.
- Quotations in the news: never change a speaker's words. Buzzword already works this way (word-choice rules skip quotes; formatting rules apply inside them, per the Nov. 23 notes). No change.
