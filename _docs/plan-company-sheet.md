# Plan: company details from the Google Sheet

15 Dec 2026. Step 1 live (94f67cb). Step 2 done: tab 会社情報 filled, published as CSV, secret COMPANY_SHEET. Step 3 built locally (not pushed): `scripts/company-sync.mjs` and the workflow. Nothing here goes live without the owner's yes.

**Goal:** the owner changes one tab, 会社情報, in the Google Sheet, and every page updates within about 15 minutes, with no code edits.

## What I found

- **The same details are typed in many places.** Counted across the site and the English translation files (`../tool/en/`):

  | Detail | Times | Files |
  | --- | --- | --- |
  | Phone | 118 | 25 |
  | Fax | 15 | 11 |
  | Email | 131 | 29 |
  | LINE link | 69 | 24 |
  | Postal code | 61 | 28 |
  | Street address | 64 | 28 |
  | Building | 64 | 28 |
  | Hours | 82 | 33 |
  | Licence number | 40 | 26 |

- **There is a second address** not in the request: the sales-support office, 〒150-0033 東京都渋谷区猿楽町9-8 アーバンパーク代官山Ⅰ 105号. It appears on the company page, the sales-support page and tokusho, in JA and EN. It also has a Google Maps link. It belongs in the sheet.
- **The same detail is written in different layouts:**
  - The address appears on one line, split across lines with `<br>`, and in an English order. Tokusho writes `Cozy Place 代官山` with a space; other pages write it without one.
  - The phone appears as `03-6416-4057`, `tel:+81364164057` and `+81-3-6416-4057` in the structured data.
  - So a plain find-and-replace would miss some copies. Each layout needs its own fixed spot.
- **GitHub Pages serves the files exactly as they are saved.** There is no build on the server. A `{{phone}}` placeholder would show on the live site as `{{phone}}`. The filled-in value must be written into the page files themselves, as the header and footer already are.
- **The English pages are made by `tool/translate.mjs`, which is not on GitHub.**
  - It sits next to the site folder, only on this computer, in a folder the app made for this session. Deleting the session deletes it.
  - It contains the details too, in `tool/en/*.mjs` and the legal page sources.
- **Hours:** the owner confirmed Monday to Friday, 10:00–19:00, on 15 Dec. The site and `llms.txt` already say 10:00–19:00. Only `README.md` is wrong (平日 9:00-20:00) and needs fixing.
- **The news sheet's "last column" check is a formula inside the sheet.** The script cannot write back to a published CSV, so the 会社情報 tab needs the same kind of formula.

## The details the sheet should hold

One row per detail. Columns: 項目 (key, fixed), 日本語, English, 確認 (formula, see "Safe updates").

| 項目 | 日本語 (today) | English (today) |
| --- | --- | --- |
| phone | 03-6416-4057 | same; the +81 forms are made from it |
| fax | 03-6416-4058 | same |
| email | info@abby-inc.com | same |
| line | https://lin.ee/yBD59DW | same |
| postal | 150-0034 | same |
| prefecture | 東京都 | Tokyo |
| city | 渋谷区 | Shibuya-ku |
| street | 代官山町11-12 | 11-12 Daikanyama-cho |
| building | Cozy Place代官山 5階 | Cozy Place Daikanyama 5F |
| hours | 10:00–19:00 | 10:00–19:00 JST |
| licence | 303312617887 (the number only; the wording around it stays) | same |
| office2_postal | 150-0033 | same |
| office2_address | 東京都渋谷区猿楽町9-8 | 9-8 Sarugaku-cho, Shibuya-ku, Tokyo |
| office2_building | アーバンパーク代官山Ⅰ 105号 | Urban Park Daikanyama I, Room 105 |

**Kept out on purpose:** company name, representative, founding date, capital and Instagram. They are legal identity or rarely change. A typo in a sheet should not be able to change them.

**For the owner to confirm:**
- Is this list complete?
- Should the second office be in the sheet?

## Answers to the seven questions

### 1. Source: a new secret

Publish the 会社情報 tab on its own: File → Share → Publish to web → 会社情報 → CSV. Store that link in a new secret, `COMPANY_SHEET`.

- **Why a new secret:** it leaves the working news setup untouched.
- **Why not a tab chooser:** a tab chooser would mean rewriting the NEWS_SHEET link inside the script, and the link's address must never appear in code or logs. A second link avoids that.
- **Same rules as the news:**
  - The address is never written in a file or printed in a log; the repository is public.
  - The script checks that it is a "Publish to web" CSV link and that the header row has 項目 / 日本語 / English.

### 2. Where the values are filled in (built in step 1, changed from the first draft)

Markers turned out not to be needed. What step 1 built:

- **`_partials/company.json`:** the current values, plus `_old`, a list of values they replace.
- **`scripts/company.mjs`, run first by `build.mjs`:** finds every old value in every format the site uses and writes the current one in its place.
  - Phone: 03-…, +81 3-…, +81-3-… in the structured data, and tel:+81….
  - The street inside the Google Maps links.
  - It covers all pages, legal pages included, plus `llms.txt`, `README.md`, the form error message in `site.js` (the cache version goes up when it changes), and the English translation tool next to the site, when it is there.
  - Opening and closing times in the structured data always follow `hours`.
