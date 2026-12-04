# Buzzword privacy policy

*Effective Dec. 3, 2026*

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

## Google sign-in

Buzzword opens Google's own sign-in page to get permission to read and suggest edits to your Google Docs (the `documents` scope). Buzzword never sees your password. Google gives Buzzword an access token that lasts about an hour. Buzzword keeps it only in Chrome's temporary session storage, which is cleared when Chrome closes, and only uses it to call the Google Docs API.

Buzzword's use of information received from Google APIs follows the [Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy), including the Limited Use requirements.

## Clipboard

**Show in doc** copies the flagged phrase so you can find it with Find (Cmd+F or Ctrl+F). **Check selection** may read the text you copied, as described above. Buzzword uses the clipboard only when you click one of these buttons.

## Changes and contact

If this policy changes, the new version will be posted here with a new date. For questions, open an issue at https://github.com/jasqnlu/Buzzword/issues.
