# Buzzword privacy policy

*Effective Dec. 29, 2026*

Buzzword is a Chrome extension that checks Google Docs drafts against AP style and The Burlingame B's house style. It was made for the staff of The Burlingame B.

## What Buzzword reads

When you click **Check whole story** or **Check selection**, Buzzword reads the text of the Google Doc you have open through the Google Docs API. If Google Docs doesn't show Buzzword your selection, **Check selection** reads the text you just copied, and only when you click the button.

## Where your text goes

- Buzzword checks the text **inside your browser**, using rules only (no AI).
- The text is sent to **only one place: Google's Docs API**, to add suggestions to the same document.
- Buzzword has **no server of its own**. It never sends your text, your name or your email anywhere else, and it does not sell or share any data.
- The panel and the Hive page load their fonts from Google Fonts. That request does not include any document text.

## What Buzzword saves

Buzzword saves these in your browser's extension storage:

- Your Buzzword settings (percent and filler style). If Chrome sync is on, Chrome copies them to your own Google account.
- For each document you check: the document's ID, the IDs of suggestions Buzzword made, and short **hashes** of the flags you rejected or ignored, so they aren't suggested again. A hash isn't your text, but someone with access to this computer's saved data could test a guess against a short one.
- Counts of how many suggestions were accepted or rejected for each rule.
- Your **Hive** progress: how full each rule's cell is, your streak, your honey score, your best Deadline score, how you set up your last game, whether sound is on, and which rules came up in your checks (rule names and counts only, never your text). It's kept in Chrome's extension storage. If Chrome sync is on, Chrome copies it to your own Google account so it follows you to your other computers. No one else can see it: there are no leaderboards and nothing is sent to a server.

Buzzword never saves the text of your documents. To delete everything Buzzword has saved, remove the extension from Chrome.

## How Buzzword protects your data

These protections apply to all the Google user data Buzzword handles, including your document text and your Google access token:

- **Encryption in transit:** Buzzword connects to Google sign-in and the Google Docs API only over HTTPS, which encrypts your document text and access token while they travel.
- **No copies of your documents:** your text is checked in your browser's memory. Buzzword never saves it or sends it to the developer, so the developer has no copy to read, lose or leak.
- **Access token kept in memory:** the token is held in Chrome's session storage, which stays in memory and isn't written to disk by Buzzword. The web pages you visit can't read it.
- **Limited access:** Buzzword asks for one Google permission, the `documents` scope. It reads a document only when you click a Buzzword button to check it or suggest a fix.
- **Little saved data:** the items listed under "What Buzzword saves" stay in Chrome's extension storage, which websites and other extensions can't read. If Chrome sync is on, Chrome also copies your settings and Hive progress to your own Google account. Buzzword doesn't add its own encryption to them, so anyone who can use your computer account may be able to see them. They never include document text or your access token.

## How long data is kept, and how to delete it

- **Document text** is never saved. The panel holds the phrases it flagged in memory while it's open, so it can show them to you.
- **The access token** expires after about an hour and is cleared when Chrome closes.
- **Saved settings, IDs, hashes, counts and Hive progress** stay until you remove the extension from Chrome.
- You can take away Buzzword's access to your Google Docs at any time at https://myaccount.google.com/connections.

## AI and machine learning

Buzzword does not use AI or machine learning models, and it does not connect to any AI service. Google user data, including data from Google Workspace APIs, is never used to create, develop, improve or train AI or machine learning models, and is never transferred or sold to anyone for that purpose. This covers raw, aggregated, anonymized and derived data.

## Google sign-in

Buzzword opens Google's own sign-in page to get permission to read and suggest edits to your Google Docs (the `documents` scope). Buzzword never sees your password. Google gives Buzzword an access token that lasts about an hour. Buzzword keeps it only in Chrome's temporary session storage, which is cleared when Chrome closes, and only uses it to call the Google Docs API.

Buzzword's use and transfer of information received from Google APIs, including Google Workspace scopes, adheres to the [Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy), including the Limited Use requirements.

## Clipboard

**Show in doc** copies the flagged phrase so you can find it with Find (Cmd+F or Ctrl+F). **Check selection** may read the text you copied, as described above. Buzzword uses the clipboard only when you click one of these buttons.

## Changes and contact

If this policy changes, the new version will be posted here with a new date. For questions, open an issue at https://github.com/jasqnlu/Buzzword/issues.
