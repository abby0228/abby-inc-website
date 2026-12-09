// Copies the shared head, header and footer from _partials/ into every page that has the markers:
//   <!-- @head --> … <!-- /@head -->,  <!-- @header --> … <!-- /@header -->,  <!-- @footer --> … <!-- /@footer -->
// and marks the current menu item with aria-current. Run after editing a partial:  node scripts/build.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const read = n => fs.readFileSync(path.join(root, '_partials', n + '.html'), 'utf8').trim();
const links = JSON.parse(fs.readFileSync(path.join(root, '_partials', 'links.json'), 'utf8'));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const related = [links.b2b, ...links.sites].filter(l => l && l.url);
const relatedHtml = related.length
  ? `<div>
          <h2>関連サイト</h2>
          <ul>
${related.map(l => `            <li><a href="${esc(l.url)}" rel="noopener">${esc(l.label)}</a></li>`).join('\n')}
          </ul>
        </div>`
  : '';
const b2bHtml = links.b2b && links.b2b.url
  ? `<p class="b2b-link"><a class="btn btn--light" href="${esc(links.b2b.url)}" rel="noopener">${esc(links.b2b.label)}</a><span>${esc(links.b2b.note)}</span></p>`
  : '';
const parts = { head: read('head'), header: read('header'), footer: read('footer').replace('<!-- @related -->', relatedHtml), b2b: b2bHtml };

function pages(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    if (e.name.startsWith('.') || e.name.startsWith('_') || e.name === 'node_modules' || e.name === 'scripts' || e.name === 'assets') return [];
    const p = path.join(dir, e.name);
    return e.isDirectory() ? pages(p) : e.name.endsWith('.html') ? [p] : [];
  });
}

let changed = 0;
for (const file of pages(root)) {
  let html = fs.readFileSync(file, 'utf8');
  if (!html.includes('<!-- @header -->')) continue;
  const has = name => html.includes(`<!-- @${name} -->`);
  const url = '/' + path.relative(root, file).replace(/\\/g, '/').replace(/index\.html$/, '');
  const section = '/' + (url.split('/')[1] || '') + (url.split('/')[1] ? '/' : '');
  for (const [name, body] of Object.entries(parts)) {
    if (!has(name)) continue;
    let out = body;
    if (name === 'header') {
      out = out.replace(/<a href="([^"]+)">/g, (m, href) => href === section && href !== '/' ? `<a href="${href}" aria-current="page">` : m);
    }
    const re = new RegExp(`<!-- @${name} -->[\\s\\S]*?<!-- /@${name} -->`);
    html = html.replace(re, () => out ? `<!-- @${name} -->\n${out}\n<!-- /@${name} -->` : `<!-- @${name} --><!-- /@${name} -->`);
  }
  fs.writeFileSync(file, html);
  changed++;
}
console.log(`updated ${changed} page(s)`);
