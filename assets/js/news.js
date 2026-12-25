/* News (top page). The list and its pictures are the website's own copies, made from the staff's Google Sheet by scripts/news-sync.mjs.
 * Visitors never contact the sheet or Google Drive, so do not put a Google address in this file.
 * If the list cannot be read, the built-in one (_partials/news.json) stays. A row with a mistake is left out (the sheet's last column says why).
 */
(function () {
  'use strict';
  var LIST = '/assets/news/news.json';
  var KEY = 'abby-news-2', DAY = 864e5;
  var EN = document.documentElement.lang === 'en';

  // Fairs we exhibit at, kept here so a sheet update cannot remove them. Once the staff's sheet has a 展示会 row
  // starting on the same day, that row is shown instead. An entry comes down by itself after its last day.
  var FAIRS = [{
    '種類': '展示会', 'タイトル': '第38回 国際宝飾展（IJT 2027）に出展します', '開始日': '2027-01-27', '終了日': '2027-01-29', '時間': '10:00–18:00（最終日は17:00まで）',
    '説明': '会場は幕張メッセ、小間番号はM29-16（10ホール側・通路29-30）です。',
    '英語タイトル': 'Meet us at IJT 2027, International Jewellery Tokyo', '英語説明': 'At Makuhari Messe, Chiba. Our booth is M29-16, on the Hall 10 side between aisles 29 and 30.',
    'リンク': 'https://abby-inc.com' + (EN ? '/en' : '') + '/news/ijt-2027/'
  }];

  var KINDS = { 'オークション': ['Auction', 1], '下見会': ['Viewing', 1], '展示会': ['Exhibition', 1], 'イベント': ['Event', 1], '休業': ['Closed', 0], 'お知らせ': ['News', 0] };
  var WD = EN ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] : ['日', '月', '火', '水', '木', '金', '土'];
  var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  // 2026-12-31, 2026/12/31 or 2026年12月31日
  function day(s) {
    var m = /^(\d{4})\s*[-\/.年]\s*(\d{1,2})\s*[-\/.月]\s*(\d{1,2})日?$/.exec(s);
    if (!m) return null;
    var d = new Date(Date.UTC(+m[1], m[2] - 1, +m[3]));
    if (d.getUTCMonth() !== m[2] - 1 || d.getUTCDate() !== +m[3]) return null;
    return { y: +m[1], m: +m[2], d: +m[3], w: d.getUTCDay(), iso: d.toISOString().slice(0, 10) };
  }

  function dates(a, b, event) {
    function ja(x) { return x.m + '月' + x.d + '日（' + WD[x.w] + '）'; }
    var one = a.iso === b.iso;
    if (EN) {
      if (one) return (event ? WD[a.w] + ' ' : '') + a.d + ' ' + MON[a.m - 1] + (event ? '' : ' ' + a.y);
      return a.m === b.m && a.y === b.y ? a.d + '–' + b.d + ' ' + MON[b.m - 1] : a.d + ' ' + MON[a.m - 1] + ' – ' + b.d + ' ' + MON[b.m - 1];
    }
    if (one) return event ? ja(a) : a.y + '年' + a.m + '月' + a.d + '日';
    return ja(a) + '–' + (a.m === b.m && a.y === b.y ? b.d + '日（' + WD[b.w] + '）' : ja(b));
  }

  // an event ends at the closing time in the time column: "10:00–18:00（最終日は17:00まで）", "10:00–18:00", "10:00 入札締切", "18:00まで"; otherwise at the end of the day
  function closing(t) {
    var m = /最終日\D*(\d{1,2}:\d{2})/.exec(t) || /\d{1,2}:\d{2}\s*[-–—~〜～]\s*(\d{1,2}:\d{2})/.exec(t) || /(\d{1,2}:\d{2})\s*(?:入札)?(?:締切|締め切り|〆切|まで|終了)/.exec(t);
    var h = m && ('0' + m[1]).slice(-5);
    return h && /^([01]\d|2[0-3]):[0-5]\d$/.test(h) ? h : '23:59';
  }

  function timeText(t) {
    t = t.replace(/(\d)\s*[-~〜～—]\s*(\d)/g, '$1–$2');
    if (!EN) return t.replace(/\(/g, '（').replace(/\)/g, '）');
    var last = /最終日\D*(\d{1,2}:\d{2})/.exec(t);
    if (last) return (t.match(/\d{1,2}:\d{2}–\d{1,2}:\d{2}/) || [''])[0] + ' (last day until ' + last[1] + ')';
    var m = /^(\d{1,2}:\d{2})\s*(?:入札)?(?:締切|締め切り|〆切)$/.exec(t);
    if (m) return (/入札/.test(t) ? 'bidding closes ' : 'closes ') + m[1];
    return /[぀-ヿ一-鿿]/.test(t) ? (t.match(/\d{1,2}:\d{2}(?:–\d{1,2}:\d{2})?/) || [''])[0] : t;
  }

  // a picture or video opens larger on this page; a YouTube video opens on YouTube
  function pictures(n) {
    var row = el('div', 'news__media' + (n.media.length > 1 ? ' news__media--row' : ''));
    n.media.forEach(function (p, i) {
      var a = el(p.youtube ? 'a' : 'button', 'news__pic'), img = el('img'), film = p.youtube || p.video;
      var name = n.title + (EN ? (film ? ' (video' : ' (image') : (film ? '（動画' : '（画像')) + (n.media.length > 1 ? (EN ? ' ' : '') + (i + 1) : '') + (EN ? ')' : '）');
      if (p.youtube) { a.href = 'https://www.youtube.com/watch?v=' + p.youtube; a.target = '_blank'; a.rel = 'noopener'; }
      else { a.type = 'button'; a.setAttribute('aria-haspopup', 'dialog'); a.setAttribute('aria-label', name + (EN ? ': enlarge' : 'を拡大')); a.addEventListener('click', function () { enlarge(p, name); }); }
      img.alt = name; img.decoding = 'async';
      img.onerror = function () { a.remove(); if (!row.children.length) row.remove(); };
      img.src = p.small;
      a.appendChild(img);
      if (film) a.appendChild(el('span', 'news__play'));
      row.appendChild(a);
    });
    return row;
  }

  function enlarge(p, name) {
    var box = el('dialog', 'viewer'), close = el('button', 'viewer__close', EN ? 'Close' : '閉じる'), big = el(p.video ? 'video' : 'img');
    box.setAttribute('aria-label', name); close.type = 'button';
    if (p.video) { big.controls = true; big.muted = true; big.defaultMuted = true; big.setAttribute('muted', ''); big.playsInline = true; big.poster = p.big; big.setAttribute('controlslist', 'nodownload'); big.setAttribute('disablepictureinpicture', ''); big.src = p.video; }
    else { big.alt = name; big.src = p.big; }
    box.appendChild(close); box.appendChild(big);
    box.addEventListener('click', function (e) { if (!p.video || e.target !== big) box.close(); });
    box.addEventListener('close', function () { document.documentElement.classList.remove('is-viewing'); box.remove(); });
    document.body.appendChild(box);
    document.documentElement.style.setProperty('--scrollbar', window.innerWidth - document.documentElement.clientWidth + 'px'); // the page keeps its width
    document.documentElement.classList.add('is-viewing');
    box.showModal(); // Esc closes it, and the focus goes back to the small picture
  }

  // returns null when this is not the news list
  function notices(rows) {
    if (!Array.isArray(rows)) return null;
    var names = { kind: '種類', title: 'タイトル', start: '開始日', end: '終了日', time: '時間', text: '説明', link: 'リンク', titleEn: '英語タイトル', textEn: '英語説明' };
    var now = Date.now(), list = [];
    rows = rows.concat(FAIRS.filter(function (f) { return !rows.some(function (r) { var d = day(String(r[names.start] || '').trim().normalize('NFKC')); return String(r[names.kind] || '').trim() === f[names.kind] && d && d.iso === f[names.start]; }); }));
    rows.forEach(function (r) {
      function v(k) { return String(r[names[k]] || '').trim(); }
      function n(k) { return v(k).normalize('NFKC'); }
      var kind = KINDS[v('kind')], a = day(n('start')), b = n('end') ? day(n('end')) : a, link = v('link');
      if (!kind || !v('title') || !a || !b || b.iso < a.iso) return;
      if (EN) link = link.replace(/^https:\/\/abby-inc\.com\/news\//, 'https://abby-inc.com/en/news/'); // our own article: its English page
      if (link && !/^https:\/\/[^\s"<>]+$/.test(link)) return;
      // no English title: the English page shows the Japanese one, marked as Japanese, so both lists match
      var ja = EN && !v('titleEn'), title = EN && !ja ? v('titleEn') : v('title');
      var event = !!kind[1], time = n('time'), stays = !event && !n('end');
      var end = stays ? '' : b.iso + 'T' + (event ? closing(time) : '23:59') + ':00+09:00';
      if (end && now > Date.parse(end)) return;
      list.push({ event: event, iso: a.iso, start: event ? a.iso + 'T00:00:00+09:00' : '', end: end, label: EN ? kind[0] : v('kind'),
        when: dates(a, v('kind') === 'お知らせ' ? a : b, event || v('kind') === '休業'), time: timeText(time), title: title, ja: ja, text: EN && !ja ? v('textEn') : v('text'), link: link, media: r['画像・動画'] || [] });
    });
    // events first, soonest first; then other news, newest first. Every event shows; other news only fills the list up to six
    return list.sort(function (x, y) { return x.event !== y.event ? (x.event ? -1 : 1) : x.event ? (x.iso < y.iso ? -1 : 1) : (x.iso > y.iso ? -1 : 1); }).filter(function (x, i) { return x.event || i < 6; });
  }

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }

  // only the dated list is swapped; the latest articles beside it come from the build
  function draw(list) {
    var page = document.querySelector('.news--now'), box = page || document.querySelector('.news--events'), hero = document.querySelector('.hero');
    var old = box && box.querySelector('.news__list');
    if (!list.length) { if (old) old.remove(); if (box && !page) box.remove(); return; }
    var ul = el('ul', 'news__list');
    list.forEach(function (n) {
      var li = el('li'), when = el('p', 'news__when'), div = el('div');
      if (n.start) li.setAttribute('data-start', n.start);
      if (n.end) li.setAttribute('data-end', n.end);
      when.appendChild(el('b', '', n.when));
      if (n.time) when.appendChild(el('span', '', n.time));
      div.appendChild(el('p', 'news__label', n.label));
      var h3 = el('h3', '', n.title); if (n.ja) h3.lang = 'ja'; div.appendChild(h3);
      if (n.text) { var tx = el('p', '', n.text); if (n.ja) tx.lang = 'ja'; div.appendChild(tx); }
      if (n.link) { var a = el('a', 'link', EN ? 'See details' : '詳しく見る'); a.href = n.link; a.rel = 'noopener'; a.setAttribute('aria-label', a.textContent + (EN ? ': ' : '：') + n.title); div.appendChild(a); }
      li.appendChild(when); li.appendChild(div);
      if (n.media.length) li.appendChild(pictures(n)); ul.appendChild(li);
    });
    if (!box) {
      if (!hero) return;
      box = el('section', 'news news--events wrap'); box.setAttribute('aria-labelledby', 'events-title');
      var h2 = el('h2', '', EN ? 'On now and coming up' : '開催中・開催予定'), main = el('div', 'news__main');
      h2.id = 'events-title'; box.appendChild(h2); box.appendChild(main);
      var next = document.querySelector('.news--latest');
      if (next) next.before(box); else (document.querySelector('.mvv--home') || hero).after(box);
    }
    if (old) old.replaceWith(ul); else box.querySelector('.news__main').prepend(ul);
    if (window.abbyMarkNews) window.abbyMarkNews();
    if (!document.getElementById('news-fonts')) { // characters the site did not use before
      var css = el('link'); css.id = 'news-fonts'; css.rel = 'stylesheet'; css.href = '/assets/css/news-fonts.css'; document.head.appendChild(css);
    }
  }

  function run(url) {
    var kept = null, text = '';
    try { localStorage.removeItem('abby-news'); kept = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* storage is off */ }
    var use = function (t) { var list = notices(JSON.parse(t)); if (list) draw(list); return !!list; };
    try { if (kept && Date.now() - kept.t < DAY) use(text = kept.text); } catch (e) { text = ''; }
    return fetch(url, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }).then(function (t) {
      if (t === text || use(t)) try { localStorage.setItem(KEY, JSON.stringify({ t: Date.now(), text: t })); } catch (e) { /* fine without */ }
    }).catch(function () { /* the built-in list stays */ });
  }

  window.abbyNews = { run: run, notices: notices, draw: draw };
  if (window.fetch) run(LIST);
})();
