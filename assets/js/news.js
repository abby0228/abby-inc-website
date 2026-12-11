/* News (top page) from a Google Sheet. Staff fill in one row per notice; the site reads the sheet itself.
 *
 * SHEET is the sheet's "Publish to web" link (one tab, CSV). Empty = the list in _partials/news.json is used.
 * If the sheet cannot be read, the built-in list stays. A row with a mistake is left out (the sheet's last column says why).
 */
(function () {
  'use strict';
  var SHEET = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vRN-6sTXSWqQ_1HhMHr4EcmE-DVmF9LcuVk9dPcvYoXPiePAeNFcG85nDkSbWAYiRtDI5-ETutv8lkP/pub?gid=583357738&single=true&output=csv';
  var KEY = 'abby-news', DAY = 864e5;
  var EN = document.documentElement.lang === 'en';

  var KINDS = { 'オークション': ['Auction', 1], '下見会': ['Viewing', 1], '展示会': ['Exhibition', 1], 'イベント': ['Event', 1], '休業': ['Closed', 0], 'お知らせ': ['News', 0] };
  var WD = EN ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] : ['日', '月', '火', '水', '木', '金', '土'];
  var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  function csv(s) {
    var rows = [], row = [], cell = '', q = false;
    s = s.replace(/^﻿/, '').replace(/\r\n?/g, '\n');
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (q) { if (c !== '"') cell += c; else if (s[i + 1] === '"') { cell += c; i++; } else q = false; }
      else if (c === '"') q = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += c;
    }
    row.push(cell); rows.push(row);
    return rows;
  }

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

  // an event ends at the closing time in the time column: "10:00–18:00", "10:00 入札締切", "18:00まで"; otherwise at the end of the day
  function closing(t) {
    var m = /\d{1,2}:\d{2}\s*[-–—~〜～]\s*(\d{1,2}:\d{2})/.exec(t) || /(\d{1,2}:\d{2})\s*(?:入札)?(?:締切|締め切り|〆切|まで|終了)/.exec(t);
    var h = m && ('0' + m[1]).slice(-5);
    return h && /^([01]\d|2[0-3]):[0-5]\d$/.test(h) ? h : '23:59';
  }

  function timeText(t) {
    t = t.replace(/(\d)\s*[-~〜～—]\s*(\d)/g, '$1–$2');
    if (!EN) return t;
    var m = /^(\d{1,2}:\d{2})\s*(?:入札)?(?:締切|締め切り|〆切)$/.exec(t);
    if (m) return (/入札/.test(t) ? 'bidding closes ' : 'closes ') + m[1];
    return /[぀-ヿ一-鿿]/.test(t) ? (t.match(/\d{1,2}:\d{2}(?:–\d{1,2}:\d{2})?/) || [''])[0] : t;
  }

  // a link to a picture, a Google Drive file (picture, PDF poster or video) or a YouTube video: what to show and what to open
  function media(u) {
    if (!/^https:\/\/[^\s"<>]+$/.test(u)) return null;
    var m = /^https:\/\/(?:drive|docs)\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:.*&)?id=)([\w-]{10,})/.exec(u);
    if (m) return { img: 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w800', open: 'https://drive.google.com/file/d/' + m[1] + '/view' };
    m = /^https:\/\/(?:(?:www\.|m\.)?youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/.exec(u);
    if (m) return { img: 'https://i.ytimg.com/vi/' + m[1] + '/hqdefault.jpg', open: 'https://www.youtube.com/watch?v=' + m[1], video: true };
    return { img: u, open: u };
  }

  function pictures(n) {
    var row = el('div', 'news__media');
    n.media.forEach(function (p, i) {
      var a = el('a'), img = el('img');
      a.href = p.open; a.target = '_blank'; a.rel = 'noopener';
      img.alt = n.title + (EN ? (p.video ? ' (video' : ' (image') : (p.video ? '（動画' : '（画像')) + (n.media.length > 1 ? (EN ? ' ' : '') + (i + 1) : '') + (EN ? ')' : '）');
      img.decoding = 'async'; img.referrerPolicy = 'no-referrer';
      // a picture that is not shared or does not exist is left out
      img.onerror = function () { a.remove(); if (!row.children.length) row.remove(); };
      img.src = p.img;
      a.appendChild(img);
      if (p.video) a.appendChild(el('span', 'news__play'));
      row.appendChild(a);
    });
    return row;
  }

  // returns null when this is not the news sheet (an error page, the wrong tab)
  function notices(text) {
    var rows = csv(text), head = -1, col = {};
    var names = { show: '表示', kind: '種類', title: 'タイトル', start: '開始日', end: '終了日', time: '時間', text: '説明', link: 'リンク', media: '画像・動画', titleEn: '英語タイトル', textEn: '英語説明' };
    for (var i = 0; i < Math.min(rows.length, 6) && head < 0; i++) {
      var cells = rows[i].map(function (c) { return c.split('\n')[0].trim(); });
      if (cells.indexOf(names.title) >= 0 && cells.indexOf(names.start) >= 0 && cells.indexOf(names.show) >= 0) {
        head = i;
        Object.keys(names).forEach(function (k) { col[k] = cells.indexOf(names[k]); });
        if (col.media < 0) col.media = cells.indexOf('画像');
      }
    }
    if (head < 0) return null;
    var now = Date.now(), list = [];
    rows.slice(head + 1).forEach(function (r) {
      function v(k) { return (col[k] >= 0 && r[col[k]] || '').trim(); }
      function n(k) { return v(k).normalize('NFKC'); }
      var kind = KINDS[v('kind')], a = day(n('start')), b = n('end') ? day(n('end')) : a, link = v('link');
      if (v('show') !== 'はい' || !kind || !v('title') || !a || !b || b.iso < a.iso) return;
      if (link && !/^https:\/\/[^\s"<>]+$/.test(link)) return;
      var title = EN ? v('titleEn') : v('title');
      if (!title) return; // no English title: not on the English page
      var event = !!kind[1], time = n('time'), stays = !event && !n('end');
      var end = stays ? '' : b.iso + 'T' + (event ? closing(time) : '23:59') + ':00+09:00';
      if (end && now > Date.parse(end)) return;
      list.push({ event: event, iso: a.iso, start: event ? a.iso + 'T00:00:00+09:00' : '', end: end, label: EN ? kind[0] : v('kind'),
        when: dates(a, v('kind') === 'お知らせ' ? a : b, event || v('kind') === '休業'), time: timeText(time), title: title, text: EN ? v('textEn') : v('text'), link: link, media: v('media').split(/[\s,、]+/).map(media).filter(Boolean).slice(0, 3) });
    });
    // events first, soonest first; then other news, newest first
    return list.sort(function (x, y) { return x.event !== y.event ? (x.event ? -1 : 1) : x.event ? (x.iso < y.iso ? -1 : 1) : (x.iso > y.iso ? -1 : 1); }).slice(0, 6);
  }

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }

  function draw(list) {
    var old = document.querySelector('.news'), hero = document.querySelector('.hero');
    if (!list.length) { if (old) old.remove(); return; }
    var box = el('section', 'news wrap'), h2 = el('h2', '', EN ? 'News' : 'お知らせ'), ul = el('ul', 'news__list');
    box.setAttribute('aria-labelledby', 'news-title'); h2.id = 'news-title';
    list.forEach(function (n) {
      var li = el('li'), when = el('p', 'news__when'), div = el('div');
      if (n.start) li.setAttribute('data-start', n.start);
      if (n.end) li.setAttribute('data-end', n.end);
      when.appendChild(el('b', '', n.when));
      if (n.time) when.appendChild(el('span', '', n.time));
      div.appendChild(el('p', 'news__label', n.label));
      div.appendChild(el('h3', '', n.title));
      if (n.text) div.appendChild(el('p', '', n.text));
      if (n.link) { var a = el('a', 'link', EN ? 'See details' : '詳しく見る'); a.href = n.link; a.rel = 'noopener'; a.setAttribute('aria-label', a.textContent + (EN ? ': ' : '：') + n.title); div.appendChild(a); }
      if (n.media.length) div.appendChild(pictures(n));
      li.appendChild(when); li.appendChild(div); ul.appendChild(li);
    });
    box.appendChild(h2); box.appendChild(ul);
    if (old) old.replaceWith(box); else if (hero) hero.after(box); else return;
    if (window.abbyMarkNews) window.abbyMarkNews();
    if (!document.getElementById('news-fonts')) { // characters the site did not use before
      var css = el('link'); css.id = 'news-fonts'; css.rel = 'stylesheet'; css.href = '/assets/css/news-fonts.css'; document.head.appendChild(css);
    }
  }

  function use(text) { var list = notices(text); if (list) draw(list); return !!list; }

  function run(url) {
    var kept = null;
    try { kept = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* storage is off */ }
    if (kept && kept.url === url && Date.now() - kept.t < DAY) use(kept.text); else kept = null;
    return fetch(url, { credentials: 'omit' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }).then(function (text) {
      if (text.length > 2e5) return;
      if ((kept && kept.text === text) || use(text)) try { localStorage.setItem(KEY, JSON.stringify({ t: Date.now(), url: url, text: text })); } catch (e) { /* fine without */ }
    }).catch(function () { /* the built-in list stays */ });
  }

  window.abbyNews = { run: run, notices: notices };
  if (SHEET && window.fetch) run(SHEET);
})();
