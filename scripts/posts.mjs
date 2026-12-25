// Makes the お知らせ・ニュース pages from _partials/posts.json and the sheet tab 記事 (assets/posts/posts.json):
// /news/ (the archive) and /news/<slug>/ (one article), and the same under /en/ for articles with English texts.
// Also gives the homepage its three latest articles (latestHtml). Used by build.mjs before it fills in head, header and footer.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const SITE = 'https://abby-inc.com';
const MARK = '<!-- made by scripts/posts.mjs from _partials/posts.json -->';
// [address word, Japanese, English]. The order is the order of the filter buttons.
export const CATS = [
  ['company', '会社情報', 'Company'],
  ['business', '事業活動', 'Business'],
  ['auction', 'オークション', 'Auction'],
  ['media', 'メディア掲載', 'Press'],
  ['event', 'イベント', 'Events'],
  ['industry', '業界情報', 'Industry']
];
export const KINDS = Object.fromEntries(CATS.map(([, ja, en]) => [ja, en]));
const SLUG = Object.fromEntries(CATS.map(([s, ja]) => [ja, s]));
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
export const MODAL = '/assets/js/news-modal.js?v=m3'; // articles open over the list (archive and homepage)
const PER_PAGE = 12; // the archive shows this many, then もっと見る

// a file name in assets/img/posts/ (articles typed in _partials/posts.json) or a full address (articles from the sheet)
const at = src => src.startsWith('/') ? src : '/assets/img/posts/' + src;
// the address a page uses: a site photo gets ?v= and a short code of its content, so a replaced photo is not taken from an old cache
const photoUrl = src => { const p = at(src); if (!p.startsWith('/assets/img/posts/')) return p; const file = path.join(fileURLToPath(new URL('..', import.meta.url)), p); return fs.existsSync(file) ? p + '?v=' + crypto.createHash('sha1').update(fs.readFileSync(file)).digest('hex').slice(0, 8) : p; };

// width and height of a JPEG, so the page keeps the room before the picture has loaded
function sizeOf(src) {
  const file = path.join(fileURLToPath(new URL('..', import.meta.url)), at(src));
  if (!/\.jpe?g$/i.test(src) || !fs.existsSync(file)) return '';
  const b = fs.readFileSync(file);
  for (let i = 2; i + 9 < b.length && b[i] === 0xff; i += 2 + b.readUInt16BE(i + 2)) if (b[i + 1] >= 0xc0 && b[i + 1] <= 0xc3) return ` width="${b.readUInt16BE(i + 7)}" height="${b.readUInt16BE(i + 5)}"`;
  return '';
}

// today in Japan. An article dated later waits until then (POSTS_TODAY=2027-01-01 to test).
const today = () => process.env.POSTS_TODAY || new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);

// one or more link buttons: links [{url, text, text_en}], or the older link / link_text / link_text_en
const linksOf = p => p.links || (p.link ? [{ url: p.link, text: p.link_text, text_en: p.link_text_en }] : []);

export function loadPosts(root, { all = false } = {}) {
  const { posts: typed } = JSON.parse(fs.readFileSync(path.join(root, '_partials', 'posts.json'), 'utf8'));
  const sheetFile = path.join(root, 'assets', 'posts', 'posts.json');
  const sheet = fs.existsSync(sheetFile) ? JSON.parse(fs.readFileSync(sheetFile, 'utf8')).posts : [];
  // a sheet row with the same page name replaces the article typed here (so one can move into the sheet without a gap)
  const posts = [...typed.filter(p => !sheet.some(q => q.slug === p.slug)), ...sheet];
  const seen = new Set();
  for (const p of posts) {
    const where = p.title || p.slug || '(a post)';
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug || '')) throw new Error(`posts.json: slug must be short English words with hyphens in: ${where}`);
    if (seen.has(p.slug)) throw new Error(`posts.json: the slug ${p.slug} is used twice`); seen.add(p.slug);
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(p.date || '');
    if (!m || new Date(p.date + 'T00:00:00Z').toISOString().slice(0, 10) !== p.date) throw new Error(`posts.json: "${p.date}" is not a real date (write 2026-12-31) in: ${where}`);
    if (!KINDS[p.kind]) throw new Error(`posts.json: kind must be one of ${Object.keys(KINDS).join(', ')} in: ${where}`);
    if (!p.title || !Array.isArray(p.text) || !p.text.length) throw new Error(`posts.json: title and text are needed in: ${where}`);
    for (const l of linksOf(p)) if (!/^https:\/\/[^\s"<>]+$/.test(l.url || '')) throw new Error(`posts.json: a link must start with https:// in: ${where}`);
    for (const f of p.photos || []) {
      if (!f.src || !f.alt) throw new Error(`posts.json: every photo needs src and alt in: ${where}`);
      for (const x of [f.src, f.small].filter(Boolean)) if (!fs.existsSync(path.join(root, at(x)))) throw new Error(`posts.json: ${at(x)} is missing (${where})`);
    }
    for (const v of p.videos || []) {
      if (!/\.mp4$/.test(v.src || '') || !v.poster || !v.label) throw new Error(`posts.json: every video needs an .mp4 src, a poster and a label in: ${where}`);
      for (const x of [v.src, v.poster]) if (!fs.existsSync(path.join(root, at(x)))) throw new Error(`posts.json: ${at(x)} is missing (${where})`);
    }
    if (p.cover && !(p.photos || [])[p.cover - 1]) throw new Error(`posts.json: cover ${p.cover} is not one of the photos in: ${where}`);
  }
  const day = today();
  return posts.filter(p => p.show !== false && (all || p.date <= day)).sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
}

