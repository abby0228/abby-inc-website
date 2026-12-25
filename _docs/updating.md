# Keeping the site up to date

Kept in `_docs/` so GitHub Pages does not publish it.

## News (top page)

**Normal way: the Google Sheet.** Staff fill in one row per notice and set 表示 to はい. About every 15 minutes GitHub runs
`scripts/news-sync.mjs` (`.github/workflows/news.yml`), which copies the rows and pictures to `assets/news/`. Visitors only ever
load those copies: no page, script or log shows the sheet's or Drive's address. Keep it that way. The sheet's last column says if a row has a mistake.

- The sheet's address is the GitHub secret `NEWS_SHEET` (repository Settings → Secrets and variables → Actions): File → Share → Publish to web → tab お知らせ → CSV. Never write it in a file: this repository is public.
- Past notices: when a notice's end date is over, or its row is deleted or overwritten after it started, the next update copies it into `assets/news/past.json`. /news/ shows them under 過去のお知らせ (text only, no pictures). To take one out, delete it from that file. A row deleted before its start date is not kept.
- To update at once: GitHub → Actions → "News from the sheet" → Run workflow. GitHub pauses the timer after 60 days without any change; the same page has the button to turn it on again.
- 画像・動画 takes links: a Google Drive file (picture, PDF poster, or MP4 video up to 25 MB, shared with "Anyone with the link"), a YouTube video, or a picture's address. Up to 3. A file that cannot be opened is left out. Clicking a picture enlarges it on the page.
- Only rows set to はい are copied, so drafts stay private. Do not rename the headings in row 1. No prices, costs or customer details.
- Before publishing other work, run `git pull` first: GitHub saves news updates to `main`.
- If the list cannot be read, visitors see the list below instead.
- Letters the site did not use before come from `assets/fonts/news/` (made by `scripts/news-fonts.mjs`).

**Built-in list (spare).**

The お知らせ section is built from one list, `_partials/news.json`. To add, change or remove a notice:

1. Open `_partials/news.json`. Copy a block, change the words and dates, or delete a block.
2. Run `node scripts/build.mjs`. Both languages are updated. A wrong date stops the build and says which notice.
3. If it prints a `FONTS:` line, follow "Fonts" below. Look at the top page, then publish.

Events are marked 開催予定 or 開催中 by themselves and disappear after the end date (Japan time), even if nobody
publishes. With no notices, the section hides. Use only dates that have been announced; the auction is run by
株式会社Abby auction, so do not write that abby Inc. holds it.

Next auction: the dates are on https://abby-auction.com/auction and @abby_auction (viewing 13–15, auction on the 16th each month; check before adding).

## News articles (/news/, お知らせ・ニュース)

Each article gets its own page under /news/ (and /en/news/ when the English columns are filled in). /news/ lists them all, newest first, with category buttons, a year menu and a search box; 12 at a time, then もっと見る. The homepage お知らせ shows the upcoming dates from the お知らせ tab as short lines, then the 3 latest articles and すべてのお知らせを見る. The header has お知らせ / News.

**Normal way: the sheet tab 記事** (same spreadsheet). One row per article.

1. Fill in 日付, 種類 and タイトル and 本文. 種類 is one of 会社情報, 事業活動, オークション, メディア掲載, イベント, 業界情報 (a category with no articles has no button on /news/). Each line break in 本文 starts a new paragraph; a line starting with ■ becomes a small heading. 一覧の説明 is the short line in lists and under the title; left empty, the first paragraph is used.
2. 写真・動画: Google Drive links, one per line, up to 10, each shared with "Anyone with the link". A picture already on the site can be named instead of linked, for example `auction1-case.jpg` (the files in `assets/img/posts/`; photos there have price tags and faces taken out). 写真の説明: one line per photo or video, in the same order (it is read aloud to blind visitors and shown to Google). The first photo is the article's large picture. To put another photo inside the text, type a line with only `【写真2】` in 本文 where it should go (2 = the second photo; the English page follows). 一覧の写真: the number of the photo to show in lists (empty = the first).
3. リンク / リンクの文字: one or more https links, one per line, and the words on their buttons in the same order.
4. English columns are optional. Without 英語タイトル and 英語本文 the article is Japanese only; its English switch then goes to the English news list.
5. SEOタイトル / SEO説明 (and the English ones) are optional words for Google and link previews. Empty = the title and 一覧の説明.
6. Check that 確認 says OK, then set 表示 to はい. At the next run (about twice a day, or at once with Run workflow) the article is on the site.

