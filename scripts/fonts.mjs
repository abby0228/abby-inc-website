// Makes the small web fonts in assets/fonts/ that hold only the characters this site uses.
// The news and blog pages (news/) are left out: they load assets/css/news-fonts.css, which has every everyday character.
// Run it when build.mjs says characters are missing:  node scripts/fonts.mjs   (needs internet; fonts come from Google Fonts, OFL licence)
//   --check  only lists missing characters, downloads nothing
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIST = path.join(root, 'scripts', 'font-chars.json');
const rd = f => fs.readFileSync(path.join(root, f), 'utf8');

function pages(dir = root) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    if (/^[._]/.test(e.name) || ['node_modules', 'scripts', 'assets', 'news'].includes(e.name)) return [];
    const p = path.join(dir, e.name);
    return e.isDirectory() ? pages(p) : e.name.endsWith('.html') ? [p] : [];
  });
}
const decode = s => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&copy;/g, '©').replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(+n));
const plain = h => decode(h.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' '));
const add = (set, s) => { for (const c of s) if (c > ' ' && c !== '\u3000' && c !== '\ufeff') set.add(c); };
const sorted = set => [...set].sort().join('');

// characters in the pages now: everything for the text font, headings and display classes for the Mincho font
export function used() {
  const css = rd('assets/css/site.css');
  const classes = new Set();
  for (const m of css.matchAll(/([^{}]+)\{[^}]*(?:--f-display|Young Serif)[^}]*\}/g)) for (const c of m[1].matchAll(/\.([\w-]+)/g)) classes.add(c[1]);
  for (const c of ['js', 'num', 'btn', 'wrap']) classes.delete(c);
  const text = new Set(), display = new Set(), main = new Set(), en = new Set();
  for (const f of pages()) {
    // the homepage's latest articles load assets/css/news-fonts.css, like the news pages
    const h = fs.readFileSync(f, 'utf8').replace(/<ul class="pcards pcards--home">[\s\S]*?<\/ul>/g, '');
    add(text, plain(h));
    if (/[\\/]en[\\/]/.test(f.slice(root.length))) add(en, plain(h));
    if (!/privacy|tokusho|404|inquiry/.test(f)) add(main, plain(h));
    for (const m of h.matchAll(/(?:placeholder|aria-label|value)="([^"]*)"/g)) add(text, decode(m[1]));
    for (const m of h.matchAll(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/g)) add(display, plain(m[2]));
    for (const m of h.matchAll(/<(\w+)[^>]*class="([^"]*)"[^>]*>([\s\S]*?)<\/\1>/g)) if (m[2].split(/\s+/).some(c => classes.has(c)) && m[3].length < 400) add(display, plain(m[3]));
  }
  for (const m of css.matchAll(/content:\s*"([^"]+)"/g)) { add(text, m[1]); add(en, m[1]); } // arrows drawn by the stylesheet
  for (const f of ['assets/js/site.js', 'assets/js/showcase.js']) add(text, rd(f));
  return { text, display, main, en };
}
export function missing() {
  if (!fs.existsSync(LIST)) return { text: '', display: '' };
  const have = JSON.parse(fs.readFileSync(LIST, 'utf8')), now = used();
  const gap = k => [...now[k]].filter(c => !have[k].includes(c) && !have.none.includes(c)).join('');
  return { text: gap('text'), display: gap('display') };
}

