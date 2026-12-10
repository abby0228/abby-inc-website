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
    var img = p.featuredImage;
    var alt = (img && img.altText) || (p.vendor + ' ' + info.name);
    return '<figure class="tile tile--live"><div class="tile__ph">' +
      '<img src="' + esc(img.url) + '" width="800" height="800" loading="lazy" decoding="async" alt="' + esc(alt) + '">' +
      '</div><figcaption><span class="tile__brand">' + esc(p.vendor) + '</span>' +
      '<span class="tile__name">' + esc(info.name) + '</span>' +
      (info.spec ? '<span class="tile__spec">' + esc(info.spec) + '</span>' : '') +
      '</figcaption></figure>';
  }

  var QUERY = 'query($q:String!,$n:Int!,$s:ProductSortKeys!) @inContext(country: JP, language: ' + (EN ? 'EN' : 'JA') + ') {' +
    ' products(first:$n, query:$q, sortKey: $s, reverse: true) { nodes {' +
    ' title vendor availableForSale tags' +
    ' featuredImage { url(transform:{maxWidth:800, maxHeight:800}) altText } } } }';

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
    return cached('abby-showcase-' + (EN ? 'en' : 'ja'), function () {
      return ask('tag:' + TAG + ' AND available_for_sale:true', 30).then(function (list) {
        list = list.filter(usable);
        if (list.length >= 12) return list;
        return ask('available_for_sale:true', 60).then(function (all) {
          var seen = {};
          list.forEach(function (p) { seen[p.title] = 1; });
          return list.concat(all.filter(function (p) { return usable(p) && !seen[p.title]; }));
        });
      });
    });
  }

  // new: everything in stock now, newest arrivals first
  function loadNew() {
    return cached('abby-showcase-new-' + (EN ? 'en' : 'ja'), function () {
      return ask('available_for_sale:true', 60, 'CREATED_AT').then(function (all) {
        var seen = {};
        return all.filter(function (p) { if (!usable(p) || seen[p.title]) return false; seen[p.title] = 1; return true; });
      });
    });
  }

  function fill(grid, list) {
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
      var load = grid.getAttribute('data-showcase') === 'new' ? loadNew : loadFeatured;
      return load().then(function (list) { fill(grid, list); addLinks(grid); })
        .catch(function () { /* store unreachable: keep the static tiles */ });
    }));
  }

  window.abbyShowcase = { run: run, parse: parse, setToken: function (t) { TOKEN = t; } };
  run();
})();