- **Scheduled:** a row set to はい with a later 日付 shows 確認 "OK（予約）" and waits in the sheet; it is copied at the first run on or after that day (Japan time). The time of day cannot be chosen. Until then nothing of it is in the public code.
- **Drafts:** 表示 いいえ. There is no private preview: this site and its code are public, so a preview page could be found before approval.
- ページ名 is made by the sheet (date-number). Changing the date of a published article changes its address, so old links stop working. A word in ページ名（指定） (column W) is used instead and never changes: rows 4–8 (the first five articles, moved in from the code on 16 Dec 2026) use it to keep their addresses, so leave those words as they are.
- Photos: no price tags, item numbers, serial numbers or people's faces. Figures, results and news about other companies need the CEO's check first. No prices, costs or customer details.
- A row with a problem is left out and the run log says which row and why; the other articles still publish. If the tab cannot be read at all, the articles stay as they were and the run is marked failed.
- Setting 表示 back to いいえ, or deleting the row, removes the article and its pictures at the next run.
- The tab's address is the GitHub secret `POSTS_SHEET` (Publish to web → 記事 → CSV). Never write it in a file.

Each article page has: breadcrumb, category (links to the filtered list), date, main picture, text, link buttons, videos and more photos, 前の記事 / 次の記事, and up to 3 related articles (same category first). For Google: canonical address, NewsArticle data (Article for events), breadcrumb data, Open Graph and Twitter cards, and the sitemap.

**Articles typed in the code:** `_partials/posts.json` can still hold articles (pictures in `assets/img/posts/`; the notes at its top list every field); edit there and run `node scripts/build.mjs`. A sheet row with the same page name replaces such an article. The first five articles were moved from there into the sheet on 16 Dec 2026.

Article pages and the homepage cards load `assets/css/news-fonts.css`, which covers common kanji, so new articles need no font step. A rare kanji shows in the phone's own font.

## Company details (phone, address, hours, licence)

**Normal way: the sheet tab 会社情報** (same spreadsheet as the news). Change a cell in the 値 Value column. At the next run every page shows the new value. GitHub runs the job far less often than
its 15-minute timer asks (on this repository about twice a day), so after a change press Run workflow (below) to publish within a minute or two. Covered: header, footer, company page, contact, privacy, tokusho, the structured data
for Google, `llms.txt` and `README.md`, in Japanese and English, in every format (03-…, +81 3-…, tel: links, map links).

- Do not change the 項目 Key column or the header row. The 確認 Check column must say OK; a row that does not is skipped
  and the site keeps its current value. If more than half the rows are wrong, or the tab cannot be read, nothing changes.
- The tab's address is the GitHub secret `COMPANY_SHEET` (Publish to web → 会社情報 → CSV). Never write it in a file.
- To update at once: GitHub → Actions → "News from the sheet" → Run workflow. A problem with the tab marks the run failed and says why.
- The sheet wins: a phone number or address typed by hand on GitHub is replaced by the sheet's value at the next change.
- Not in the sheet on purpose: company name, representative, founding date, capital, and the wording 東京都渋谷区 / 代官山
  in sentences and page titles. A move to another ward needs those edited by hand.
- A new address may use kanji the web fonts do not have yet. They show in a fallback font until someone runs
  `node scripts/fonts.mjs` (it downloads from Google Fonts) and publishes.

**By hand (spare):** edit `_partials/company.json`, put the value it replaces in `_old`
(for example `"_old": { "phone": ["03-6416-4057"] }`), then run `node scripts/build.mjs`. A wrong value stops the build and says why.

## Figures (items handled, brands, jewellery share)

These come from the sales ledger CSV. Export a new one, then run from this folder:

```
node scripts/update-figures.mjs "C:/Users/robin/Downloads/会社管理 売上YYYYMMDD.csv"
node scripts/build.mjs
```

- Only three columns are read: 管理番号 (to count items), 商品分類 (jewellery share) and ﾌﾞﾗﾝﾄﾞ (brands).
  Prices, costs, suppliers, buyers and dates are never read and never reach the site.
- Every number marked `data-figure="…"` is updated on the Japanese and English pages, and in the
  English translation files, so a later translate run keeps the new numbers.
- Brands: names starting with a Latin letter or digit count, plus the Japanese brands and designers listed
  in `JP_BRANDS` in the script. Gemstones, その他, blanks and unbranded gold are not brands. If a new
  Japanese brand appears in the ledger, add it to `JP_BRANDS`.
- The page text never names a date ("as of …"), so nothing else needs changing.

## Showcase pieces (live from the Shopify store)