const dateText = (s, en) => { const [y, m, d] = s.split('-').map(Number); return en ? `${d} ${MON[m - 1]} ${y}` : `${y}年${m}月${d}日`; };
const t = (p, k, en) => en ? p[k + '_en'] : p[k];
const hasEn = p => p.title_en && p.text_en && p.text_en.length;
const cat = (p, en) => en ? KINDS[p.kind] : p.kind;
const leadOf = (p, en) => t(p, 'lead', en) || plainLines(t(p, 'text', en))[0];
// a line starting with ■ or ## is a small heading inside the text
const HEAD = /^(?:■|##)\s*/;
const plainLines = lines => lines.filter(s => !HEAD.test(s));

// the list picture: the chosen photo (cover, counted from 1), else the first photo, else the first video's poster
function thumbOf(p) {
  const f = (p.photos || [])[(p.cover || 1) - 1];
  if (f) return photoUrl(f.small || f.src);
  const v = (p.videos || [])[0];
  return v ? photoUrl(v.poster) : '';
}

// one article in a list (archive, homepage, related)
function card(p, en, { h = 'h2', search = false } = {}) {
  const pre = en ? '/en' : '', pic = thumbOf(p);
  const q = search ? ` data-q="${esc([t(p, 'title', en), t(p, 'lead', en) || '', ...t(p, 'text', en), cat(p, en)].join(' ').normalize('NFKC').toLowerCase())}"` : '';
  return `<li class="pcard" data-cat="${SLUG[p.kind]}" data-year="${p.date.slice(0, 4)}"${q}>
          <a href="${pre}/news/${p.slug}/">
            <span class="pcard__pic">${pic ? `<img src="${pic}" alt="" width="480" height="360" loading="lazy" decoding="async">` : `<span class="pcard__word" aria-hidden="true">${KINDS[p.kind]}</span>`}</span>
            <span class="pcard__meta"><span class="pcard__cat">${esc(cat(p, en))}</span><time datetime="${p.date}">${dateText(p.date, en)}</time></span>
            <${h} class="pcard__title">${esc(t(p, 'title', en))}</${h}>
            <span class="pcard__lead">${esc(leadOf(p, en))}</span>
          </a>
        </li>`;
}

const crumbsLd = list => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: list.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + url })) });
const crumbsNav = (en, list) => `<nav class="crumbs" aria-label="${en ? 'Breadcrumb' : 'パンくずリスト'}">
      <ol>
${list.map(([name, url], i) => i < list.length - 1 ? `        <li><a href="${url}">${esc(name)}</a></li>` : `        <li><span aria-current="page">${esc(name)}</span></li>`).join('\n')}
      </ol>
    </nav>`;
const NAME = en => en ? 'News' : 'お知らせ・ニュース';
const HOME = en => en ? 'Home' : 'ホーム';

