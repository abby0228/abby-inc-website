// Turns _partials/news.json (dated notices) and the three latest articles (scripts/posts.mjs) into the homepage
// お知らせ / News section. Used by build.mjs. assets/js/news.js later swaps the dated list for the sheet's.
import fs from 'node:fs';
import path from 'node:path';
import { latestHtml, MODAL } from './posts.mjs';

const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const WD = { ja: ['日', '月', '火', '水', '木', '金', '土'], en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] };
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function day(s, where) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  const d = m && new Date(Date.UTC(+m[1], m[2] - 1, +m[3]));
  if (!d || d.toISOString().slice(0, 10) !== s) throw new Error(`news.json: "${s}" is not a real date (write it as 2026-12-31) in: ${where}`);
  return { y: +m[1], m: +m[2], d: +m[3], w: d.getUTCDay() };
}

// the moment a notice comes down, Japan time
export const endsAt = n => n.end ? `${n.end}T${n.closes || '23:59'}:00+09:00` : n.until ? `${n.until}T23:59:00+09:00` : '';

function dateText(n, en) {
  const ja = x => `${x.m}月${x.d}日（${WD.ja[x.w]}）`;
  if (!n.start) { const x = day(n.date, n.title); return en ? `${x.d} ${MON[x.m - 1]} ${x.y}` : `${x.y}年${x.m}月${x.d}日`; }
  const a = day(n.start, n.title), b = day(n.end, n.title);
  if (n.end < n.start) throw new Error(`news.json: the end is before the start in: ${n.title}`);
  if (n.start === n.end) return en ? `${WD.en[a.w]} ${a.d} ${MON[a.m - 1]}` : ja(a);
  if (en) return a.m === b.m ? `${a.d}–${b.d} ${MON[b.m - 1]}` : `${a.d} ${MON[a.m - 1]} – ${b.d} ${MON[b.m - 1]}`;
  return `${ja(a)}–${a.m === b.m ? `${b.d}日（${WD.ja[b.w]}）` : ja(b)}`;
}

export function newsHtml(root, en, now = new Date()) {
  const { items } = JSON.parse(fs.readFileSync(path.join(root, '_partials', 'news.json'), 'utf8'));
  const t = (n, k) => en ? n[k + '_en'] : n[k];
  for (const n of items) {
    if (!n.title || !n.label) throw new Error('news.json: every notice needs a title and a label');
    if (n.closes && !/^\d{2}:\d{2}$/.test(n.closes)) throw new Error(`news.json: write closes as 10:00 in: ${n.title}`);
    dateText(n, en);
    if (n.until) day(n.until, n.title);
  }
  const live = items.filter(n => (!endsAt(n) || new Date(endsAt(n)) > now));
  // events first, soonest first; then other news, newest first
  live.sort((a, b) => a.start && b.start ? a.start.localeCompare(b.start) : a.start ? -1 : b.start ? 1 : b.date.localeCompare(a.date));
  const latest = latestHtml(root, en);
  if (!live.length && !latest) return '';
  const all = `<a class="link news__all" href="${en ? '/en' : ''}/news/">${en ? 'See all news' : 'すべてのお知らせを見る'}</a>`;
  const list = live.length ? `<ul class="news__list">
${live.map(n => {
    const time = t(n, 'time') || n.time;
    const ja = en && !n.title_en; // no English yet: shown in Japanese, so both languages list the same notices
    const at = [n.start && `data-start="${n.start}T00:00:00+09:00"`, endsAt(n) && `data-end="${endsAt(n)}"`].filter(Boolean).join(' ');
    return `      <li${at ? ' ' + at : ''}>
        <p class="news__when"><b>${dateText(n, en)}</b>${time ? `<span>${esc(time)}</span>` : ''}</p>
        <div>
          <p class="news__label">${esc(t(n, 'label') || n.label)}</p>
          <h3${ja ? ' lang="ja"' : ''}>${esc(ja ? n.title : t(n, 'title'))}</h3>${(ja ? n.text : t(n, 'text')) ? `\n          <p${ja ? ' lang="ja"' : ''}>${esc(ja ? n.text : t(n, 'text'))}</p>` : ''}${n.link ? `\n          <a class="link" href="${esc(n.link)}"${/^https?:/.test(n.link) ? ' rel="noopener"' : ''}>${esc(t(n, 'link_text') || (en ? 'See details' : '詳しく見る'))}</a>` : ''}
        </div>
      </li>`;
  }).join('\n')}
      </ul>` : '';
  // two parts: what is on now or coming up (dated notices), then the latest articles
  const events = list ? `<section class="news news--events wrap" aria-labelledby="events-title">
    <link rel="stylesheet" href="/assets/css/news-fonts.css" id="news-fonts">
    <h2 id="events-title">${en ? 'On now and coming up' : '開催中・開催予定'}</h2>
    <div class="news__main">
      ${list}
    </div>
  </section>` : '';
  const articles = `<section class="news news--latest wrap" aria-labelledby="news-title">${events ? '' : '\n    <link rel="stylesheet" href="/assets/css/news-fonts.css" id="news-fonts">'}
    <h2 id="news-title">${en ? 'News' : 'お知らせ'}</h2>
    <div class="news__main">
      ${[latest, all].filter(Boolean).join('\n      ')}
    </div>
  ${latest ? `<script src="${MODAL}" defer></script>
    ` : ''}</section>`;
  return [events, articles].filter(Boolean).join('\n  ');
}