`assets/js/showcase.js` reads the store when a visitor opens the top page or the 販売 page.

- **Showcase tiles** (top page "在庫より"): products tagged
  `website-showcase` that are still for sale, most valuable first. If fewer than 12 are tagged, the most
  valuable jewellery for sale fills the rest. Sold pieces drop out by themselves. Prices are never shown.
  To feature a piece, add the tag `website-showcase` to it in Shopify admin; remove the tag to take it off.
- The site deliberately shows no stock quantities, only the pieces themselves.
- Results are kept for 30 minutes per visitor, so the store is not asked on every page view.
- **It needs a Storefront API token.** In Shopify admin: Settings → Apps and sales channels → Develop apps
  (or the Headless channel) → create a Storefront access token with *read products* only. Put it in
  `TOKEN` near the top of `assets/js/showcase.js`. This token is public by design and can only read
  what the shop already shows. The products must also be available to that app/channel.
- The token is in place (app "abby-inc.com website", scopes unauthenticated_read_product_listings and
  unauthenticated_read_product_tags). Only products included in that app's sales channel are seen: when
  adding stock, include it in that channel too. With fewer than 11 visible pieces the fixed tiles stay.
- With no token, or if the store cannot be reached, the pages show the tiles written in
  the HTML. To refresh the fixed tiles by hand, see the steps below.

### Changing the fixed tiles (fallback)

1. Pick pieces from the Shopify store that have a white studio photo (not the Drive intake photos, which show stock tags).
2. Save each photo as an 800×800 WebP in `assets/img/products/`, named `brand-model-type.webp`
   (for example `cartier-love-bracelet-diamond-clean.webp`): the name helps image search.
3. Edit the `<figure class="tile">` entries in `index.html` and `wholesale/index.html`: brand, name, spec line
   and an `alt` that says brand + model + type in Japanese.
4. Add the English name, spec and alt to `tool/en/common.mjs`, then run `node tool/translate.mjs home`
   and `node tool/translate.mjs wholesale` from the parent folder.
5. Run `node scripts/build.mjs`. It also refreshes the image list in `sitemap.xml`.
6. Record the photos in `_docs/image-sources.md`.

Remove a piece once it has sold, or keep it and change the section note to say these are past examples.

## Jewellery catalogue (unlisted)

Visitors arrive from the QR code in the printed catalogue. The address is hard to guess on purpose: the folder name is in `_partials/catalogue.json`. Do not rename it once the catalogue is printed, and never put it in the menu, footer, sitemap, `robots.txt` or `llms.txt`.

- **The stock comes from the website's usual Google Sheet**, tab カタログ, one row per piece. Shown: 表示 is はい, with a number, brand, name and photo. The last column, 確認, says what is missing.
- **Sold:** change はい to いいえ. **New:** fill in the next free row with the next number. Never use an old number for another piece; 1-40 are the printed First Edition.
- **Photos:** links to Google Drive files ("Anyone with the link") or Shopify photos. Look first that no serial number, certificate or stock tag can be read: many Cartier rings show the serial inside the band. To change a photo, paste a new link (a new version under the same link is not noticed). With no link, a piece keeps the photos already on the site.
- **When:** GitHub updates every 3 to 9 hours in practice, or at once: GitHub → Actions → "Catalogue: update, close or open" → Run workflow → update. Up to 60 new pieces per run.
- **Close or open the page:** the same button, with close or open. While closed, or with no pieces, the page says 現在、公開中の商品はございません.
- No prices: a row with a price is left out. 管理番号 (the store code) is only for staff and is never copied.
- The tab カタログ is in the same sheet as お知らせ, 記事 and 会社情報. It needs no secret of its own: the script finds it from `NEWS_SHEET`, once the tab is published (File → Share → Publish to web → カタログ → CSV). If it cannot be found, the page stays as it is.
- It looks like a separate site on purpose, with one link to the home page. `node scripts/build.mjs` fills in only the shared head. After changing `catalogue.css` or `catalogue.js`, raise the `?v=` number in its `index.html`. It loads `news-fonts.css`, so a `FONTS:` line about it can be ignored.

## Instagram posts (top page)

The top page shows the latest 6 posts from two accounts, each through a Behold feed (behold.so):

| Account | Feed URL |
|---|---|
| @_abby0228_ | https://feeds.behold.so/v96Yg5Hn5Mdod9QlzXiX |
| @abby_auction | https://feeds.behold.so/TOfC3VDT3docLmU1M5yi |