function page({ en, url, title, desc, image, ld, body, script }) {
  const pre = en ? '/en' : '';
  return `<!DOCTYPE html>
<html lang="${en ? 'en' : 'ja'}">
<head>
<meta charset="utf-8">
${MARK}
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${url}">
<meta property="og:type" content="${url === pre + '/news/' ? 'website' : 'article'}">
<meta property="og:site_name" content="${en ? 'abby Inc.' : '株式会社abby'}">
<meta property="og:url" content="${SITE}${url}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${SITE}${image || '/assets/img/brand/og-logo.jpg'}">
<meta property="og:locale" content="${en ? 'en_GB' : 'ja_JP'}">
<meta name="twitter:card" content="summary_large_image">
<!-- @head --><!-- /@head -->
<link rel="stylesheet" href="/assets/css/news-fonts.css">
${ld.map(x => `<script type="application/ld+json">\n${JSON.stringify(x)}\n</script>`).join('\n')}${[].concat(script || []).map(src => `\n<script src="${src}" defer></script>`).join('')}
</head>
<body class="posts">
<!-- @header --><!-- /@header -->

<main id="main">
${body}
</main>

<!-- @footer --><!-- /@footer -->
</body>
</html>
`;
}

function listPage(posts, en) {
  const pre = en ? '/en' : '', url = pre + '/news/';
  const years = [...new Set(posts.map(p => p.date.slice(0, 4)))];
  const cats = CATS.filter(([, ja]) => posts.some(p => p.kind === ja)); // a category without articles gets no button
  const items = years.map(y => `        <li class="pcards__year" data-year="${y}"><h2>${en ? y : y + '年'}</h2></li>\n` +
    posts.filter(p => p.date.startsWith(y)).map(p => '        ' + card(p, en, { h: 'h3', search: true })).join('\n')).join('\n');
  const L = en
    ? { cats: 'Category', all: 'All', year: 'Year', anyYear: 'All years', search: 'Search news', ph: 'Search', none: 'No news matches.', clear: 'Clear', more: 'Show more' }
    : { cats: 'カテゴリー', all: 'すべて', year: '年', anyYear: 'すべての年', search: 'キーワードで検索', ph: 'キーワードで検索', none: '該当するお知らせはありません。', clear: '条件をクリア', more: 'もっと見る' };
  return page({
    en, url,
    title: en ? 'News｜abby Inc.' : 'お知らせ・ニュース｜株式会社abby',
    desc: en ? 'News from abby Inc.: company news, auctions, press and events.' : '株式会社abbyのお知らせ・ニュース。会社情報、事業活動、オークション、メディア掲載、イベントなどをお伝えします。',
    ld: [crumbsLd([[HOME(en), pre + '/'], [NAME(en), url]])],
    script: ['/assets/js/news-archive.js?v=a2', MODAL, '/assets/js/news-past.js?v=p3', '/assets/js/news.js?v=c19'],
    body: `  <div class="wrap archive">
    ${crumbsNav(en, [[HOME(en), pre + '/'], [NAME(en), url]])}
    <header class="archive__head">
      <h1>${NAME(en)}</h1>
      <p>${en ? 'Company news, auctions, press coverage and events from abby Inc.' : '株式会社abbyの会社情報、事業活動、オークション、メディア掲載、イベントなどをお知らせします。'}</p>
    </header>
    <section class="news news--now" aria-labelledby="news-title" data-wait>
      <h2 id="news-title">${en ? 'Current notices' : '現在のお知らせ'}</h2>
      <div class="news__main"></div>
    </section>
    <form class="filters" role="search" aria-label="${L.search}" data-per-page="${PER_PAGE}" hidden>
      <div class="filter filters__cats" role="group" aria-label="${L.cats}">
        <button class="filter__btn" type="button" data-cat="" aria-pressed="true">${L.all}</button>
${cats.map(([s, ja, e]) => `        <button class="filter__btn" type="button" data-cat="${s}" aria-pressed="false">${en ? e : ja}</button>`).join('\n')}
      </div>
      <div class="filters__row">
        <label class="filters__year"><span class="visually-hidden">${L.year}</span><select name="year">
          <option value="">${L.anyYear}</option>
${years.map(y => `          <option value="${y}">${en ? y : y + '年'}</option>`).join('\n')}
        </select></label>
        <label class="filters__search"><span class="visually-hidden">${L.search}</span><input type="search" name="q" placeholder="${L.ph}" enterkeyhint="search" autocomplete="off"></label>
      </div>
      <p class="filters__count" aria-live="polite" data-unit="${en ? ' articles' : '件'}"></p>
    </form>
    <ul class="pcards pcards--archive">
${items}
    </ul>
    <p class="archive__none" hidden>${L.none} <button type="button" class="link">${L.clear}</button></p>
    <p class="archive__more" hidden><button type="button" class="more-btn link">${L.more}</button></p>
    <section class="past-notices" aria-labelledby="past-title" hidden>
      <div class="archive__head">
        <h2 id="past-title">${en ? 'Past notices' : '過去のお知らせ'}</h2>
        <p>${en ? 'Auctions, viewings and other notices that have ended.' : '終了したオークション・下見会などのお知らせです。'}</p>
      </div>
      <details class="past-notices__box">
        <summary class="link">${en ? 'Show past notices' : '過去のお知らせを見る'}<span class="past-notices__count"></span></summary>
        <ul class="past-notices__list"></ul>
      </details>
    </section>
  </div>`
  });
}

