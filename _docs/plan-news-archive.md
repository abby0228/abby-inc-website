# Plan: news archive and article pages (お知らせ・ニュース)

16 Dec 2026. Built and tested locally with the four proposals accepted (commit 1414070 and after); not published. Nothing goes live without the owner's yes.

## 1. What exists today (audit)

| Part | Today |
|---|---|
| Homepage お知らせ | Short list of dated notices (auction viewing days, auctions, exhibitions) from the sheet tab お知らせ. Each has a start and end date and drops off by itself after the end date. Link "お知らせ・ブログ一覧" goes to /news/. |
| /news/ and /en/news/ | List of all posts, newest first: thumbnail, category, date, title, one line. No filters, search, year links or paging (5 posts, so not needed yet). |
| Article pages | /news/<page-name>/ and /en/news/<page-name>/. Title, date, category, text paragraphs, videos, photo grid, one external link, back link. Has canonical, Open Graph, Twitter card, BlogPosting and breadcrumb data, and is in the sitemap. No related, previous or next links. |
| Publishing | No CMS. Staff write a row in the sheet tab 記事 and set 表示 to はい; GitHub copies it about twice a day (or at once with Run workflow). The first 5 posts are fixed in `_partials/posts.json`. Drafts = 表示 いいえ. |
| Header | 販売 / 買取 / 営業支援 / 会社情報 / English / お問い合わせ. No news link. Footer has お知らせ・ブログ. |
| Categories | お知らせ, メディア掲載, イベント, オークション, ブログ. |
| rej.media article | Already live as a メディア掲載 post in Japanese and English: /news/reuse-keizai-shimbun/ (dated 2026-10-05, links to the article). |

The site is static HTML on GitHub Pages: no server, no database, no login. Everything below fits that: pages are built from the sheet, and filtering runs in the visitor's browser.

## 2. Proposed structure

**Archive, /news/ (and /en/news/)**
- Newest first. Each item: thumbnail (4:3), category, date, title, short description.
- Above the list: category chips, a year menu, and a search box. They filter the list in the page at once and keep the choice in the address (for example `/news/?cat=auction&year=2026`), so a filtered list can be shared and the back button works.
- 12 items, then a 「もっと見る」 button.
- Without JavaScript the full list shows, grouped by year, so nothing is hidden.
- Back to the homepage: the breadcrumb (ホーム › お知らせ) and the logo.
- No separate category or year pages: with only a few posts they would be thin pages for Google. They can be added later.

**Article page**
- Breadcrumb, category, date, title, main image, text, extra photos and videos, link buttons.
- Then 関連記事 (up to 3: same category first, then the nearest dates), then 前の記事 / 次の記事.
- Reading width about 40 Japanese characters per line, the site's own type, no new fonts.

**Homepage**
- The 3 latest articles: small thumbnail, category, date, title, one line. Then 「すべてのお知らせを見る」.
- Updates by itself at each run when a post is published.
- Kept compact: one row of three on desktop, a short list on phones.

**Design**
- Current catalogue look (Version A): white, charcoal, light grey; brand yellow #EBC24F only for the active filter chip and focus.
- No boxes around items; space and a thin rule only between list rows.
- Hover (mouse only): the thumbnail zooms slightly and the title darkens. No motion for people who ask for less motion.
- The reference sites are inspiration for spacing and order only. Nothing is copied.

## 3. Sheet changes (the CMS)

The 記事 tab gets these new columns at the end, all optional:

| Column | Use |
|---|---|
| 一覧の写真 | Which photo is the thumbnail (number). Empty = first photo. |
| SEOタイトル / 英語SEOタイトル | Title for Google. Empty = the title. |
| SEO説明 / 英語SEO説明 | Description for Google. Empty = 一覧の説明. |

- 種類 drop-down changes to the new categories (section 4).
- **Scheduled publishing:** a row set to はい with a future 日付 waits until that date (Japan time) and appears at the first run after it. Runs happen about twice a day, so the time of day cannot be set.
- **Draft preview: not possible safely.** The site and its code are public, so any preview page could be found before approval. Drafts stay in the sheet (表示 いいえ), and the 確認 column checks them. Option: I can send a screenshot of a draft as it would look, on request.

## 4. Categories

| New | Japanese | English | Existing posts moved here |
|---|---|---|---|
| company | 会社情報 | Company | 2026年9月期 決算実績のご報告 (was お知らせ) |
| business | 事業活動 | Business | – |
| auction | オークション | Auction | first auction results, OKURA alliance |
| media | メディア掲載 | Press | リユース経済新聞 |
| event | イベント | Events | 国際宝飾展［秋］ |
| industry | 業界情報 | Industry | – |

Empty categories are hidden from the chips until they have a post.

## 5. Japanese and English

- An English page is made only when the English title and text are filled in. Its language switch links to its Japanese pair and back (hreflang both ways).
- A Japanese-only post has no English page; there, the English switch goes to /en/news/.
- The English archive lists only posts that have English, with English category names and the same filters.
- Each language has its own title, description, Open Graph text and alt text.

## 6. SEO

- NewsArticle data for company, business, auction, media and industry posts. Article data for events. Both with image, dates, publisher and author 株式会社abby.
- Breadcrumb data, canonical address, Open Graph and Twitter card (most already there).
- Sitemap: the archive and every post, with images (already there; kept).
- Alt text from 写真の説明; the build stops on a missing one (already so).
- Images: thumbnails about 400px and large images about 1600px, lazy loaded below the first screen (already so).

## 7. Order of work

1. Categories and sheet columns (scripts and drop-down).
2. Archive page with filters, search and もっと見る.
3. Article page: main image, related articles, previous and next.
4. Homepage block with the 3 latest.
5. Language links and checks.
6. Structured data and metadata.
7. Tests on phone (375px), tablet (768px) and desktop (1440px) in both languages: filters, search, paging, links between articles, no-script fallback, keyboard, contrast.
8. Guide in `_docs/updating.md`, then the owner's yes, then publish.

Skills: design-taste-frontend for the layout, ja-en-typography for the Japanese and English text, mobile-native for the phone, web-accessibility-contrast to finish.

## 8. Decisions needed from the owner

1. **Homepage:** the current list shows upcoming dates (auction viewing days, auctions, exhibitions) that disappear by themselves. Proposal: show the 3 latest articles, and keep upcoming dates as one short line each above them. The alternative is articles only, with the dated notices moving into articles.
2. **ブログ:** it is not in the brief's list. Proposal: drop it; staff pick one of the six categories instead.
3. **Header:** proposal: add お知らせ to the header menu after 会社情報 (and News in English). Today the header is kept short on purpose.
4. **Name:** 「お知らせ・ニュース」 for the page title, menu and footer, replacing 「お知らせ・ブログ」.
