# Handover: SEO next steps for abby-inc.com

Written 15 Dec 2026, updated the same evening. The full strategy is in the doc "abby-inc.com SEO and growth plan":
https://claude.ai/artifact/8ew3ZuQkDT2PFC8PVHiCcJ

The task numbers below match Document 5 (the 90-day plan) in that doc. Work through the open steps in order. After each step, add a "done" line to that doc, or tell the owner what was done.

## Rules (always)

- **Before any change:**
  - Run `git checkout main && git pull --ff-only origin main`. Work on `main`; other sessions push to it too.
  - After editing, run `node scripts/build.mjs`.
  - If you change `assets/css/site.css` or `assets/js/site.js`, raise the `?v=` version in `_partials/head.html` (now `c14`) so visitors get the new file.
- **Publishing:**
  - Tell the owner before publishing anything and wait for a clear yes. One yes covers one change set only.
  - Push only what that yes covered.
  - Commit messages end with the `Co-Authored-By` line the session gives.
- **Content:**
  - Do not invent customers, reviews, history, years, figures, certifications, partnerships, export services or payment terms.
  - Do not change company information, legal text or business terms without confirmation.
  - Never show serial numbers.
  - Never put the news sheet or Drive address in a file or a log.
  - Overseas sales: say only "by consultation, case by case". Do not name carriers, countries, currencies or other plans.
- **Leave these alone:**
  - `google77999580d97f3ce9.html` in the site root. It keeps Search Console verified; deleting it loses access.
  - Do not send test messages through the contact form; they reach the company.
- **Wording:**
  - Menus keep 販売 (not ジュエリー販売).
  - The office is 本社 / ご来社, never 店舗 / 来店.
  - Visits are by appointment only.
  - Use 国外, not 海外: the web fonts have no 海. `node scripts/fonts.mjs --check` lists missing characters without downloading.
  - Mention the founding year (2026) only on the company profile.
- **Before saying a change is done,** check it in the browser preview:
  - at 390, 768 and 1440 px wide
  - in Japanese and English

## Done on 15 Dec

All published with the owner's yes.

- **Search Console:** verified for `https://abby-inc.com/` (URL-prefix property, HTML-file method), sitemap resubmitted with 18 pages, linked to GA4 (property p569563400, GTM-T5HSK5QN).
- **Fonts:** missing characters added; the build reports none missing.
- **Wholesale headings (task 6, part):** /wholesale/ h1 ブランド品の卸・業者様向け販売; /en/wholesale/ h1 "Wholesale for dealers"; English menu label "Wholesale" (was "Buy from us").
- **Opening hours:** `openingHoursSpecification` Monday to Friday, 10:00–19:00, in the JA and EN homepage structured data.
- **Contact form (task 7):** new enquiry type 国外からの仕入れ / "Buying from overseas" (`data-key="overseas"`, preselected by `/contact/?type=overseas`) and an optional country field.
- **Share images (task 14, part):** own 1200×630 `og:image` for the home, kaitori and wholesale pages (`assets/img/og/`). Other pages keep the logo.
- **Homepage order:** jewellery sales and buying lead the title, description and hero; 営業支援 moved to its own lower section, その他の事業 / Other business.
- **Wholesale terms (task 9, part):** who can buy (companies, after approval); payment after delivery subject to a credit check; buyers outside Japan agreed case by case. FAQ and FAQPage structured data match (6 questions each language).
- **English tagline:** "Japanese luxury jewellery specialist" in the EN home title, footer and `slogan`.
- **GA4 and reports:** Data Studio sends a weekly report (Mondays 9:00) and a monthly report (the 1st, 9:00) to the owner.

**Skipped:** the news archive page (task 12). Expired notices drop out of `news.json`, so an archive would only repeat the homepage list. Revisit only if news is kept long term.

## Next steps, in order

### Step 1: Read Search Console (from 16 Dec) — task 8, baseline

In the owner's Chrome, open Search Console → abby-inc.com and record:

- **Pages → Indexing:**
  - number indexed and not indexed
  - the reasons for not indexed
  - which of the 18 sitemap pages are missing
- **Performance:**
  - last 3 months, clicks, impressions and average position
  - the top 20 queries and the top pages
- **URL inspection:**
  - /wholesale/
  - /en/wholesale/
  - /kaitori/

Write the numbers into the plan doc under Document 6 as the baseline. If data still says processing, wait a day. Then test the homepage, /wholesale/ and /kaitori/ in Google's Rich Results Test.

### Step 2: Mark the enquiry as a key event — task 4

In GA4 → Admin → Events, find `generate_lead`. Turn on "Mark as key event". It appears only after the first real form send; if it is not there yet, check again weekly. Do not send a test form.

### Step 3: Keyword Planner (owner, about 4 Jan)

The owner runs Google Ads Keyword Planner. Use the results to adjust titles and headings, and show the owner the wording before changing anything.

### Optional, each needs the owner's OK

- Add 海 to the web fonts (`node scripts/fonts.mjs` downloads from Google Fonts).
- Show 平日 / Mon–Fri next to the visible opening hours (company information).
- Longer cache for `/assets/img/` and `/assets/fonts/` with a Cloudflare cache rule.
- Remove 設立 2026年2月 from the homepage company block (the owner has not decided).

### Blocked or on hold

| Task | Status |
| --- | --- |
| 11: /brands/ hub + brand pages | On hold by the owner; decide about 11 Jan |
| 13: column articles | Needs someone at the company to check each article |
| Wholesale: how pieces are checked | Not answered yet |
| Trade association membership | Not answered yet |
| `areaServed` beyond JP | Keep JP; overseas is case by case only |
| Google Business Profile | Needs: is the office staffed during hours, and who receives the postcard |

## How to tell Sonnet to start

Paste this:

> Read `_docs/next-steps-seo.md` in the abby-inc-website folder and the plan doc linked at the top. Start with the first step that is not done. Ask me before publishing, before downloading anything, and before changing Google, Cloudflare or GA settings.
