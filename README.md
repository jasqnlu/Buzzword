<p align="center">
  <img src="docs/images/icon.png" width="96" alt="Buzz the bee holding a Burlingame B pen">
</p>

<h1 align="center">Buzzword</h1>

<p align="center">
  <b>AP and house style checks for Google Docs drafts, made for the staff of <i>The Burlingame B</i>.</b><br>
  Buzz reads your draft, suggests the fixes, and helps you learn the rules by heart.
</p>

<p align="center">
  <img alt="Chrome extension, Manifest V3" src="https://img.shields.io/badge/Chrome-Manifest%20V3-e0262d?logo=googlechrome&logoColor=white">
  <img alt="Version 0.2.0" src="https://img.shields.io/badge/version-0.2.0-f5a524">
  <img alt="Rules only, no AI" src="https://img.shields.io/badge/rules%20only-no%20AI-2b1d00">
  <img alt="80 style rules" src="https://img.shields.io/badge/style%20rules-80-fbb424">
</p>

<p align="center">
  <img src="docs/images/check.png" width="820" alt="Buzzword's panel next to a draft, with suggested fixes shown in green and crossed-out text">
</p>

---

## 🐝 What it does

Click the bee in any Google Doc, then click **Check whole story**.

- **✏️ Fixes show up as real suggestions.** Only fixes Buzzword is sure about are added as ordinary Google Docs suggestions, so you accept or reject each one the way you already do. Buzzword never edits your text on its own.
- **🙋 The tricky ones are left to you.** Anything that might be a false alarm or needs a person, like *Mr. Park* or *Room 112*, gets a card explaining the rule, with **Find in doc**, **Ignore** and **Why?**.
- **📰 It knows the whole style guide.** 80 rules based on AP style and *The B*'s own guide: dates, times, numbers, places, people, quotes, punctuation, sports and word choice. 25 are new alerts that aren't in the Hive yet, and 21 of those are still being checked against the Stylebook.
- **🧠 It reads the context.** For example, it drops the state after California cities (*Santa Clara, ~~Calif.,~~*) but spells it out elsewhere (*Reno, Nevada*). It also leaves word choice alone inside quotes, so speakers keep their own words.
- **🔒 It stays private.** Buzzword uses rules, not AI. Your text is checked in your browser and goes only to Google's own Docs API. Buzzword has no server. See the [privacy policy](PRIVACY.md).

## 🍯 The Hive

<p align="center">
  <img src="docs/images/hive.png" width="820" alt="The Hive: a board of glossy honeycomb cells, some full of honey, some glowing red, with a honey jar and flying bees">
</p>

The Hive is a quiz game for learning *The B*'s style by heart. Open it from **Visit the hive 🍯** in the panel, or from **Practice this rule 🐝** on any card.

- **One cell per rule.** Each cell fills with honey a third at a time, at most once a day, so a full cell means you've gotten the rule right on three different days.
- **Your mistakes come first.** Rules Buzzword flagged in your own drafts glow red until you answer them correctly.
- **Set up your own game.** Next to Start, choose the game, the question types, the length and an optional 60-second deadline:
  - **Mixed:** pick a hex, drag and drop, type it, fill the blanks, or fix a sentence with nothing marked
  - **Random swarm:** random sentences with three or four fixes each
  - **Copy desk:** edit a whole story where some lines are already right
- **Streaks, honey and sound.** Three right answers in a row earn double honey. A day streak keeps you coming back, and buzzes, chimes and a jar clink play along (🔇 turns them off).
- **Never in your way.** Practice is always optional. The Hive never blocks a check or a suggestion.
- **Private by design.** Progress stays in Chrome's storage: rule names, levels and scores only, never your text. There are no leaderboards.

<p align="center">
  <img src="docs/images/round.png" width="600" alt="A Hive question: drag the right month into the blank, with honey-colored answer chips">
</p>

## 🚀 Install

**Chrome Web Store:** coming soon.

**From source (unpacked):**

```sh
npm install
npm run build
```

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and choose the `dist-extension/` folder.
3. Open a Google Doc, click the bee in the bottom-right corner, and sign in with Google the first time.

