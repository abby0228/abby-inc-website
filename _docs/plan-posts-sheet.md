# Plan: news and blog posts from the Google Sheet

16 Dec 2026. Steps 1–4 done: code pushed (e944f37), tab 記事 published as CSV, secret POSTS_SHEET, first run OK, how-to in updating.md. Nothing goes live without the owner's yes.

**Goal:** staff write a post in a new tab, 記事, of the same Google Sheet they use for news. After the next run (or after pressing Run workflow) the post is on /news/ and /en/news/ with its photos and videos. No file editing.

## What exists now

- **Posts live in `_partials/posts.json`.** `scripts/posts.mjs` turns them into `/news/` and one page per post, in Japanese and English. It is called by `scripts/build.mjs`.
- **The short news already comes from the sheet.** `scripts/news-sync.mjs` reads the お知らせ tab and copies the pictures to `assets/news/`. Visitors never contact Google, and no sheet or Drive address is written anywhere public.
- **The company details also come from the sheet** (tab 会社情報, `scripts/company-sync.mjs`). Bad rows are kept out, and the page files are rebuilt in the same run.
- **The GitHub job runs about twice a day by itself.** Run workflow publishes within 1–2 minutes.
- **Photo checks can't be automatic.** Nothing can tell whether a photo shows a price tag, an item number or a person. That stays the job of whoever sets 表示 to はい.

## The new tab: 記事

One row per post. Same spreadsheet; published to the web as CSV like the others; its link goes in a new GitHub secret, POSTS_SHEET.

| Column | What staff type | Needed |
| --- | --- | --- |
| 表示 | はい to publish. Anything else keeps it as a draft. | yes |
| 日付 | 2026/12/16 | yes |
| 種類 | Pick from a list: お知らせ, メディア掲載, イベント, オークション, ブログ | yes |
| タイトル | The title | yes |
| 一覧の説明 | One line for the list (optional; otherwise the first paragraph) | no |
| 本文 | The text. Each line break starts a new paragraph. | yes |
| 写真・動画 | Google Drive links, one per line, up to 8. Videos up to 25 MB. | no |
| 写真の説明 | What each photo shows, one line per photo, in the same order (used for people who can't see the pictures) | with photos |
| リンク / リンクの文字 | An outside page, and the words for the link | no |
| 英語タイトル, 英語の説明, 英語本文, 英語の写真の説明 | English versions. Without 英語タイトル and 英語本文 the post is on the Japanese site only. | no |
| ページ名 | Filled in by the sheet itself (a formula), never typed: the post's address, for example 2026-12-16-1. It must not change once the post is live. | auto |
| 確認 | Formula: OK, or what is wrong (no date, no photo description…) | auto |

- **The tab has a short 使い方 note at the top, as the other tabs do.** It covers what to crop out of photos (price tags, item numbers, serial numbers, people) and which kinds of text need the owner's OK (figures, other companies' news).
- **ページ名:** a formula from the date and the row's order on that date. A post whose date is changed later gets a new address. The old address then shows "not found", which is acceptable for a small site. The note says so.

## How a run works

1. **`scripts/posts-sync.mjs`** (new) reads the 記事 tab:
   - Rows with 表示 = はい and 確認 = OK only.
   - Photos and videos are fetched from Drive the same way the news pictures are (reusing the code in `news-sync.mjs`). Photos are stored at 1600 px wide, with a 400 px copy for the list. Files are named by their content, so a re-run doesn't duplicate them.
   - It writes `assets/posts/posts.json` and the files next to it. Drive links are never copied into the website.
2. **`scripts/posts.mjs`** builds the pages from both lists:
   - `_partials/posts.json`: the five posts made so far, unchanged.
   - `assets/posts/posts.json`: posts from the sheet.
   - If both have the same page name, the build stops with a clear message.
3. **The workflow** runs the posts step after the company step and before the news step. It uses the same safety as the company step: if anything fails, the run puts every file back, and the run is marked failed so it shows in red on GitHub.
4. **Mistakes in one row don't block the others.** A row with a missing title, a photo that isn't shared, or a photo without a description is left out, and the 確認 column says why.

## Safety

- **Drafts never reach the site:** only 表示 = はい.
- **No sheet or Drive address is written in any file, log or page.** The secret POSTS_SHEET is only read inside the job.
- **Text is shown as plain text.** Nothing typed in the sheet can add code or links other than the one in the リンク column.
- **Big or odd files are refused:** pictures over 8 MB, videos over 25 MB, and anything that isn't a picture or an mp4.
- **A post taken down from the sheet (表示 changed, or the row deleted) disappears at the next run,** along with its photos.
- **Characters:** the post pages already load the extra font files that cover everyday kanji. Rare kanji (such as 邁) show in the visitor's own font.

## Order of work

1. **Build and test locally:** `posts-sync.mjs`, the merge in `posts.mjs`, and the workflow step. Tested with sample CSV files: a good post, a draft, a broken row, an unshared photo, a video, and a post with no English. Screenshots for the owner. **Needs:** the owner's yes to start.
2. **Make the 記事 tab** with the columns, the drop-down for 種類, the 確認 and ページ名 formulas, and the 使い方 note. Add one example row set to いいえ. Publish the tab as CSV and add the secret POSTS_SHEET. Done in the owner's Chrome, as for 会社情報. **Needs:** the owner's yes; it changes the shared sheet and the GitHub settings.
3. **Push and run once by hand,** then check the live site. **Needs:** the owner's yes to publish.
4. **Update `_docs/updating.md`** with how to write a post.

## Not included

- **Editing photos in the sheet** (cropping, brightening): staff crop before uploading to Drive. I can keep editing photos on request.
- **Trimming or shrinking videos:** this needs ffmpeg (a program download, only with the owner's OK).
- **Moving the five existing posts into the sheet:** they stay in the file; they can be moved later if wanted.
- **Showing blog posts in the homepage news box:** the homepage keeps the short news. Its link leads to the full list.
