// Copies the shared head, header and footer from _partials/ into every page that has the markers:
//   <!-- @head --> … <!-- /@head -->,  <!-- @header --> … <!-- /@header -->,  <!-- @footer --> … <!-- /@footer -->
// and marks the current menu item with aria-current. Run after editing a partial:  node scripts/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { missing } from './fonts.mjs';
import { newsHtml } from './news.mjs';
import { applyCompany } from './company.mjs';
import { buildPosts } from './posts.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const read = n => fs.readFileSync(path.join(root, '_partials', n + '.html'), 'utf8').trim();
const readLang = (n, en) => en && fs.existsSync(path.join(root, '_partials', n + '.en.html')) ? read(n + '.en') : read(n);
const SITE = 'https://abby-inc.com';
// company details first (_partials/company.json), so the partials copied below already carry them
{
  let result;
  try { result = applyCompany(root); } catch (e) { console.error(e.message + '\nNothing was changed.'); process.exit(1); }
  const { changedFiles, places } = result;
  if (changedFiles) console.log(`company details: ${Object.entries(places).map(([k, n]) => `${k} ${n}`).join(', ') || 'opening hours'} (${changedFiles} file(s))`);
}
// news and blog pages (_partials/posts.json), made before the shared parts are filled in below
let postUrls = [];
try { const r = buildPosts(root); postUrls = r.urls; if (r.written) console.log(`news and blog: ${r.written} page(s) written`); } catch (e) { console.error(e.message + '\nNothing else was changed.'); process.exit(1); }
const links = JSON.parse(fs.readFileSync(path.join(root, '_partials', 'links.json'), 'utf8'));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const related = [links.b2b, ...links.sites].filter(l => l && l.url);
const relatedHtml = en => related.length
  ? `<div>
          <h2>${en ? 'Group' : 'グループ'}</h2>
          <ul>
${related.map(l => `            <li><a href="${esc(l.url)}" rel="noopener">${l.about ? `<span>${esc(en && l.label_en || l.label)}<small>${esc(en && l.about_en || l.about)}</small></span>` : esc(en && l.label_en || l.label)}</a></li>`).join('\n')}
          </ul>
        </div>`
  : '';
const b2bStep = en => links.b2b && links.b2b.url
  ? `<a class="link" href="${esc(links.b2b.url)}" rel="noopener">${esc(en && links.b2b.step_en || links.b2b.step)}</a>`
  : '';