Buzzword also runs as a Google Docs add-on through Apps Script. See [Running as an Apps Script add-on](#running-as-an-apps-script-add-on) below.

## 🧪 Try it without Google

The preview runs the real rule engine on a made-up robotics story, plus the Hive. No sign-in is needed.

```sh
npm run build
cd preview && python3 -m http.server 4178
```

- **Checker:** open http://127.0.0.1:4178/. Click the bee, then **Check whole story**. Use **Accept all**, **Reject all**, or each suggestion's ✓ and ✕, then check again.
- **The Hive:** open http://127.0.0.1:4178/hive.html. Add `?rule=ap.times` to practice one rule. In the preview, progress is saved in your browser's localStorage.

---

## 🛠️ For developers

### Commands

```sh
npm test            # rule, planning and Hive tests (Vitest)
npm run typecheck
npm run build       # dist-extension/, dist/ (Apps Script) and preview/
npm run package     # store-ready zip in release/ (no "key" in the manifest)
npm run push        # build, then push dist/ to Apps Script with clasp
```

### Project layout

| Path | What it is |
| --- | --- |
| `src/engine/` | The rule engine. Pure TypeScript, no Google calls. `rules/ap.ts` and `rules/house.ts` are the two rule packs. |
| `src/extension/` | The Chrome extension: background worker (Google sign-in, Docs API), the floating bee and the panel bridge. |
| `src/server/` | Apps Script code. `flatten.ts` and `plan.ts` are pure (tested) and shared with the extension. `main.ts` talks to Google Docs. |
| `src/sidebar/` | The panel UI and Buzz the bee (`mascot.ts`). |
| `src/hive/` | The Hive: question bank, rounds, grading, sounds and the honeycomb board. |
| `preview/` | The local preview: a fake doc and the Hive. |
| `docs/` | The spec, AP rule notes, *The B*'s style guide and the rule map. |

### Adding or changing a rule

1. Start with `safe: false` (an alert). Only make it a suggestion after adding realistic correct sentences to `src/engine/fixtures/correct.ts`.
1. Add the rule to `src/engine/rules/ap.ts` or `src/engine/rules/house.ts`, and to that file's rule list at the bottom.
2. Set `safe: true` only if the fix is always right. Otherwise set `safe: false`, and the rule shows as a card in the panel.
3. Set `inQuotes`: `apply` for formatting (dates, numbers), `skip` for word choice, `only` for quote-only rules.
4. Write the `reason` and `why` in our own words. Never copy the AP Stylebook.
5. Add should-fix and should-not-flag cases to `src/engine/rules.test.ts`. Use made-up names in examples.
6. Add Hive questions for the rule in `src/hive/questions/`. The bank test fails until every rule has at least 5 questions. It also checks each question against the real engine, so the game can never teach something Buzzword would flag.
7. Run `npm test`.

### Running as an Apps Script add-on

1. Make sure the Apps Script API is on at https://script.google.com/home/usersettings, and that you've run `clasp login`.
2. Make a test Google Doc from the Article Draft template and paste in a story. Copy the doc's ID from its URL (`docs.google.com/document/d/<ID>/edit`).
3. Create an Apps Script project attached to that doc:
   ```sh
   clasp create --parentId <DOC_ID> --title "Buzzword" --rootDir dist
   ```
4. Run `npm run push`.
5. Reload the doc and open **Extensions → Buzzword → Open Buzzword**. The first time, Google asks you to approve permissions.

### Docs

- [Spec](docs/spec.md)
- [AP rule notes](docs/ap-rule-notes.md), checked against the 58th edition
- [*The B* style guide](docs/the-b-style-guide.md) and [how it maps to rules](docs/house-rule-map.md)
- [Hive design](docs/superpowers/specs/2026-11-28-hive-design.md) and [follow-ups](docs/hive-followups.md)
- [Privacy policy](PRIVACY.md)

---

<p align="center">
  <img src="docs/images/banner.png" width="440" alt="Buzzword banner: Buzz the bee on a honeycomb, AP and house style checks for Google Docs drafts"><br>
  <sub>Made with 🍯 for the newsroom of <i>The Burlingame B</i>.</sub>
</p>