// related: same category first, then the nearest dates; at most 3
function related(p, list) {
  const gap = q => Math.abs(new Date(q.date) - new Date(p.date));
  return list.filter(q => q !== p).sort((a, b) => (b.kind === p.kind) - (a.kind === p.kind) || gap(a) - gap(b)).slice(0, 3);
}

function postPage(p, en, list) {
  const pre = en ? '/en' : '', url = `${pre}/news/${p.slug}/`, title = t(p, 'title', en);
  const photos = p.photos || [], videos = p.videos || [], main = photos[0], rest = photos.slice(1).filter(f => !f.after);
  const image = main ? photoUrl(main.src) : videos[0] && photoUrl(videos[0].poster);
  const desc = (t(p, 'seo_desc', en) || leadOf(p, en)).slice(0, 120);
  const i = list.indexOf(p), newer = list[i - 1], older = list[i + 1];
  const ld = [
    { '@context': 'https://schema.org', '@type': p.kind === 'イベント' ? 'Article' : 'NewsArticle', headline: title.slice(0, 110), description: desc,
      datePublished: `${p.date}T09:00:00+09:00`, inLanguage: en ? 'en' : 'ja', url: SITE + url, mainEntityOfPage: SITE + url, articleSection: cat(p, en),
      ...((photos.length || image) && { image: photos.length ? photos.map(f => SITE + photoUrl(f.src)) : [SITE + image] }),
      author: { '@id': `${SITE}/#organization` }, publisher: { '@id': `${SITE}/#organization` } },
    crumbsLd([[HOME(en), pre + '/'], [NAME(en), pre + '/news/'], [title, url]])
  ];
  // a photo with "after": 1 sits inside the text, under paragraph 1, shown whole
  const inline = n => photos.slice(1).filter(f => f.after && Math.min(f.after, t(p, 'text', en).length) === n).map(f => `\n      <figure class="post__inline"><img src="${photoUrl(f.src)}" alt="${esc(en && f.alt_en || f.alt)}"${sizeOf(f.src)} loading="lazy" decoding="async"></figure>`).join('');
  const text = t(p, 'text', en).map(s => HEAD.test(s) ? `      <h2>${esc(s.replace(HEAD, ''))}</h2>` : `      <p>${esc(s)}</p>`).map((h, i) => h + inline(i + 1)).join('\n');
  const links = linksOf(p).map(l => `\n      <p><a class="link" href="${esc(l.url)}" rel="noopener">${esc((en ? l.text_en : l.text) || (en ? 'See details' : '詳しく見る'))}</a></p>`).join('');
  const lead = t(p, 'lead', en) ? `\n      <p class="post__lead">${esc(t(p, 'lead', en))}</p>` : '';
  const hero = main ? `\n    <figure class="post__main"><img src="${photoUrl(main.src)}" alt="${esc(en && main.alt_en || main.alt)}" decoding="async" fetchpriority="high"></figure>` : '';
  const films = videos.length ? `\n    <div class="post__photos post__videos">
${videos.map(v => `      <figure><video src="${photoUrl(v.src)}" poster="${photoUrl(v.poster)}" muted loop playsinline controls preload="none" data-loop controlslist="nodownload" disablepictureinpicture aria-label="${esc(en && v.label_en || v.label)}"></video></figure>`).join('\n')}
    </div>` : '';
  const gallery = rest.length ? `\n    <div class="post__photos${rest.length === 1 ? ' post__photos--one' : ''}">
${rest.map(f => `      <figure><img src="${photoUrl(f.src)}" alt="${esc(en && f.alt_en || f.alt)}" loading="lazy" decoding="async"></figure>`).join('\n')}
    </div>` : '';
  const step = (q, rel, label) => q ? `<a class="post__step post__step--${rel}" href="${pre}/news/${q.slug}/" rel="${rel}"><span>${label}</span><b>${esc(t(q, 'title', en))}</b></a>` : '<span></span>';
  const pager = newer || older ? `\n    <nav class="post__pager" aria-label="${en ? 'More news' : '前後の記事'}">
      ${step(older, 'prev', en ? 'Previous' : '前の記事')}
      ${step(newer, 'next', en ? 'Next' : '次の記事')}
    </nav>` : '';
  const cta = en ? '' : `\n    <section class="post__related" aria-labelledby="cta-title">
      <h2 id="cta-title">ブランドジュエリーの買取・仕入れのご相談</h2>
      <p><a class="link" href="/contact/?type=kaitori">買取のご相談</a></p>
      <p><a class="link" href="/contact/?type=wholesale">仕入れのお問い合わせ</a></p>
    </section>`;
  const rel = related(p, list);
  const more = rel.length ? `\n    <section class="post__related" aria-labelledby="related-title">
      <h2 id="related-title">${en ? 'Related news' : '関連記事'}</h2>
      <ul class="pcards pcards--related">
${rel.map(q => '        ' + card(q, en, { h: 'h3' })).join('\n')}
      </ul>
    </section>` : '';
  return page({
    en, url, title: `${t(p, 'seo_title', en) || title}｜${en ? 'abby Inc.' : '株式会社abby'}`, desc, image, ld,
    body: `  <article class="wrap post">
    ${crumbsNav(en, [[HOME(en), pre + '/'], [NAME(en), pre + '/news/'], [title, url]])}
    <header class="post__head">
      <p class="pcard__meta"><a class="pcard__cat" href="${pre}/news/?cat=${SLUG[p.kind]}">${esc(cat(p, en))}</a><time datetime="${p.date}">${dateText(p.date, en)}</time></p>
      <h1>${esc(title)}</h1>${lead}
    </header>${hero}
    <div class="post__body">
${text}${links}
    </div>${films}${gallery}${cta}${pager}${more}
    <p class="post__back"><a href="${pre}/news/">${en ? 'All news' : 'お知らせ・ニュース一覧へ'}</a></p>
  </article>`
  });
}

