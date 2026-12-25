// Copies the posts in the sheet tab 記事, with their photos and videos, onto the website.
//   POSTS_SHEET=<the tab's "Publish to web" CSV link> node scripts/posts-sync.mjs
//   (for tests: POSTS_CSV_FILE=<a saved CSV file> instead)
// Writes assets/posts/posts.json (only rows set to はい) and the files next to it; scripts/posts.mjs makes the pages
// from it together with _partials/posts.json. Runs by itself on GitHub (.github/workflows/news.yml).
// The log of that run is public: never print the sheet's address, a Drive link or a row's text here.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { csv, media } from './news-sync.mjs';
import { KINDS } from './posts.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'assets', 'posts');
const PREFIX = '/assets/posts/';
const MAX_MEDIA = 10;
// The columns, for reference (found by their heading, so their order may change). Optional: 一覧の写真 and the SEO columns.
// '表示', '日付', '種類', 'タイトル', '一覧の説明', '本文', '写真・動画', '写真の説明', 'リンク', 'リンクの文字',
// '英語タイトル', '英語の説明', '英語本文', '英語の写真の説明', '英語のリンクの文字', 'ページ名', '確認',
// '一覧の写真', 'SEOタイトル', 'SEO説明', '英語SEOタイトル', '英語SEO説明', 'ページ名（指定）'
// ページ名（指定）: a fixed address word for the row (keeps the address of an article that was online before).
// 本文: a line with only 【写真2】 puts the second photo there, inside the text (not the first photo: that is the large one on top).
// 写真・動画 takes Google Drive links, or the name of a picture already on the site in assets/img/posts/
// (for example auction1-case.jpg): edited photos are kept there, with price tags and faces taken out.
const SITE_IMG = path.join(root, 'assets', 'img', 'posts');
function sitePicture(name) {
  if (!/^[a-z0-9][a-z0-9-]*\.(?:jpe?g|png|webp|mp4)$/i.test(name) || !fs.existsSync(path.join(SITE_IMG, name))) return null;
  const base = name.replace(/\.[^.]+$/, ''), at = n => '/assets/img/posts/' + n;
  if (/\.mp4$/i.test(name)) return fs.existsSync(path.join(SITE_IMG, base + '.jpg')) ? { video: at(name), big: at(base + '.jpg') } : null;
  const small = base + '-s.jpg';
  return { big: at(name), small: fs.existsSync(path.join(SITE_IMG, small)) ? at(small) : undefined };
}

// 2026/12/16, 2026-12-16 or 2026年12月16日 → 2026-12-16
function day(s) {
  const m = /^(\d{4})\s*[-\/.年]\s*(\d{1,2})\s*[-\/.月]\s*(\d{1,2})日?$/.exec(s.normalize('NFKC').trim());
  if (!m) return '';
  const d = new Date(Date.UTC(+m[1], m[2] - 1, +m[3]));
  return d.getUTCMonth() === m[2] - 1 && d.getUTCDate() === +m[3] ? d.toISOString().slice(0, 10) : '';
}
const DRIVE = /https:\/\/(?:drive|docs)\.google\.com\/\S*/g;
const clean = s => s.replace(DRIVE, '').replace(/[ \t]{2,}/g, ' ').replace(/[ \t]+$/gm, '').trim();
const SPOT = /^[【\[]\s*写真\s*(\d+)\s*[】\]]$/;
const spot = s => SPOT.exec(s.normalize('NFKC'));
const lines = s => clean(s).split(/\n+/).map(x => x.trim()).filter(Boolean); // every line break starts a new paragraph