- **With `_old` empty, nothing changes.** Today the pages are identical byte for byte.
- **The sheet job (step 3) only needs to** write the new value and move the replaced one into `_old`.
- **A wrong value stops the build** with a line naming the detail and the reason, and changes nothing.
- **Kept on purpose:** the wording 東京都渋谷区 and 代官山 inside sentences and SEO titles. Moving to another ward or area means a wording change, not a sheet edit.
- **Side effect, on the legal pages:** on the first change of the head office building, the old spelling `Cozy Place 代官山` (with a space) becomes `Cozy Place代官山`, as on the other pages.

**Step 1 test, on a copy:**
- Every detail was set to a test value: 38 files changed, and no old value was left anywhere.
- Changing the values back gave pages identical to the originals, apart from that one space.
- Screenshots of the company page, the footer and the English contact page with the test values were checked.

### 3. Safe updates

**In the sheet, a 確認 column with a formula** shows OK or the problem for each row. The rules:
- Phone and fax: `^0\d{1,4}-\d{1,4}-\d{4}$`.
- Email: one `@` and a dot.
- Postal code: `^\d{3}-\d{4}$`.
- LINE: starts `https://lin.ee/`.
- Hours: `^\d{1,2}:\d{2}–\d{1,2}:\d{2}`.
- Licence: contains `第` + 12 digits + `号`.
- Nothing empty in either language.

**In the script, the same checks:**
- A bad row is skipped and the last good value is kept. The log says which 項目 failed and why; the values are public, so naming the key is safe.
- If the CSV cannot be read, the header is wrong, or more than half the rows fail, nothing changes.
- **Optional extra safety, owner's choice:** a 反映 column like the news sheet's 表示. A row is used only when it says はい, so a half-typed change never goes live.

### 4. The rebuild job

Change the existing workflow, not a new one: one job does news then company, in one `concurrency` group so the two never race.

1. Check out with `fetch-depth: 0`. Without the full history, `build.mjs` would date every sitemap entry today, because it takes lastmod from `git log`.
2. Run `news-sync.mjs`, then `company-sync.mjs`.
3. Only if `_partials/company.json` changed, run `node scripts/build.mjs`.
4. Commit everything that changed, with the message "Update company details from the sheet".
5. To avoid clashing with edits made on GitHub:
   - run `git pull --rebase` before pushing, and retry once;
   - if the rebase fails, stop and push nothing (the next run tries again);
   - the job only touches the marked spots, so ordinary text edits on GitHub do not collide.
6. **Hand edits made on GitHub:**
   - Someone who types a new phone number into one file on GitHub will see it overwritten from the sheet on the next run.
   - That is intended: the sheet is the one source. `_docs/updating.md` will say so.

### 5. Legal pages (privacy, tokusho)

Recommendation: yes, include them.

- Tokusho has to show the current address and phone, so leaving it behind is the bigger legal risk.
- Step 1 only wraps the existing words in markers; the visible text does not change.
- **Approval needed:** the owner approves putting markers on these pages.
- **Every later change** to a legal page from the sheet shows in the GitHub commit, and the job log lists the legal pages separately.

### 6. Hours

Confirmed by the owner on 15 Dec: Monday to Friday, 10:00–19:00. `README.md` still says 平日 9:00-20:00. Its fix goes in step 1, through the new `@company` block.

### 7. Order of work

1. **Markers only, no sheet** (local; screenshots to the owner):
   - Write `_partials/company.json` with today's values.
   - Add `data-co` markers and the `@company` blocks.
   - Teach `build.mjs` to fill them, and add the leftover check.
   - Fix `README.md` hours.
   - **Proof that nothing changed:** the built pages match today's pages byte for byte, apart from the new marker attributes and the README line.
   - **Proof that it works:** change the phone in `company.json` to a test value, build, and confirm it changes in all 118 places and nothing else. Then put the real value back.
   - Same test for the address and for hours.
   - Clean up `tool/en/` pairs that are no longer needed.
   - **Owner's yes, then push.** The site looks exactly the same afterwards.
2. **The sheet tab** (the owner, with these instructions):
   - Add the 会社情報 tab with today's values and the 確認 formula.
   - Publish it as CSV.
   - Add the link as the secret `COMPANY_SHEET`.
3. **`scripts/company-sync.mjs` and the workflow change:**
   - Test locally with a copy of the CSV: a bad phone number, an empty cell, a broken email and a missing header must each leave the site unchanged.
   - Owner's yes, then push.
4. **First live run:** run the workflow by hand with the sheet unchanged. Expected: no commit.
5. **One real change**, chosen by the owner, to see it arrive on every page. Update `_docs/updating.md`.

## Separate risk, needs a decision

`tool/` (the English translation tool and its sources) exists only in this session's folder, not on GitHub. Suggest adding it to the repository, as `_tool/` so Pages does not serve it, after checking it holds nothing private. Then it survives and the sheet plan covers it.
