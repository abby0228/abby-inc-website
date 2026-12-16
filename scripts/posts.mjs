// Makes the お知らせ・ブログ pages from _partials/posts.json: /news/ (the list) and /news/<slug>/ (one post),
// and the same under /en/ for posts with English texts. Used by build.mjs before it fills in head, header and footer.
import fs from 'node:fs';
import path from 'node:path';

const SITE = 'https://abby-inc.com';
const MARK = '<!-- made by scripts/posts.mjs from _partials/posts.json -->';
export const KINDS = { 'お知らせ': 'News', 'メディア掲載': 'Press', 'イベント': 'Event', 'オークション': 'Auction', 'ブログ': 'Blog' };
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

// a file name in assets/img/posts/ (posts typed in _partials/posts.json) or a full address (posts from the sheet)
const at = src => src.startsWith('/') ? src : '/assets/img/posts/' + src;

export function loadPosts(root) {
  const { posts: typed } = JSON.parse(fs.readFileSync(path.join(root, '_partials', 'posts.json'), 'utf8'));
  const sheetFile = path.join(root, 'assets', 'posts', 'posts.json');
  const sheet = fs.existsSync(sheetFile) ? JSON.parse(fs.readFileSync(sheetFile, 'utf8')).posts : [];
  const posts = [...typed, ...sheet];
  const seen = new Set();
  for (const p of posts) {
    const where = p.title || p.slug || '(a post)';
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug || '')) throw new Error(`posts.json: slug must be short English words with hyphens in: ${where}`);
    if (seen.has(p.slug)) throw new Error(`posts.json: the slug ${p.slug} is used twice`); seen.add(p.slug);
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(p.date || '');
    if (!m || new Date(p.date + 'T00:00:00Z').toISOString().slice(0, 10) !== p.date) throw new Error(`posts.json: "${p.date}" is not a real date (write 2026-12-31) in: ${where}`);
    if (!KINDS[p.kind]) throw new Error(`posts.json: kind must be one of ${Object.keys(KINDS).join(', ')} in: ${where}`);
    if (!p.title || !Array.isArray(p.text) || !p.text.length) throw new Error(`posts.json: title and text are needed in: ${where}`);
    if (p.link && !/^https:\/\/[^\s"<>]+$/.test(p.link)) throw new Error(`posts.json: the link must start with https:// in: ${where}`);
    for (const f of p.photos || []) {
      if (!f.src || !f.alt) throw new Error(`posts.json: every photo needs src and alt in: ${where}`);
      if (!fs.existsSync(path.join(root, at(f.src)))) throw new Error(`posts.json: ${at(f.src)} is missing (${where})`);
    }
    for (const v of p.videos || []) {
      if (!/\.mp4$/.test(v.src || '') || !v.poster || !v.label) throw new Error(`posts.json: every video needs an .mp4 src, a poster and a label in: ${where}`);
      for (const x of [v.src, v.poster]) if (!fs.existsSync(path.join(root, at(x)))) throw new Error(`posts.json: ${at(x)} is missing (${where})`);
    }
  }
  return posts.filter(p => p.show !== false).sort((a, b) => b.date.localeCompare(a.date));
}

const dateText = (s, en) => { const [y, m, d] = s.split('-').map(Number); return en ? `${d} ${MON[m - 1]} ${y}` : `${y}年${m}月${d}日`; };
const t = (p, k, en) => en ? p[k + '_en'] : p[k];

function page({ en, url, title, desc, image, ld, body }) {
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
${ld.map(x => `<script type="application/ld+json">\n${JSON.stringify(x)}\n</script>`).join('\n')}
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

const crumbs = (en, list) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: list.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + url })) });

