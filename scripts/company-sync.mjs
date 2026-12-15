// Copies the sheet tab 会社情報 into _partials/company.json. Then node scripts/build.mjs puts the details on every page.
//   COMPANY_SHEET=<the tab's "Publish to web" CSV link> node scripts/company-sync.mjs
//   COMPANY_CSV_FILE=<a saved copy of that CSV> node scripts/company-sync.mjs      (for testing)
// Runs by itself on GitHub (.github/workflows/news.yml), right after the news.
// The log of that run is public: never print the sheet's address. The values themselves are public on the site.
//
// A row is used only when its value passes the same check as the sheet's 確認 column. A bad, empty or missing row
// keeps the value the site has now, and the log says which one. If the tab cannot be read, has no 項目 / 値 header,
// or more than half the rows are bad, nothing changes at all.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { csv } from './news-sync.mjs';
import { KEYS, checkOne } from './company.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = path.join(root, '_partials', 'company.json');

async function readSheet() {
  if (process.env.COMPANY_CSV_FILE) return fs.readFileSync(process.env.COMPANY_CSV_FILE, 'utf8');
  const sheet = process.env.COMPANY_SHEET;
  if (!/^https:\/\/docs\.google\.com\/spreadsheets\/[^\s"<>]+output=csv/.test(sheet)) throw new Error('COMPANY_SHEET is not a "Publish to web" CSV link');
  let r;
  try { r = await fetch(sheet, { signal: AbortSignal.timeout(60000) }); } catch { throw new Error('the sheet could not be read, trying again next time'); }
  if (!r.ok) throw new Error('the sheet could not be read: ' + r.status);
  return r.text();
}

export function merge(data, rows) {
  const first = row => (row[0] || '').trim();
  const head = rows.slice(0, 6).findIndex(r => first(r).startsWith('項目') && r.some(c => c.trim().startsWith('値')));
  if (head < 0) throw new Error('this is not the 会社情報 tab (no 項目 / 値 header row)');
  const col = rows[head].findIndex(c => c.trim().startsWith('値'));
  const sheet = {};
  for (const r of rows.slice(head + 1)) if (KEYS.includes(first(r))) sheet[first(r)] = (r[col] || '').trim();

  const notes = [], changes = [];
  const next = { ...data, _old: Object.fromEntries(Object.entries(data._old || {}).map(([k, v]) => [k, [...v]])) };
  for (const k of KEYS) {
    if (!(k in sheet)) { notes.push(`${k}: not in the sheet, kept`); continue; }
    const why = checkOne(k, sheet[k]);
    if (why) { notes.push(`${k}: ${why}, kept the current value`); continue; }
    if (sheet[k] === data[k]) continue;
    const old = next._old[k] || [];
    next._old[k] = [...old.filter(o => o !== sheet[k]), ...(old.includes(data[k]) ? [] : [data[k]])];
    next[k] = sheet[k];
    changes.push(k);
  }
  for (const k of Object.keys(next._old)) if (!next._old[k].length) delete next._old[k];
  const bad = notes.length;
  if (bad > KEYS.length / 2) throw new Error(`${bad} of ${KEYS.length} rows are missing or wrong: nothing was changed`);
  return { next, changes, notes };
}

export async function syncCompany() {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const { next, changes, notes } = merge(data, csv(await readSheet()));
  for (const n of notes) console.log('company: ' + n);
  if (!changes.length) { console.log('company: no change'); return []; }
  fs.writeFileSync(file, JSON.stringify(next, null, 1) + '\n');
  console.log('company: changed ' + changes.join(', '));
  return changes;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!process.env.COMPANY_SHEET && !process.env.COMPANY_CSV_FILE) console.log('COMPANY_SHEET is not set: nothing to do');
  else syncCompany().catch(e => { console.error('company: ' + e.message); process.exitCode = 1; });
}