const UA = { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36' } };

// names of pieces in the store, so live stock tiles use the same font
async function stockNames() {
  const js = rd('assets/js/showcase.js');
  const shop = js.match(/SHOP = '([^']+)'/)[1], token = js.match(/TOKEN = '([^']+)'/)[1];
  let out = '', after = null;
  for (let i = 0; i < 40; i++) {
    const query = 'query($a:String) @inContext(country: JP, language: JA) { products(first:250, after:$a) { pageInfo { hasNextPage endCursor } nodes { title } } }';
    const r = await fetch(`https://${shop}/api/2025-01/graphql.json`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Shopify-Storefront-Access-Token': token }, body: JSON.stringify({ query, variables: { a: after } }) });
    const p = (await r.json()).data?.products;
    if (!p) break;
    out += p.nodes.map(n => n.title).join('');
    if (!p.pageInfo.hasNextPage) break;
    after = p.pageInfo.endCursor;
  }
  return out;
}

async function font(file, family, chars) {
  const url = `https://fonts.googleapis.com/css2?family=${family}&text=${encodeURIComponent(chars)}&display=swap`;
  const res = await fetch(url, UA);
  const css = await res.text();
  const files = [...new Set([...css.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)].map(m => m[1]))];
  if (!res.ok || files.length !== 1) throw new Error(`${family}: expected one file, got ${files.length} (${res.status})`);
  const data = Buffer.from(await (await fetch(files[0], UA)).arrayBuffer());
  if (data.toString('latin1', 0, 4) !== 'wOF2') throw new Error(`${family}: not a woff2 file`);
  fs.mkdirSync(path.join(root, 'assets/fonts'), { recursive: true });
  fs.writeFileSync(path.join(root, 'assets/fonts', file), data);
  console.log(file, [...chars].length, 'characters', Math.round(data.length / 1024) + ' KB');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--check')) { console.log(missing()); process.exit(); }
  const { text, display, main, en } = used();
  for (const c of ' \u00a0\u3000') main.add(c);
  for (let c = 0x21; c < 0x7f; c++) { main.add(String.fromCharCode(c)); }
  for (let c = 0x3041; c <= 0x3096; c++) main.add(String.fromCharCode(c));
  for (let c = 0x30a1; c <= 0x30fc; c++) main.add(String.fromCharCode(c));
  add(text, (await stockNames()).normalize('NFKC'));
  add(text, '，．：；！？（）「」『』【】〜～・…—–’“”éèêëÉÈàçöü×¥￥');
  const latin = ' ' + [...new Set([...display, ...text])].filter(c => c > ' ' && c !== '\u00a0' && c < '\u0250' || '–—’‘“”·•'.includes(c)).sort().join('');
  for (let c = 0x21; c < 0x7f; c++) display.add(String.fromCharCode(c)); // brand names and figures
  add(display, 'éèêëàçöü’–、。・ー');
  const mincho = sorted(display);
  // text font in three files: the English pages' characters, everyday Japanese, and the rest (legal pages, stock names).
  // A browser loads only the files a page needs.
  for (const c of main) text.add(c);
  for (const c of main) if (c < '\u0250' || c === '\u3000') en.add(c);
  for (const c of en) main.delete(c);
  for (const c of en) text.add(c);
  const rest = new Set([...text].filter(c => !main.has(c) && !en.has(c)));
  const G = 'Zen+Kaku+Gothic+New:wght@';
  await font('zen-gothic-latin.woff2', G + 400, sorted(en));
  await font('zen-gothic.woff2', G + 400, sorted(main));
  await font('zen-gothic-more.woff2', G + 400, sorted(rest));
  await font('zen-gothic-medium-latin.woff2', G + 500, sorted(en));
  await font('zen-gothic-medium.woff2', G + 500, sorted(main));
  await font('zen-mincho.woff2', 'Zen+Old+Mincho:wght@400', mincho);
  await font('young-serif.woff2', 'Young+Serif', latin);
  const range = set => [...set].map(c => c.codePointAt(0)).sort((a, b) => a - b).reduce((o, n) => { const l = o[o.length - 1]; if (l && l[1] === n - 1) l[1] = n; else o.push([n, n]); return o; }, []).map(([a, b]) => 'U+' + a.toString(16) + (b > a ? '-' + b.toString(16) : '')).join(',');
  const hash = f => createHash('sha1').update(fs.readFileSync(path.join(root, 'assets/fonts', f))).digest('hex').slice(0, 8);
  const face = (family, file, weight, set) => `@font-face{font-family:"${family}";src:url("/assets/fonts/${file}?${hash(file)}") format("woff2");font-weight:${weight};font-style:normal;font-display:swap;unicode-range:${range(set)}}\n`;
  const Z = 'Zen Kaku Gothic New';
  const css = '/* @fonts: written by scripts/fonts.mjs */\n' + face('Young Serif', 'young-serif.woff2', 400, latin) + face('Zen Old Mincho', 'zen-mincho.woff2', 400, mincho) +
    face(Z, 'zen-gothic-latin.woff2', 400, en) + face(Z, 'zen-gothic.woff2', 400, main) + face(Z, 'zen-gothic-more.woff2', '400 500', rest) +
    face(Z, 'zen-gothic-medium-latin.woff2', 500, en) + face(Z, 'zen-gothic-medium.woff2', 500, main) + '/* /@fonts */\n';
  const cssFile = path.join(root, 'assets/css/site.css');
  fs.writeFileSync(cssFile, css + fs.readFileSync(cssFile, 'utf8').replace(/\r\n/g, '\n').replace(/\/\* @fonts[\s\S]*?\/\* \/@fonts \*\/\n/, ''));
  fs.writeFileSync(LIST, JSON.stringify({ text: sorted(text), display: mincho, none: '' }, null, 1) + '\n');
}
