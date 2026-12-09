// Refresh the public figures (items handled, brands, jewellery share) from the sales ledger CSV.
//
//   node scripts/update-figures.mjs "C:/Users/robin/Downloads/会社管理 売上YYYYMMDD.csv"
//
// Reads ONLY three columns: 管理番号 (to count rows), 商品分類 and ﾌﾞﾗﾝﾄﾞ.
// Prices, costs, suppliers, buyers and dates are never read or written.
// Every element marked data-figure="…" on the Japanese and English pages (and in the
// English translation sources under ../tool/en) is updated, so the next translate run keeps the numbers.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const csv = process.argv[2];
if (!csv) { console.error('Give the path to the sales CSV.'); process.exit(1); }

// Names in the brand column that are not brands (gemstones, "other", unbranded metal and so on).
// Anything starting with a Latin letter or digit counts as a brand unless listed in NOT_BRANDS.
const JP_BRANDS = ['ポーラ', 'モニッケンダム', '和光', 'エステール', 'ブランパン', 'グランドセイコー', '森英恵', '池田啓子', '梶光夫', '石川暢子', '田村俊一', '水野薫子', '福原佐智'];
const NOT_BRANDS = ['', 'agate', 'LINE', 'Queen', 'CHAR'];

const text = new TextDecoder('utf-8').decode(fs.readFileSync(csv));
const rows = text.split(/\r?\n/).slice(1).map(l => l.split(',')).filter(c => (c[0] || '').trim());
const brands = new Set();
let jewellery = 0;
for (const c of rows) {
  const type = (c[1] || '').trim();
  const brand = (c[2] || '').trim().normalize('NFKC');
  if (type === '宝石') jewellery++;
  if (!NOT_BRANDS.includes(brand) && (JP_BRANDS.includes(brand) || /^[A-Za-z0-9]/.test(brand))) brands.add(brand);
}
const items = rows.length;
const values = {
  items: items.toLocaleString('en-US'),
  'items-floor': (Math.floor(items / 1000) * 1000).toLocaleString('en-US'),
  brands: String(brands.size),
  'jewellery-share': String(Math.round(jewellery / items * 100)),
};
const counts = { items, brands: brands.size };

function files(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    if (e.name.startsWith('.') || e.name === 'node_modules' || e.name === 'assets') return [];
    const p = path.join(dir, e.name);
    return e.isDirectory() ? files(p) : /\.(html|mjs)$/.test(e.name) ? [p] : [];
  });
}
const targets = [...files(root).filter(f => f.endsWith('.html')), ...files(path.join(root, '..', 'tool', 'en'))];

let changed = 0;
for (const f of targets) {
  const before = fs.readFileSync(f, 'utf8');
  // only a number directly after the tag is replaced, so translation pairs that end at the tag stay intact
  let s = before.replace(/(<[^>]*data-figure="([a-z-]+)"[^>]*>)\d[\d,]*/g, (m, tag, key) => {
    if (!(key in values)) return m;
    if (key in counts) tag = tag.replace(/data-count="\d+"/, `data-count="${counts[key]}"`);
    return tag + values[key];
  });
  if (s !== before) { fs.writeFileSync(f, s); changed++; }
}
console.log(`items ${values.items}, brands ${values.brands}, jewellery ${values['jewellery-share']}% — updated ${changed} file(s)`);