// the homepage block: the three latest articles ('' when there are none)
export function latestHtml(root, en) {
  const posts = loadPosts(root).filter(p => !en || hasEn(p)).slice(0, 3);
  if (!posts.length) return '';
  return `<ul class="pcards pcards--home">
        ${posts.map(p => card(p, en, { h: 'h3' })).join('\n        ')}
      </ul>`;
}

// writes the pages; returns the list of page addresses (for the sitemap)
export function buildPosts(root) {
  const posts = loadPosts(root);
  const want = new Map();
  for (const en of [false, true]) {
    const ps = en ? posts.filter(hasEn) : posts;
    if (!ps.length) continue;
    const pre = en ? 'en/' : '';
    want.set(`${pre}news/index.html`, listPage(ps, en));
    for (const p of ps) want.set(`${pre}news/${p.slug}/index.html`, postPage(p, en, ps));
  }
  // take away pages of posts that were removed or hidden (only pages this script made)
  for (const dir of ['news', 'en/news']) {
    const base = path.join(root, dir);
    if (!fs.existsSync(base)) continue;
    for (const e of fs.readdirSync(base, { withFileTypes: true })) {
      const rel = `${dir}/${e.isDirectory() ? e.name + '/' : ''}index.html`;
      const f = path.join(root, rel);
      if (!want.has(rel) && fs.existsSync(f) && fs.readFileSync(f, 'utf8').includes(MARK)) fs.rmSync(e.isDirectory() ? path.join(base, e.name) : f, { recursive: true });
    }
  }
  let written = 0;
  for (const [rel, html] of want) {
    const f = path.join(root, rel);
    // keep what the build filled in last time, so an unchanged post is not rewritten
    const old = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
    const strip = s => s.replace(/<!-- @(\w+) -->[\s\S]*?<!-- \/@\1 -->/g, '<!-- @$1 --><!-- /@$1 -->');
    if (strip(old) === html) continue;
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, html);
    written++;
  }
  return { urls: [...want.keys()].map(rel => '/' + rel.replace(/index\.html$/, '')), written };
}
