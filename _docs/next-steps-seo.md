# Handover: SEO next steps for abby-inc.com

Written 15 Dec 2026. The full strategy is in the doc "abby-inc.com SEO and growth plan":
https://claude.ai/artifact/8ew3ZuQkDT2PFC8PVHiCcJ

The task numbers below match Document 5 (the 90-day plan) in that doc. Work through the steps in order. After each step, add a "done" line to that doc, or tell the owner what was done.

## Rules (always)

- **Before any change:**
  - Run `git checkout main && git pull --ff-only origin main`. The local folder may be on an old branch, `redesign/phase-1`; work on `main`.
  - After editing, run `node scripts/build.mjs`.
- **Publishing:**
  - Tell the owner before publishing anything and wait for a clear yes. One yes covers one change set only.
  - Push only what that yes covered.
  - Commit messages end with the `Co-Authored-By` line the session gives.
- **Content:**
  - Do not invent customers, reviews, history, years, figures, certifications, partnerships, export services or payment terms.
  - Do not change company information, legal text or business terms without confirmation.
  - Never show serial numbers.
  - Never put the news sheet or Drive address in a file or a log.
- **Leave these alone:**
  - `google77999580d97f3ce9.html` in the site root. It keeps Search Console verified; deleting it loses access.
  - Do not send test messages through the contact form; they reach the company.
- **Wording:**
  - Menus keep 販売 (not ジュエリー販売).
  - The office is 本社 / ご来社, never 店舗 / 来店.
  - Visits are by appointment only.
- **Before saying a change is done,** check it in the browser preview:
  - at 390, 768 and 1440 px wide
  - in Japanese and English

## Where things stand

- **Search Console:** verified for `https://abby-inc.com/` (URL-prefix property, HTML-file method).
  - Sitemap resubmitted with 18 pages.
  - Linked to GA4 (property p569563400, GTM-T5HSK5QN).
  - Its data was still "processing" on 15 Dec.
- **GA4 and reports:** GA4 is live.
  - Data Studio sends a weekly report (Mondays 9:00) and a monthly report (the 1st, 9:00) to the owner.
- **Waiting on the owner:** the company questions at the end of the plan doc. Steps marked **blocked** wait for those answers.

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

Write the numbers into the plan doc under Document 6 as the baseline. If data still says processing, wait a day.

### Step 2: Mark the enquiry as a key event — task 4

In GA4 → Admin → Events, find `generate_lead`. Turn on "Mark as key event". It appears only after the first real form send; if it is not there yet, check again weekly. Do not send a test form.

### Step 3: Fix the missing font characters (small, not blocked)

`node scripts/build.mjs` reports that the characters ッ向積 are missing from the web fonts. They show in a fallback font.

1. Run `node scripts/fonts.mjs`. It downloads from Google Fonts, so **ask the owner first.**
2. Rebuild, then check the pages that use those characters.

### Step 4: Search-signal fixes that need no company answers — task 6, part

Show the owner the exact wording first.

- **/wholesale/ h1:** include 卸, for example ブランドジュエリーの卸・業者様向け販売. Keep the menu label 販売.
- **/en/wholesale/ h1:** for example "Pre-owned luxury jewellery wholesale from Japan". Change other English headings that only make sense from Japanese, such as "Buy from us".
- **Homepage:** keep the slogan h1. Add one plain line under it saying what the company does, for example ブランドジュエリーの卸・買取 — 東京・代官山.
- **Structured data on the homepage:**
  - Add `openingHoursSpecification` for 10:00–19:00. Confirm the days with the owner.
  - Add a note that visits are by appointment.
- **Validate:** test the homepage, /wholesale/ and /kaitori/ in Google's Rich Results Test after publishing.

### Step 5: Overseas route on the contact form — task 7

- **New enquiry type:** add 海外の業者様 / Overseas dealer to the JA and EN forms.
- **New field:** add an optional country field.
- **Analytics:** the `enquiry_type` sent to GA must include the new type. Check `assets/js/analytics.js` and the form script.
- **Testing:** test in the preview only; never submit for real.

### Step 6: Per-page share images and caching — task 14

- **Share images:** give each page its own `og:image` from its banner photo. Pages without a photo keep the logo.
- **Caching:** longer cache for `/assets/img/` and `/assets/fonts/` needs a Cloudflare cache rule. **Ask the owner** before changing Cloudflare settings.

### Step 7: News archive page — task 12

- Make /news/ (and /en/news/) list all news from the same data the homepage uses (`scripts/news.mjs`).
- Add the pages to the sitemap through the build, and link them from the homepage news section.
- The scheduled news workflow must keep updating both places.

### Blocked until the company answers

| Task | Needs |
| --- | --- |
| 9: rewrite /wholesale/ (who can trade, account, checks, quote) | Who may open an account, minimum order, how pieces are checked |
| 11: /brands/ hub + brand pages | Which brands, real photos and facts per brand |
| 13: column articles | Someone at the company to check each article |
| 15: /en/wholesale/ overseas terms | Shipping abroad, carriers, payment, currencies, export paperwork |
| `areaServed` in structured data | Which countries are served |
| Google Business Profile | Whether the office qualifies, and who receives the postcard |
| Homepage section order (jewellery first, 営業支援 lower) | Whether 営業支援 stays a main business on the site |

## How to tell Sonnet to start

Paste this:

> Read `_docs/next-steps-seo.md` in the abby-inc-website folder and the plan doc linked at the top. Start with the first step that is not done. Ask me before publishing, before downloading anything, and before changing Google, Cloudflare or GA settings.