function listPage(posts, en) {
  const pre = en ? '/en' : '', url = pre + '/news/';
  const name = en ? 'News' : 'お知らせ・ブログ';
  const items = posts.map(p => {
    const pic = (p.photos || []).map(f => at(f.small || f.src))[0] || (p.videos || []).map(v => at(v.poster))[0];
    return `      <li class="posts__item">
        <a href="${pre}/news/${p.slug}/">
          <p class="posts__meta"><time datetime="${p.date}">${dateText(p.date, en)}</time><span>${esc(en ? KINDS[p.kind] : p.kind)}</span></p>
          <h2>${esc(t(p, 'title', en))}</h2>
          <p class="posts__lead">${esc(t(p, 'lead', en) || t(p, 'text', en)[0])}</p>
        </a>${pic ? `\n        <img src="${pic}" alt="" width="240" height="240" loading="lazy" decoding="async">` : ''}
      </li>`;
  }).join('\n');
  return page({
    en, url,
    title: en ? 'News｜abby Inc.' : 'お知らせ・ブログ｜株式会社abby',
    desc: en ? 'News from abby Inc.: events, auctions and press.' : '株式会社abbyのお知らせ。イベント、オークション、メディア掲載などをお伝えします。',
    ld: [crumbs(en, [[en ? 'Home' : 'トップ', pre + '/'], [name, url]])],
    body: `  <div class="wrap">
    <div class="co-band co-band--plain">
      <div class="co-band__text">
        <h1 class="co-band__title">${name}</h1>
      </div>
    </div>
    <ul class="posts__list">
${items}
    </ul>
  </div>`
  });
}

function postPage(p, en) {
  const pre = en ? '/en' : '', url = `${pre}/news/${p.slug}/`, title = t(p, 'title', en);
  const photos = p.photos || [], videos = p.videos || [];
  const ld = [
    { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: title, datePublished: p.date, inLanguage: en ? 'en' : 'ja', url: SITE + url, mainEntityOfPage: SITE + url,
      ...(photos.length && { image: photos.map(f => SITE + at(f.src)) }), author: { '@id': `${SITE}/#organization` }, publisher: { '@id': `${SITE}/#organization` } },
    crumbs(en, [[en ? 'Home' : 'トップ', pre + '/'], [en ? 'News' : 'お知らせ・ブログ', pre + '/news/'], [title, url]])
  ];
  const link = p.link ? `\n      <p><a class="link" href="${esc(p.link)}" rel="noopener">${esc(t(p, 'link_text', en) || (en ? 'See details' : '詳しく見る'))}</a></p>` : '';
  const films = videos.length ? `\n    <div class="post__photos post__videos">
${videos.map(v => `      <figure><video src="${at(v.src)}" poster="${at(v.poster)}" muted loop playsinline controls preload="none" data-loop controlslist="nodownload" disablepictureinpicture aria-label="${esc(en && v.label_en || v.label)}"></video></figure>`).join('\n')}
    </div>` : '';
  const gallery = photos.length ? `\n    <div class="post__photos${photos.length === 1 ? ' post__photos--one' : ''}">
${photos.map((f, i) => `      <figure><img src="${at(f.src)}" alt="${esc(en && f.alt_en || f.alt)}"${i ? ' loading="lazy"' : ''} decoding="async"></figure>`).join('\n')}
    </div>` : '';
  return page({
    en, url, title: `${title}｜${en ? 'abby Inc.' : '株式会社abby'}`, desc: (t(p, 'lead', en) || t(p, 'text', en)[0]).slice(0, 120),
    image: photos[0] ? at(photos[0].src) : videos[0] && at(videos[0].poster), ld,
    body: `  <article class="wrap post">
    <p class="post__back"><a href="${pre}/news/">${en ? 'All news' : 'お知らせ・ブログ一覧'}</a></p>
    <header class="post__head">
      <p class="posts__meta"><time datetime="${p.date}">${dateText(p.date, en)}</time><span>${esc(en ? KINDS[p.kind] : p.kind)}</span></p>
      <h1>${esc(title)}</h1>
    </header>
    <div class="post__body">
${t(p, 'text', en).map(s => `      <p>${esc(s)}</p>`).join('\n')}${link}
    </div>${films}${gallery}
    <p class="post__back post__back--end"><a href="${pre}/news/">${en ? 'All news' : 'お知らせ・ブログ一覧'}</a></p>
  </article>`
  });
}

// writes the pages; returns the list of page addresses (for the sitemap)
export function buildPosts(root) {
  const posts = loadPosts(root);
  const want = new Map();
  for (const en of [false, true]) {
    const ps = en ? posts.filter(p => p.title_en && p.text_en && p.text_en.length) : posts;
    if (!ps.length) continue;
    const pre = en ? 'en/' : '';
    want.set(`${pre}news/index.html`, listPage(ps, en));
    for (const p of ps) want.set(`${pre}news/${p.slug}/index.html`, postPage(p, en));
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
