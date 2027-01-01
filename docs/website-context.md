# Buzzword website: context

Context for building the public website for **Buzzword**, a Chrome extension made by a student on The Burlingame B (Burlingame High School's student newspaper). The site is mainly here so the Chrome Web Store listing and Google's OAuth consent screen have a public **homepage** and **privacy policy** URL.

## What Buzzword is
- A Chrome extension that checks Google Docs story drafts against **AP style** and **The Burlingame B's house style**.
- The reporter opens a draft and clicks the bee button. Fixes that are always safe (dates, times, numbers, states) are added as normal Google Docs suggestions to accept or reject. Anything that needs a person's judgment shows up as a card in the panel with a short "Why?" explanation.
- It can check the whole story or only the selected text. Uses rules only, **no AI**.
- It only checks the story body of The B's "Article Draft" template, between the "Article Draft" heading and the "Otter link + Notes" section. It never reads or changes the header table or source notes.
- Suggestions someone rejects aren't suggested again.
- Audience: staff of The Burlingame B. Listed on the Chrome Web Store as **Unlisted** (only people with the link can find it).
- Source code: https://github.com/jasqnlu/Buzzword
- Chrome Web Store item ID: `djdagkcdbdfonpfhhabflpdedgemkdnp`
  (store link: `https://chromewebstore.google.com/detail/djdagkcdbdfonpfhhabflpdedgemkdnp`, which works after the item is published)

## Pages the site needs
1. **Home** (`/`): what Buzzword does, a screenshot, an "Add to Chrome" button linking to the store, and a link to the privacy policy.
2. **Privacy policy** (`/privacy`): the text at the bottom of this file. It must stay at a **stable public URL**, because the Web Store listing and the OAuth consent screen link to it. Don't move or rename it later.
3. **Support**: a short section or page pointing to https://github.com/jasqnlu/Buzzword/issues. Do **not** publish a personal email.

Optional: a "How to use" section (open a draft, click the bee, check whole story or selection, accept or reject suggestions, then check again).

## Facts the site must get right
The Web Store reviewers compare the site, the store's Privacy tab and the code, so these must match exactly:
- Text is checked **in the browser**. It's sent **only to Google's Docs API**. There is **no Buzzword server**, no analytics and no selling or sharing of data.
- Google sign-in uses Google's own sign-in page. The access token (about 1 hour) is kept only in Chrome's session storage, which is cleared when Chrome closes.
- Saved in browser storage: settings, the document ID, suggestion IDs, **hashes** of rejected or ignored flags, and accept/reject counts per rule. **Never document text.**
- Permissions: `identity` (Google sign-in), `storage`, `clipboardRead` (Check selection fallback, only on click), `clipboardWrite` ("Show in doc" copies the phrase), host `docs.googleapis.com`, content script on `docs.google.com/document/*`.
- Google scope: `https://www.googleapis.com/auth/documents`.
- If the site itself adds analytics or tracking, the privacy policy must say so. The easiest choice is **no analytics**.

## Brand
- Colors: B red `#e0262d`, honey `#f5b301`, black `#111`, white.
- Fonts (Google Fonts): **Libre Franklin** (UI, headings, weights 600/800/900) and **Source Serif 4** (body and story text).
- Mascot: **Buzz the bee**, holding a fountain pen with a red "B" badge. Friendly, newsroom-y, a little playful: honeycomb, dotted flight paths.
- Assets to copy from the Buzzword repo:
  - `assets/buzz-icon.svg`, `assets/buzz-icon-512.png`: the icon (Buzz on a red circle)
  - `src/sidebar/mascot.ts` (`MASCOT_SVG`) and `src/sidebar/bee.css`: the full mascot SVG and its colors
  - `assets/burlingame-b-logo.jpg`: The B's logo
  - Store art (generated, not in git, so regenerate with `npm run build && node scripts/store-assets.mjs`, or ask for copies):
    `release/store-assets/screenshot-1280x800.png`, `promo-honey-440x280.png`
- The tone is plain and friendly. Write like a student newsroom tool, not a startup.

## Rules
- **No real names** of students or staff in examples or screenshots. Use made-up names (for example, "junior Sam Ortega" or "Director of Music Dana Whitfield").
- **Don't quote or copy the AP Stylebook.** Describe rules in your own words and don't link to AP pages, because the subscription is temporary.
- Don't call Buzzword official AP software or suggest AP endorses it.

## Hosting
- **GitHub Pages** is free and simple: a public repo, with Settings → Pages → deploy from `main`. The URL will look like `https://jasqnlu.github.io/<repo>/` (or `https://jasqnlu.github.io/` if the repo is named `jasqnlu.github.io`).
- A plain static site (HTML and CSS, or a small static generator) is enough. No backend.
- Later, if the OAuth app is published (not Testing), Google asks for the homepage and privacy URLs and may need you to **verify ownership of the site's domain** in Google Search Console. A `jasqnlu.github.io` user site can be verified with an HTML file. A custom domain also works.
- After the site is live, update in the Buzzword project: the Web Store listing (Homepage URL, Privacy policy URL), the OAuth Branding page (homepage, privacy policy) and `PRIVACY.md`'s link.

---

## Privacy policy text (use on /privacy)

### Buzzword privacy policy

*Effective Dec. 29, 2026*

Buzzword is a Chrome extension that checks Google Docs drafts against AP style and The Burlingame B's house style. It was made for the staff of The Burlingame B.

#### What Buzzword reads

When you click **Check whole story** or **Check selection**, Buzzword reads the text of the Google Doc you have open through the Google Docs API. If Google Docs doesn't show Buzzword your selection, **Check selection** reads the text you just copied, and only when you click the button.

#### Where your text goes

- Buzzword checks the text **inside your browser**, using rules only (no AI).
- The text is sent to **only one place: Google's Docs API**, to add suggestions to the same document.
- Buzzword has **no server of its own**. It never sends your text, your name or your email anywhere else, and it does not sell or share any data.
- The panel and the Hive page load their fonts from Google Fonts. That request does not include any document text.

#### What Buzzword saves

Buzzword saves these in your browser's extension storage:

- Your Buzzword settings (percent and filler style). If Chrome sync is on, Chrome copies them to your own Google account.
- For each document you check: the document's ID, the IDs of suggestions Buzzword made, and short **hashes** of the flags you rejected or ignored, so they aren't suggested again. A hash isn't your text, but someone with access to this computer's saved data could test a guess against a short one.
- Counts of how many suggestions were accepted or rejected for each rule.
- Your **Hive** progress: how full each rule's cell is, your streak, your honey score, your best Deadline score, how you set up your last game, whether sound is on, and which rules came up in your checks (rule names and counts only, never your text). It's kept in Chrome's extension storage. If Chrome sync is on, Chrome copies it to your own Google account so it follows you to your other computers. No one else can see it: there are no leaderboards and nothing is sent to a server.

Buzzword never saves the text of your documents. To delete everything Buzzword has saved, remove the extension from Chrome.

#### How Buzzword protects your data

These protections apply to all the Google user data Buzzword handles, including your document text and your Google access token:

- **Encryption in transit:** Buzzword connects to Google sign-in and the Google Docs API only over HTTPS, which encrypts your document text and access token while they travel.
- **No copies of your documents:** your text is checked in your browser's memory. Buzzword never saves it or sends it to the developer, so the developer has no copy to read, lose or leak.
- **Access token kept in memory:** the token is held in Chrome's session storage, which stays in memory and isn't written to disk by Buzzword. The web pages you visit can't read it.
- **Limited access:** Buzzword asks for one Google permission, the `documents` scope. It reads a document only when you click a Buzzword button to check it or suggest a fix.
- **Little saved data:** the items listed under "What Buzzword saves" stay in Chrome's extension storage, which websites and other extensions can't read. If Chrome sync is on, Chrome also copies your settings and Hive progress to your own Google account. Buzzword doesn't add its own encryption to them, so anyone who can use your computer account may be able to see them. They never include document text or your access token.

#### How long data is kept, and how to delete it

- **Document text** is never saved. The panel holds the phrases it flagged in memory while it's open, so it can show them to you.
- **The access token** expires after about an hour and is cleared when Chrome closes.
- **Saved settings, IDs, hashes, counts and Hive progress** stay until you remove the extension from Chrome.
- You can take away Buzzword's access to your Google Docs at any time at https://myaccount.google.com/connections.

#### AI and machine learning

Buzzword does not use AI or machine learning models, and it does not connect to any AI service. Google user data, including data from Google Workspace APIs, is never used to create, develop, improve or train AI or machine learning models, and is never transferred or sold to anyone for that purpose. This covers raw, aggregated, anonymized and derived data.

#### Google sign-in

Buzzword opens Google's own sign-in page to get permission to read and suggest edits to your Google Docs (the `documents` scope). Buzzword never sees your password. Google gives Buzzword an access token that lasts about an hour. Buzzword keeps it only in Chrome's temporary session storage, which is cleared when Chrome closes, and only uses it to call the Google Docs API.

Buzzword's use and transfer of information received from Google APIs, including Google Workspace scopes, adheres to the [Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy), including the Limited Use requirements.

#### Clipboard

**Show in doc** copies the flagged phrase so you can find it with Find (Cmd+F or Ctrl+F). **Check selection** may read the text you copied, as described above. Buzzword uses the clipboard only when you click one of these buttons.

#### Changes and contact

If this policy changes, the new version will be posted here with a new date. For questions, open an issue at https://github.com/jasqnlu/Buzzword/issues.
