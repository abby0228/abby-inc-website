/* Past notices on /news/: assets/news/past.json (kept by scripts/news-sync.mjs) and the notices in news.json whose end is over.
 * Without this script the section stays hidden; the notices still in date are on the top page. */
(function () {
  'use strict';
  var sec = document.querySelector('.past-notices'), ul = sec && sec.querySelector('.past-notices__list');
  if (!ul || !window.fetch) return;
  var EN = document.documentElement.lang === 'en';
  var KINDS = { 'オークション': 'Auction', '下見会': 'Viewing', '展示会': 'Exhibition', 'イベント': 'Event', '休業': 'Closed', 'お知らせ': 'News' };
  var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function iso(s) {
    var m = /^(\d{4})\s*[-\/.年]\s*(\d{1,2})\s*[-\/.月]\s*(\d{1,2})日?$/.exec(String(s || '').normalize('NFKC').trim());
    return m ? m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2) : '';
  }
  function text(a, b) {
    var x = a.split('-').map(Number), y = b.split('-').map(Number);
    if (EN) {
      var one = function (d) { return d[2] + ' ' + MON[d[1] - 1] + ' ' + d[0]; };
      return a === b ? one(x) : x[0] === y[0] && x[1] === y[1] ? x[2] + '–' + y[2] + ' ' + MON[y[1] - 1] + ' ' + y[0] : one(x) + ' – ' + one(y);
    }
    var ja = function (d) { return d[0] + '年' + d[1] + '月' + d[2] + '日'; };
    return a === b ? ja(x) : ja(x) + '–' + (x[0] === y[0] && x[1] === y[1] ? y[2] + '日' : (x[0] === y[0] ? '' : y[0] + '年') + y[1] + '月' + y[2] + '日');
  }
  function el(tag, cls, t) { var e = document.createElement(tag); if (cls) e.className = cls; if (t) e.textContent = t; return e; }
  function get(u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; }); }
  Promise.all([get('/assets/news/past.json'), get('/assets/news/news.json')]).then(function (res) {
    var today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), seen = {}, list = [];
    function add(n) {
      var a = iso(n['開始日']), b = iso(n['終了日']) || a, k = n['タイトル'] + '|' + a;
      if (!a || !n['タイトル'] || b < a || seen[k] || !KINDS[n['種類']]) return;
      seen[k] = 1; list.push({ a: a, b: b, n: n });
    }
    (Array.isArray(res[0]) ? res[0] : []).forEach(add);
    (Array.isArray(res[1]) ? res[1] : []).forEach(function (n) { var b = iso(n['終了日']) || iso(n['開始日']); if (b && b < today) add(n); });
    if (!list.length) return;
    list.sort(function (x, y) { return x.a < y.a ? 1 : -1; });
    // one plain line each: date, kind, title (a link when there is one); no pictures or summaries
    list.forEach(function (p) {
      var n = p.n, ja = EN && !n['英語タイトル'], link = /^https?:\/\//.test(n['リンク'] || '') ? n['リンク'] : '';
      var li = el('li'), t = el('time', 'past-notices__date', text(p.a, p.b)); t.dateTime = p.a;
      var kind = el('span', 'past-notices__kind', EN ? KINDS[n['種類']] : n['種類']);
      var title = el(link ? 'a' : 'span', 'past-notices__title', ja ? n['タイトル'] : EN ? n['英語タイトル'] : n['タイトル']);
      if (ja) title.lang = 'ja';
      if (link) { title.href = link; title.rel = 'noopener'; }
      li.appendChild(t); li.appendChild(kind); li.appendChild(title); ul.appendChild(li);
    });
    var c = sec.querySelector('.past-notices__count'); if (c) c.textContent = EN ? '(' + list.length + ')' : '（' + list.length + '件）';
    sec.hidden = false;
  });
})();