export async function sync(text, { fixed = [] } = {}) {
  const rows = csv(text);
  const names = row => row.map(c => c.split('\n')[0].trim());
  const head = rows.slice(0, 8).findIndex(x => ['表示', 'タイトル', '本文'].every(k => names(x).includes(k)));
  if (head < 0) throw new Error('this is not the 記事 tab (no 表示, タイトル and 本文 columns)');
  const col = names(rows[head]);
  const get = (row, k) => (col.includes(k) ? row[col.indexOf(k)] || '' : '').replace(/\r/g, '');
  fs.mkdirSync(out, { recursive: true });

  const posts = [], perDay = {}, notes = [];
  for (const [i, row] of rows.slice(head + 1).entries()) {
    const line = head + i + 2; // the row number in the sheet
    const date = day(get(row, '日付'));
    if (date) perDay[date] = (perDay[date] || 0) + 1; // counted for every row, like the sheet's ページ名 formula
    if (get(row, '表示').trim() !== 'はい') continue; // drafts never reach the website
    const skip = why => notes.push(`row ${line} left out: ${why}`);
    const title = clean(get(row, 'タイトル')), typed = lines(get(row, '本文')), body = typed.filter(s => !spot(s)), kind = get(row, '種類').trim();
    if (!date) { skip('no date, or not a real date'); continue; }
    // scheduled: a row dated later stays in the sheet (and out of this public repository) until that day, Japan time
    if (date > (process.env.POSTS_TODAY || new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10))) { notes.push(`row ${line} waits until its date`); continue; }
    if (!title || !body.length) { skip('title or text is empty'); continue; }
    if (!KINDS[kind]) { skip('種類 is not one of the list'); continue; }
    let slug = (get(row, 'ページ名（指定）').trim() || get(row, 'ページ名')).normalize('NFKC').trim().toLowerCase() || `${date}-${perDay[date]}`;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) { skip('ページ名 is not usable'); continue; }
    if (posts.some(p => p.slug === slug)) { skip('ページ名 is already used by another post'); continue; }
    const urlsOut = get(row, 'リンク').split(/\s+/).filter(Boolean); // one link per line
    if (urlsOut.some(u => !/^https:\/\/[^\s"<>]+$/.test(u) || /^https:\/\/(?:drive|docs)\.google\.com\//.test(u))) { skip('a link is not a usable https:// address'); continue; }

    const urls = get(row, '写真・動画').split(/[\s,、]+/).filter(Boolean);
    if (urls.length > MAX_MEDIA) { skip(`more than ${MAX_MEDIA} photos or videos`); continue; }
    const alts = lines(get(row, '写真の説明')), altsEn = lines(get(row, '英語の写真の説明'));
    if (alts.length < urls.length) { skip('a photo or video has no description in 写真の説明'); continue; }
    const photos = [], videos = [];
    let broken = false;
    for (const [n, u] of urls.entries()) {
      const m = sitePicture(u) || await media(u, out, PREFIX);
      if (!m || m.youtube) { broken = true; break; } // not shared, not a picture or video, or a YouTube link
      if (m.video) videos.push({ src: m.video, poster: m.big, label: alts[n], ...(altsEn[n] && { label_en: altsEn[n] }) });
      else photos.push({ src: m.big, ...(m.small && { small: m.small }), alt: alts[n], ...(altsEn[n] && { alt_en: altsEn[n] }) });
    }
    if (broken) { skip('a photo or video could not be used (is it shared with "anyone with the link"?)'); continue; }
    const coverText = get(row, '一覧の写真').normalize('NFKC').trim(), cover = +coverText;
    if (coverText && !(Number.isInteger(cover) && photos[cover - 1])) { skip('一覧の写真 is not the number of one of the photos'); continue; }

    // 【写真2】 lines: where each of those photos goes (after which paragraph)
    let para = 0, wrong = false;
    for (const s of typed) {
      const m = spot(s);
      if (!m) { para++; continue; }
      const u = +m[1], f = photos[u - 1];
      if (u < 2 || !f || !para) wrong = true; else f.after = para;
    }
    if (wrong) { skip('a 【写真】 line in 本文 is not the number of a photo from 2 up, or comes before the first paragraph'); continue; }

    const p = { slug, date, show: true, kind, title, text: body, photos, videos, from: 'sheet' };
    const lead = clean(get(row, '一覧の説明')).replace(/\n+/g, ' ');
    if (lead) p.lead = lead;
    if (cover > 1) p.cover = cover;
    const words = lines(get(row, 'リンクの文字')), wordsEn = lines(get(row, '英語のリンクの文字'));
    if (urlsOut.length) p.links = urlsOut.map((url, n) => ({ url, ...(words[n] && { text: words[n] }), ...(wordsEn[n] && { text_en: wordsEn[n] }) }));
    const seoTitle = clean(get(row, 'SEOタイトル')).replace(/\n+/g, ' '), seoDesc = clean(get(row, 'SEO説明')).replace(/\n+/g, ' ');
    if (seoTitle) p.seo_title = seoTitle;
    if (seoDesc) p.seo_desc = seoDesc;
    const titleEn = clean(get(row, '英語タイトル')), bodyEn = lines(get(row, '英語本文')).filter(s => !spot(s)); // a photo goes where it is in 本文
    if (titleEn && bodyEn.length) {
      p.title_en = titleEn; p.text_en = bodyEn;
      const leadEn = clean(get(row, '英語の説明')).replace(/\n+/g, ' '); if (leadEn) p.lead_en = leadEn;
      const seoTitleEn = clean(get(row, '英語SEOタイトル')).replace(/\n+/g, ' '), seoDescEn = clean(get(row, '英語SEO説明')).replace(/\n+/g, ' ');
      if (seoTitleEn) p.seo_title_en = seoTitleEn;
      if (seoDescEn) p.seo_desc_en = seoDescEn;
    }
    posts.push(p);
  }
  const json = JSON.stringify({ _note: 'Made by scripts/posts-sync.mjs from the sheet tab 記事. Do not edit: the next run replaces it.', posts }, null, 1).replace(/\babby auction\b/gi, 'Abby auction').replace(/\babbyオークション/gi, 'Abbyオークション').replace(/\bIJT (\d{4})/g, 'IJT\u00a0$1') + '\n'; // the auction name always has a big A; IJT 2027 stays on one line
  fs.writeFileSync(path.join(out, 'posts.json'), json);
  for (const f of fs.readdirSync(out)) if (f !== 'posts.json' && !json.includes(f)) fs.rmSync(path.join(out, f)); // files no longer used
  for (const n of notes) console.log(n);
  console.log(`${posts.length} post(s) copied from the sheet`);
  return { posts, notes };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { posts: fixed } = JSON.parse(fs.readFileSync(path.join(root, '_partials', 'posts.json'), 'utf8'));
  const run = async () => {
    let text;
    if (process.env.POSTS_CSV_FILE) text = fs.readFileSync(process.env.POSTS_CSV_FILE, 'utf8');
    else if (process.env.POSTS_SHEET) {
      if (!/^https:\/\/docs\.google\.com\/spreadsheets\/[^\s"<>]+output=csv/.test(process.env.POSTS_SHEET)) throw new Error('POSTS_SHEET is not a "Publish to web" CSV link');
      const r = await fetch(process.env.POSTS_SHEET, { signal: AbortSignal.timeout(60000) });
      if (!r.ok) throw new Error('the sheet could not be read: ' + r.status);
      text = await r.text();
    } else { console.log('POSTS_SHEET is not set: nothing to do'); return; }
    await sync(text, { fixed: fixed.map(p => p.slug) });
  };
  run().catch(e => { console.error(e.message); process.exitCode = 1; });
}