const partsFor = en => ({ head: read('head'), header: readLang('header', en), footer: readLang('footer', en).replace('<!-- @related -->', relatedHtml(en)), b2bstep: b2bStep(en), news: newsHtml(root, en, 'news'), events: newsHtml(root, en, 'events') });
const parts = { ja: partsFor(false), en: partsFor(true) };
const exists = url => fs.existsSync(path.join(root, url.replace(/^\//, ''), 'index.html'));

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
  if (!html.includes('<!-- @header -->') && !html.includes('<!-- @head -->')) continue; // the catalogue has its own header
  const has = name => html.includes(`<!-- @${name} -->`);
  const url = '/' + path.relative(root, file).replace(/\\/g, '/').replace(/index\.html$/, '');
  const en = url.startsWith('/en/');
  const seg = url.split('/').filter(Boolean);
  const section = en ? (seg[1] ? `/en/${seg[1]}/` : '/en/') : (seg[0] ? `/${seg[0]}/` : '/');
  const jaUrl = en ? url.replace(/^\/en/, '') || '/' : url;
  const enUrl = en ? url : '/en' + url;
  const both = exists(jaUrl) && exists(enUrl);
  // a Japanese-only article switches to the English news list
  const alt = en ? (exists(jaUrl) ? jaUrl : '/') : (exists(enUrl) ? enUrl : jaUrl.startsWith('/news/') && exists('/en/news/') ? '/en/news/' : '/en/');
  const hreflang = both ? `
<link rel="alternate" hreflang="ja" href="${SITE}${jaUrl}">
<link rel="alternate" hreflang="en" href="${SITE}${enUrl}">
<link rel="alternate" hreflang="x-default" href="${SITE}${enUrl}">` : '';
  for (const [name, body0] of Object.entries(parts[en ? 'en' : 'ja'])) {
    let body = body0;
    // the catalogue (it has no shared header) keeps its own look: without improve.css
    if (name === 'head' && !has('header')) body = body.replace(/\n<link[^>]*improve\.css[^>]*>/, '').replace('content="#FFFFFF"', 'content="#F8F6F1"');
    if (name === 'head') body += hreflang;
    if (name === 'header') body = body.replace(/\{\{alt\}\}/g, alt);
    if (!has(name)) continue;
    let out = body;
    if (name === 'header') {
      out = out.replace(/<a href="([^"]+)">/g, (m, href) => href === section && href !== '/' && href !== '/en/' ? `<a href="${href}" aria-current="page">` : m);
    }
    // phone contact bar: wholesale pages lead to their own enquiry, every other page to the selling enquiry
    if (name === 'footer') out = out.replace('<!-- cta -->', /^\/(wholesale|stock)\//.test(jaUrl)
      ? `<a class="callbar__cta" href="${en ? '/en' : ''}/contact/?type=wholesale">${en ? 'Buying enquiry' : '販売のご相談'}</a>`
      : `<a class="callbar__cta" href="${en ? '/en' : ''}/contact/?type=kaitori">${en ? 'Sell to us' : '買取のご相談'}</a>`);
    const re = new RegExp(`<!-- @${name} -->[\\s\\S]*?<!-- /@${name} -->`);
    html = html.replace(re, () => out ? `<!-- @${name} -->\n${out}\n<!-- /@${name} -->` : `<!-- @${name} --><!-- /@${name} -->`);
  }
  // pages that load the stock script early use the same version number as the stylesheet
  html = html.replace(/(showcase\.js\?v=)\w+/g, '$1' + (read('head').match(/site\.css\?v=(\w+)/) || [])[1]);
  fs.writeFileSync(file, html);
  changed++;
}
console.log(`updated ${changed} page(s)`);

// image sitemap: list every product photo and the cat under the page that shows it (rebuilt on each run)
{
  const smPath = path.join(root, 'sitemap.xml');
  let sm = fs.readFileSync(smPath, 'utf8');
  if (!sm.includes('xmlns:image=')) sm = sm.replace('<urlset ', '<urlset xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" ');
  sm = sm.replace(/\n    <image:image>.*?<\/image:image>/g, '');
  // news pages: add new ones, drop removed ones
  sm = sm.replace(/\n  <url><loc>https:\/\/abby-inc\.com((?:\/en)?\/news\/[^<]*)<\/loc>[^\n]*/g, (m, u) => postUrls.includes(u) ? m : '');
  for (const u of postUrls) if (!sm.includes(`<loc>${SITE}${u}</loc>`)) sm = sm.replace('</urlset>', `  <url><loc>${SITE}${u}</loc></url>\n</urlset>`);
  // images go after <lastmod>, as the sitemap schema requires
  // lastmod: the day the page, the shared CSS or the partials last changed in git; today if there are unsaved changes
  const today = new Date().toISOString().slice(0, 10);
  const changedOn = rel => {
    try {
      if (execFileSync('git', ['status', '--porcelain', '--', rel], { cwd: root }).toString().trim()) return today;
      return execFileSync('git', ['log', '-1', '--format=%cs', '--', rel], { cwd: root }).toString().trim() || today;
    } catch (e) { return today; }
  };
  const latest = (...d) => d.filter(Boolean).sort().pop();
  const shared = latest(changedOn('assets/css/site.css'), changedOn('_partials'));
  sm = sm.replace(/<url><loc>https:\/\/abby-inc\.com(\/[^<]*)<\/loc>(?:<lastmod>[^<]*<\/lastmod>)?/g, (m, url) => {
    const rel = path.posix.join(url.replace(/^\//, ''), 'index.html');
    const file = path.join(root, rel);
    if (!fs.existsSync(file)) return m;
    m = `<url><loc>${SITE}${url}</loc><lastmod>${latest(changedOn(rel), shared)}</lastmod>`;
    const html = fs.readFileSync(file, 'utf8');
    const srcs = [...new Set([...html.matchAll(/<img[^>]*src="(\/assets\/img\/(?:(?:products|photos|posts)\/[^"]+|brand\/cat-large\.webp))"/g)].map(x => x[1]))];
    return m + srcs.map(s => `\n    <image:image><image:loc>${SITE}${s}</image:loc></image:image>`).join('');
  });
  fs.writeFileSync(smPath, sm);
}

// characters the small fonts in assets/fonts/ do not have yet
const gap = missing();
if (gap.text || gap.display) console.log('FONTS: run "node scripts/fonts.mjs" to add', gap.text, gap.display);