New posts appear by themselves, within about a day. The pages do not ask Behold directly: once a day
the news job runs `scripts/instagram-sync.mjs`, which saves a copy of each feed in `assets/instagram/`.
Behold's free plan allows 1,200 views a month and counts every request for a feed, so only the job
should ask it. To add or swap an account, change the feed URL in that script, and the `data-instagram`
attribute in `index.html`, `wholesale/index.html`, `en/index.html` and `en/wholesale/index.html`. If a feed fails, the last copy
stays; with no copy, that grid is hidden and the account name and follow link still show.

## Search engines

- `sitemap.xml` lists every page with its other-language version and the photos on it.
- Old URLs from the previous site (`/reuse/inquiry.html` and so on) are small pages that send visitors
  to the new page and tell search engines not to index them. `404.html` handles everything else.

## Visitor statistics

- Cloudflare Web Analytics runs by itself (Cloudflare dashboard → Web Analytics).
- Google Analytics 4 (property G-SH6KJQ8CGD) runs through Google Tag Manager container GTM-T5HSK5QN, set as `ID` at the top of `assets/js/analytics.js`. Empty = off. Reports: analytics.google.com. Settings and extra tags: tagmanager.google.com (publish there; no website change needed). It measures only abby-inc.com, with advertising features off.
  Events: `generate_lead` (form sent), `click_phone`, `click_line`, `click_email`, `ask_about_item`, `show_more_stock`.
- The privacy page (第9条, both languages) must name every service that is switched on.

## Fonts

The fonts are saved in `assets/fonts/` and hold only the characters the site uses, which keeps pages fast.
When new text uses a character they do not have, `node scripts/build.mjs` prints a `FONTS:` line. Then run
`node scripts/fonts.mjs` (needs internet), raise the `?v=` number on `site.css`, and build again.
Until then that one character shows in the phone's or computer's own font.

## Design (catalogue look, from 2026-12-11)

- The 販売 page (`/wholesale/#stock`) shows the newest eight pieces; もっと見る or a filter opens the whole list in place: every piece for sale in the store that has a photo, newest first, with type and brand filters (only types and brands in stock can be chosen). Stones, metal, ring size and weight are read from the product title and shown on the small line. If the store cannot be reached, the eight pieces written in the page stay. The type
  comes from the product title (リング, ネックレス, ブレスレット, ピアス/イヤリング, ブローチ). The old address `/stock/` forwards there.
- The second store photo of a piece appears when a mouse pointer is over it, so keep the first two photos clean
  (no tags, certificates or serial numbers). A photo is shown only if it is on the checked list
  (`CHECKED` in `assets/js/showcase.js`) or the product has the store tag `website-ok`. Add that tag only after looking at
  its first two photos: no serial number, certificate or stock tag. New pieces stay off the site until then.
- The large piece on the top page (Cartier elephant) is fixed. Its enquiry link hides once the piece is sold; replace
  the photo and text in `index.html` and `tool/en/home.mjs` when that happens.
- Fonts: Zen Old Mincho (headings), Zen Kaku Gothic New (text), Young Serif (logo). Colours are at the top of `assets/css/site.css`.
- Instagram posts are on the 販売 page, above the contact section.

## Beige version (published 2026-12-24)

- `assets/css/improve.css` loads after `site.css` on every page except the catalogue and holds the look: colours, sections, tops of the pages. After changing it, raise its `?v=` number in `_partials/head.html` and run `node scripts/build.mjs`.
- `assets/js/seamless.js` (top page, 販売, 買取) takes the grey studio backdrop out of product photos in the visitor's browser. The photo files stay as they are.
- `/reuse/` was merged into `/kaitori/` (brand list: `#brand-list`, English `#brands`). The old addresses forward there.
- Questions about Abby auction go to https://abby-auction.com/contact (links on the top page and the contact page).

## New stock photos on the site

A piece for sale appears on the site only when its photos are listed in `CHECKED` in `assets/js/showcase.js` (or the product has the store tag `website-ok`). Look at each photo first: no serial number, certificate or stock tag. In the same file, `HOME_FIRST` is the order on the top page, and `EN_TITLE` holds English names where the store translation is wrong; if a weight or stone is corrected in the store, correct it there too. Sold pieces leave by themselves. After a change, raise `showcase.js?v=` in `site.js` and `site.js?v=` in `_partials/head.html`, then run `node scripts/build.mjs`.

## Online store link

To show the link to the dealer online store, put its address in `url` under `b2b` in `_partials/links.json` and run
`node scripts/build.mjs`. It then appears in step 1 on the wholesale page and in the footer, in both languages. Leave it empty to hide it.
