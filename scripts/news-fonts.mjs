// Extra font files for words typed into the news sheet. One file holds about 300 characters and a visitor only
// downloads the files a notice needs. Run once:  node scripts/news-fonts.mjs   (needs internet; Google Fonts, OFL licence)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const have = JSON.parse(fs.readFileSync(path.join(root, 'scripts/font-chars.json'), 'utf8'));
// kana, punctuation and the 2,965 everyday kanji (JIS level 1)
const all = new Set();
const dec = new TextDecoder('euc-jp');
for (const [from, to] of [[1, 1], [4, 5], [16, 47]]) for (let k = from; k <= to; k++) for (let t = 1; t <= 94; t++) { const c = dec.decode(Uint8Array.of(0xA0 + k, 0xA0 + t)); if ([...c].length === 1 && c !== '�' && c.trim()) all.add(c); }
const UA = { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36' } };
const dir = path.join(root, 'assets/fonts/news');
fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
let css = '/* made by scripts/news-fonts.mjs */\n';
for (const [name, family, q, weight, known] of [['mincho', 'Zen Old Mincho', 'Zen+Old+Mincho', '400', have.display], ['gothic', 'Zen Kaku Gothic New', 'Zen+Kaku+Gothic+New', '400 500', have.text]]) {
  const rest = [...all].filter(c => !known.includes(c));
  for (let i = 0, n = 1; i < rest.length; i += 300, n++) {
    const part = rest.slice(i, i + 300);
    const r = await fetch(`https://fonts.googleapis.com/css2?family=${q}&text=${encodeURIComponent(part.join(''))}`, UA);
    const u = [...(await r.text()).matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)].map(m => m[1]);
    if (!r.ok || new Set(u).size !== 1) throw new Error(`${family} ${n}: ${r.status}`);
    const data = Buffer.from(await (await fetch(u[0], UA)).arrayBuffer());
    if (data.toString('latin1', 0, 4) !== 'wOF2') throw new Error('not a woff2 file');
    fs.writeFileSync(path.join(dir, `${name}-${n}.woff2`), data);
    css += `@font-face{font-family:"${family}";src:url("/assets/fonts/news/${name}-${n}.woff2") format("woff2");font-weight:${weight};font-style:normal;font-display:swap;unicode-range:${part.map(c => 'U+' + c.codePointAt(0).toString(16)).join(',')}}\n`;
  }
}
fs.writeFileSync(path.join(root, 'assets/css/news-fonts.css'), css);
console.log(fs.readdirSync(dir).length, 'files');
