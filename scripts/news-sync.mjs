// Copies the news sheet and its pictures onto the website, so visitors never contact Google and no Google address is published.
//   NEWS_SHEET=<the sheet's "Publish to web" CSV link> node scripts/news-sync.mjs
// Writes assets/news/news.json (only the rows set to はい) and the pictures next to it. Runs by itself on GitHub (.github/workflows/news.yml).
// The log of that run is public: never print the sheet's address, a Drive link or a row's text here.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'news');
const KEEP = ['表示', '種類', 'タイトル', '開始日', '終了日', '時間', '説明', 'リンク', '画像・動画', '英語タイトル', '英語説明'];
const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'video/mp4': 'mp4' };
const MB = 1024 * 1024;

export function csv(s) {
  const rows = []; let row = [], cell = '', q = false;
  s = s.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c !== '"') cell += c; else if (s[i + 1] === '"') { cell += c; i++; } else q = false; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  row.push(cell); rows.push(row);
  return rows;
}

// Saves a file under a name made from its contents. Returns '' when it is not shared, missing, too big or not a picture/video.
// A temporary fault stops the whole run instead, so a notice does not lose its picture for a while.
export async function save(url, kind, max, dir = out, prefix = '/assets/news/') {
  let r;
  try { r = await fetch(url, { signal: AbortSignal.timeout(60000) }); } catch { throw new Error('a picture could not be fetched, trying again next time'); }
  if (r.status >= 500 || r.status === 429) throw new Error('a picture could not be fetched, trying again next time');
  const type = (r.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (!r.ok || !TYPES[type] || !type.startsWith(kind) || +(r.headers.get('content-length') || 0) > max) { await r.body?.cancel(); return ''; }
  const data = Buffer.from(await r.arrayBuffer());
  if (!data.length || data.length > max) return '';
  const name = createHash('sha256').update(data).digest('hex').slice(0, 16) + '.' + TYPES[type];
  fs.writeFileSync(path.join(dir, name), data);
  return prefix + name;
}

// one link in the 画像・動画 column: { small, big, video?, youtube? }, or null when it cannot be shown
export async function media(u, dir = out, prefix = '/assets/news/') {
  const save1 = (url, kind, max) => save(url, kind, max, dir, prefix);
  if (!/^https:\/\/[^\s"<>]+$/.test(u)) return null;
  let m = /^https:\/\/(?:drive|docs)\.google\.com\/(?:file\/(?:u\/\d+\/)?d\/|open\?(?:.*&)?id=|uc\?(?:.*&)?id=)([\w-]{10,})/.exec(u);
  if (m) {
    const pic = n => save1(`https://lh3.googleusercontent.com/d/${m[1]}=w${n}-rj`, 'image/', 8 * MB);
    const big = await pic(1600);
    if (!big) return null;
    const video = await save1(`https://drive.usercontent.google.com/download?id=${m[1]}&export=download`, 'video/', 25 * MB);
    return { small: await pic(400) || big, big, ...(video && { video }) };
  }
  m = /^https:\/\/(?:(?:www\.|m\.)?youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/.exec(u);
  if (m) {
    const big = await save1(`https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg`, 'image/', 8 * MB);
    return big ? { small: big, big, youtube: m[1] } : null;
  }
  const big = await save1(u, 'image/', 8 * MB);
  return big ? { small: big, big } : null;
}

// Past notices (assets/news/past.json, shown on /news/ by assets/js/news-past.js). A notice is kept there once its end date
// is over, or when its row is deleted or changed after it started; a row removed before it started is not kept. Text only.
const PAST = ['種類', 'タイトル', '開始日', '終了日', '時間', '説明', 'リンク', '英語タイトル', '英語説明'];
const iso = s => { const m = /^(\d{4})\s*[-\/.年]\s*(\d{1,2})\s*[-\/.月]\s*(\d{1,2})日?$/.exec(String(s || '').normalize('NFKC').trim()); return m ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` : ''; };
export function keepPast(list, today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)) {
  const file = path.join(out, 'past.json');
  const read = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return []; } };
  const past = read(file), before = read(path.join(out, 'news.json'));
  const key = n => n['タイトル'] + '|' + iso(n['開始日']);
  const now = new Set(list.map(key));
  const add = n => {
    const a = iso(n['開始日']), b = iso(n['終了日']) || a;
    if (!a || b < a || past.some(p => key(p) === key(n))) return;
    past.push(Object.fromEntries(PAST.map(k => [k, n[k] || ''])));
  };
  for (const n of list) { const b = iso(n['終了日']) || iso(n['開始日']); if (b && b < today) add(n); }
  for (const n of before) if (!now.has(key(n)) && iso(n['開始日']) && iso(n['開始日']) <= today) add(n);
  past.sort((x, y) => iso(y['開始日']).localeCompare(iso(x['開始日'])));
  fs.writeFileSync(file, JSON.stringify(past, null, 1) + '\n');
}

export async function sync(sheet) {
  if (!/^https:\/\/docs\.google\.com\/spreadsheets\/[^\s"<>]+output=csv/.test(sheet)) throw new Error('NEWS_SHEET is not a "Publish to web" CSV link');
  const r = await fetch(sheet, { signal: AbortSignal.timeout(60000) });
  if (!r.ok) throw new Error('the sheet could not be read: ' + r.status);
  const rows = csv(await r.text());
  const names = row => row.map(c => c.split('\n')[0].trim()).map(c => c === '画像' ? '画像・動画' : c);
  const head = rows.slice(0, 6).findIndex(x => ['表示', 'タイトル', '開始日'].every(k => names(x).includes(k)));
  if (head < 0) throw new Error('this is not the news sheet');
  const col = names(rows[head]);
  fs.mkdirSync(out, { recursive: true });
  const list = [];
  for (const row of rows.slice(head + 1)) {
    const n = Object.fromEntries(KEEP.map(k => [k, (row[col.indexOf(k)] || '').trim()]));
    if (n['表示'] !== 'はい' || !n['タイトル']) continue; // drafts never reach the website
    delete n['表示'];
    for (const k of Object.keys(n)) if (k !== '画像・動画') n[k] = n[k].replace(/https:\/\/(?:drive|docs)\.google\.com\/\S*/g, '').replace(/\babby auction\b/gi, 'Abby auction').replace(/\babbyオークション/gi, 'Abbyオークション').trim(); // a Drive link typed in another column; the auction name always has a big A
    const pics = [];
    for (const u of n['画像・動画'].split(/[\s,、]+/).filter(Boolean).slice(0, 3)) { const p = await media(u); if (p) pics.push(p); else console.log('a picture was left out (not shared, or not a picture)'); }
    n['画像・動画'] = pics;
    list.push(n);
  }
  keepPast(list);
  const text = JSON.stringify(list, null, 1) + '\n';
  fs.writeFileSync(path.join(out, 'news.json'), text);
  for (const f of fs.readdirSync(out)) if (f !== 'news.json' && f !== 'past.json' && !text.includes(f)) fs.rmSync(path.join(out, f)); // pictures no longer used
  console.log(`${list.length} notice(s) copied`);
  return list;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!process.env.NEWS_SHEET) console.log('NEWS_SHEET is not set: nothing to do');
  else sync(process.env.NEWS_SHEET).catch(e => { console.error(e.message); process.exitCode = 1; });
}
