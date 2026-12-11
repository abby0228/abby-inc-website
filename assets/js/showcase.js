/* Live showcase: fills the product tiles (grids marked data-showcase) from the Shopify store.
 *
 * Which pieces: products tagged "website-showcase" that are still for sale, most valuable first.
 * If fewer than 12 are tagged, the most valuable jewellery for sale fills the rest.
 * Sold pieces drop out by themselves. Prices are never shown.
 *
 * Needs a Storefront API public access token (read-only, safe to publish): put it in TOKEN below.
 * With no token, or if the store cannot be reached, the tiles already in the page stay as they are.
 */
(function () {
  'use strict';
  var SHOP = 'pdfypy-8e.myshopify.com';
  var TOKEN = '3acca37fcb6b28769ed861dba440fdb9'; // Storefront API public access token (read-only, public by design)
  var TAG = 'website-showcase';
  var API = 'https://' + SHOP + '/api/2025-01/graphql.json';
  var CACHE_MIN = 30;

  var root = document.documentElement;
  var EN = root.lang === 'en';

  var JA_PREFIX = {
    'Van Cleef & Arpels': 'ヴァン クリーフ＆アーペル', 'Cartier': 'カルティエ', 'BVLGARI': 'ブルガリ',
    'Harry Winston': 'ハリー・ウィンストン', 'Tiffany & Co.': 'ティファニー', 'CHANEL': 'シャネル',
    'HERMES': 'エルメス', 'BOUCHERON': 'ブシュロン', 'GRAFF': 'グラフ', 'CHAUMET': 'ショーメ',
    'PIAGET': 'ピアジェ', 'Chopard': 'ショパール', 'DAMIANI': 'ダミアーニ', 'MIKIMOTO': 'ミキモト',
    'TASAKI': 'タサキ', 'Pomellato': 'ポメラート', 'GUCCI': 'グッチ', 'Louis Vuitton': 'ルイ・ヴィトン',
    'FRED': 'フレッド', 'Christian Dior': 'クリスチャン ディオール', 'PICCHIOTTI': 'ピキョッティ',
    'AUDEMARS PIGUET': 'オーデマ・ピゲ', 'ROLEX': 'ロレックス'
  };
  var NOT_JEWELLERY = /時計|ウォッチ|バッグ|財布|watch|bag|wallet/i;
  var METAL = /\b(750\/SS|750[A-Z]{0,2}|K18[A-Z]{0,2}|K14[A-Z]{0,2}|Pt\d{3}|SV\d{0,3}|SS)\b/;
  var METAL_WORDS = /(イエロー|ホワイト|ピンク)?ゴールド|プラチナ|シルバー|ステンレス|\b(Yellow|White|Pink|Rose)\s+Gold\b|\bGold\b|\bPlatinum\b|\bSilver\b|\bStainless( Steel)?\b/gi;

  // how the store's brand names are written on this site
  var BRAND = { 'HERMES': 'Hermès', 'CHANEL': 'Chanel', 'BOUCHERON': 'Boucheron', 'GRAFF': 'Graff', 'CHAUMET': 'Chaumet', 'PIAGET': 'Piaget',
    'DAMIANI': 'Damiani', 'MIKIMOTO': 'Mikimoto', 'TASAKI': 'Tasaki', 'GUCCI': 'Gucci', 'FRED': 'Fred', 'PICCHIOTTI': 'Picchiotti',
    'AUDEMARS PIGUET': 'Audemars Piguet', 'ROLEX': 'Rolex' };
  // piece types for the filter on the stock page (first match wins: "earring" before "ring")
  var TYPES = [['earrings', /ピアス|イヤリング|earring/i], ['necklace', /ネックレス|ペンダント|necklace|pendant/i], ['bracelet', /ブレス|バングル|bracelet|bangle/i], ['brooch', /ブローチ|brooch/i], ['ring', /リング|指輪|\bring\b/i]];
  function typeOf(title) { for (var i = 0; i < TYPES.length; i++) if (TYPES[i][1].test(title)) return TYPES[i][0]; return 'other'; }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }

  // "カルティエ ラブ SM ダイヤモンド 17cm ブレスレット 750PG ピンクゴールド 18.8g【保証書】"
  //   -> name "ラブ SM ダイヤモンド ブレスレット", spec "750PG・18.8g"
  function parse(title, vendor) {
    var t = title.replace(/【[^】]*】/g, '').replace(/\([^)]*\)\s*$/, '').trim();
    var spec = [];
    var ct = t.match(/(\d+\.\d+)\s?ct/i);
    var grade = t.match(/\b([D-K]\/(?:VVS\d|VS\d|SI\d|IF|FL))\b/);
    var metal = t.match(METAL);
    var weight = t.match(/(\d+(?:\.\d+)?)\s?g\b/);
    if (ct || grade) spec.push([ct ? ct[1] + 'ct' : '', grade ? grade[1] : ''].join(' ').trim());
    if (metal) spec.push(metal[1]);
    if (weight) spec.push(weight[1] + 'g');
    var name = t
      .replace(/(\d+\.\d+)\s?ct/i, '').replace(/\b[D-K]\/(?:VVS\d|VS\d|SI\d|IF|FL)\b/, '')
      .replace(METAL, '').replace(METAL_WORDS, '').replace(/(\d+(?:\.\d+)?)\s?g\b/, '')
      .replace(/#\s?\d+/g, '').replace(/\b\d+\s?cm\b/g, '');
    var prefix = JA_PREFIX[vendor];
    if (prefix && name.indexOf(prefix) === 0) name = name.slice(prefix.length);
    // English titles shorten the brand ("Bvlgari", "Tiffany"): strip the full name, or its first word
    var lower = name.toLowerCase();
    var first = vendor.split(/\s/)[0].toLowerCase();
    if (lower.indexOf(vendor.toLowerCase()) === 0) name = name.slice(vendor.length);
    else if (first.length > 3 && lower.indexOf(first) === 0) name = name.slice(first.length);
    else if (lower.indexOf('bvlgari') === 0) name = name.slice(7);
    name = name.replace(/その他|\bOther\b/g, '');
    name = name.replace(/\s*\/\s*/g, ' / ').replace(/\s{2,}/g, ' ').replace(/^[\s・\/-]+|[\s・\/-]+$/g, '');
    return { name: name || t, spec: spec.join(EN ? ' · ' : '・') };
  }

  function tile(p) {
    var info = parse(p.title, p.vendor);
    var img = { url: p.images.nodes[0].url, altText: p.featuredImage.altText }, brand = BRAND[p.vendor] || p.vendor;
    var alt = (img && img.altText) || (brand + ' ' + info.name);
    var second = p.images && p.images.nodes[1]; // another angle, shown under a mouse pointer
    return '<figure class="tile tile--live" data-type="' + typeOf(p.title) + '"><div class="tile__ph">' +
      '<img src="' + esc(img.url) + '" width="800" height="1000" loading="lazy" decoding="async" alt="' + esc(alt) + '">' +
      (second ? '<img class="tile__alt" src="' + esc(second.url) + '" width="800" height="1000" loading="lazy" decoding="async" alt="">' : '') +
      '</div><figcaption><span class="tile__brand" lang="en">' + esc(brand) + '</span>' +
      '<span class="tile__name">' + esc(info.name) + '</span>' +
      (info.spec ? '<span class="tile__spec">' + esc(info.spec) + '</span>' : '') +
      '</figcaption></figure>';
  }

  var QUERY = 'query($q:String!,$n:Int!,$s:ProductSortKeys!) @inContext(country: JP, language: ' + (EN ? 'EN' : 'JA') + ') {' +
    ' products(first:$n, query:$q, sortKey: $s, reverse: true) { nodes {' +
    ' title vendor availableForSale tags' +
    ' featuredImage { url(transform:{maxWidth:800}) altText }' +
    ' images(first: 2) { nodes { url(transform:{maxWidth:800}) small: url(transform:{maxWidth:40}) } } } } }';

  function ask(q, n, sort) {
    return fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Shopify-Storefront-Access-Token': TOKEN },
      body: JSON.stringify({ query: QUERY, variables: { q: q, n: n, s: sort || 'PRICE' } })
    }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) { return (j.data && j.data.products && j.data.products.nodes) || []; });
  }

  function usable(p) {
    return p.availableForSale && p.featuredImage && p.vendor &&
      !NOT_JEWELLERY.test(p.title);
  }

  // Intake photos (dark tray, internal stock tag in view) must never appear here. Studio photos have a light
  // background, so the edge of each picture is measured; anything dark, or that cannot be measured, is left out.
  function isStudio(url) {
    return new Promise(function (done) {
      var img = new Image(), timer = setTimeout(function () { done(false); }, 8000);
      var end = function (ok) { clearTimeout(timer); done(ok); };
      img.crossOrigin = 'anonymous';
      img.onerror = function () { end(false); };
      img.onload = function () {
        try {
          var S = 24, c = document.createElement('canvas'), x = c.getContext('2d');
          c.width = c.height = S; x.drawImage(img, 0, 0, S, S);
          var d = x.getImageData(0, 0, S, S).data, dark = 0, n = 0;
          for (var i = 0; i < S * S; i++) {
            var col = i % S, row = (i - col) / S;
            if (col > 1 && col < S - 2 && row > 1 && row < S - 2) continue;
            n++; if (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11 < 120) dark++;
          }
          end(dark / n < 0.25);
        } catch (e) { end(false); }
      };
      img.src = url;
    });
  }

  function onlyStudio(list) {
    return Promise.all(list.map(function (p) {
      var im = (p.images && p.images.nodes) || [];
      return Promise.all(im.map(function (i) { return isStudio(i.small); })).then(function (ok) {
        if (!ok[0]) return null;
        if (!ok[1]) im.length = 1;
        return p;
      });
    })).then(function (l) { return l.filter(Boolean); });
  }

  function cached(key, make) {
    try {
      var c = JSON.parse(sessionStorage.getItem(key) || 'null');
      if (c && Date.now() - c.t < CACHE_MIN * 60000) return Promise.resolve(c.list);
    } catch (e) { /* no cache */ }
    return make().then(function (list) {
      try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), list: list })); } catch (e) { /* full */ }
      return list;
    });
  }

  // featured: tagged pieces first, topped up with the most valuable pieces for sale
  function loadFeatured() {
    return cached('abby-a4-' + (EN ? 'en' : 'ja'), function () {
      return ask('tag:' + TAG + ' AND available_for_sale:true', 30).then(function (list) {
        list = list.filter(usable);
        if (list.length >= 12) return onlyStudio(list.slice(0, 24));
        return ask('available_for_sale:true', 60).then(function (all) {
          var seen = {};
          list.forEach(function (p) { seen[p.title] = 1; });
          return onlyStudio(list.concat(all.filter(function (p) { return usable(p) && !seen[p.title]; })).slice(0, 24));
        });
      });
    });
  }

  // new: everything in stock now, newest arrivals first
  function loadNew(max) {
    return cached('abby-a4-new-' + max + '-' + (EN ? 'en' : 'ja'), function () {
      return ask('available_for_sale:true', 250, 'CREATED_AT').then(function (all) {
        var seen = {};
        return onlyStudio(all.filter(function (p) { if (!usable(p) || seen[p.title]) return false; seen[p.title] = 1; return true; }).slice(0, max));
      });
    });
  }

  // the stock page shows every piece, with a filter by type
  function fillAll(grid, list) {
    if (!list.length) return;
    grid.innerHTML = list.map(tile).join('');
    var box = document.querySelector('[data-stock-filter]');
    if (!box) return;
    var tiles = grid.querySelectorAll('.tile');
    Array.prototype.forEach.call(box.querySelectorAll('.filter__btn'), function (b) {
      var f = b.getAttribute('data-f');
      b.hidden = f !== 'all' && !grid.querySelector('[data-type="' + f + '"]');
    });
    box.hidden = false;
    box.addEventListener('click', function (e) {
      var b = e.target.closest('.filter__btn');
      if (!b) return;
      var f = b.getAttribute('data-f');
      Array.prototype.forEach.call(box.querySelectorAll('.filter__btn'), function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      Array.prototype.forEach.call(tiles, function (t) { t.hidden = f !== 'all' && t.getAttribute('data-type') !== f; });
    });
  }

  function fill(grid, list) {
    var skip = grid.getAttribute('data-showcase-skip'); // pieces already shown large on the same page
    if (skip) { skip = new RegExp(skip, 'i'); list = list.filter(function (p) { return !skip.test(p.title); }); }
    var slots = grid.querySelectorAll('figure.tile');
    var offset = +grid.getAttribute('data-showcase-offset') || 0;
    var picks = list.slice(offset).concat(list.slice(0, offset));
    if (picks.length < slots.length) return; // not enough pieces: keep the page's own tiles rather than mix
    Array.prototype.forEach.call(slots, function (slot, i) {
      slot.insertAdjacentHTML('afterend', tile(picks[i]));
      slot.remove();
    });
    grid.setAttribute('data-showcase-live', 'true');
  }

  // each piece leads to the enquiry form with its name filled in
  function addLinks(grid) {
    Array.prototype.forEach.call(grid.querySelectorAll('figure.tile'), function (t) {
      var cap = t.querySelector('figcaption');
      if (!cap || cap.querySelector('.tile__ask')) return;
      var part = function (c) { var e = cap.querySelector(c); return e ? e.textContent.trim() : ''; };
      var item = (part('.tile__brand') + ' ' + part('.tile__name')).trim();
      var a = document.createElement('a');
      a.className = 'tile__ask';
      a.href = (EN ? '/en' : '') + '/contact/?type=wholesale&item=' + encodeURIComponent(item);
      a.textContent = EN ? 'Enquire' : '問い合わせる';
      a.setAttribute('aria-label', EN ? 'Enquire about ' + item : item + 'について問い合わせる');
      cap.appendChild(a);
    });
  }

  function run() {
    var grids = document.querySelectorAll('[data-showcase]');
    Array.prototype.forEach.call(grids, addLinks);
    if (!TOKEN || !grids.length || !window.fetch) return Promise.resolve();
    return Promise.all(Array.prototype.map.call(grids, function (grid) {
      var kind = grid.getAttribute('data-showcase'), job = kind === 'all' ? loadNew(250) : kind === 'new' ? loadNew(24) : loadFeatured();
      return job.then(function (list) { (kind === 'all' ? fillAll : fill)(grid, list); addLinks(grid); })
        .catch(function () { /* store unreachable: keep the static tiles */ });
    }));
  }

  // the large piece on the home page: once it is sold, drop its enquiry link
  var feature = document.querySelector('[data-feature]');
  if (feature && TOKEN && window.fetch) {
    ask(feature.getAttribute('data-feature') + ' AND available_for_sale:true', 1).then(function (l) {
      if (!l.length) feature.querySelector('.link').hidden = true;
    }).catch(function () { /* store unreachable: leave it */ });
  }

  window.abbyShowcase = { run: run, parse: parse, setToken: function (t) { TOKEN = t; } };
  run();
})();
