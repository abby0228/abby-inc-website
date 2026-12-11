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
    'AUDEMARS PIGUET': 'オーデマ・ピゲ', 'ROLEX': 'ロレックス', 'Gimel': 'ギメル'
  };
  // Photos that have been looked at: no serial number, certificate or stock tag in view. Best one first for each piece.
  // A photo that is not listed here is never shown, unless the product has the store tag "website-ok".
  var OK_TAG = 'website-ok';
  var CHECKED = [
    '38328739889232', '38328739758160', // MIKIMOTO ミキモト 象モチーフ ダイヤモンド 0.03ct ネックレス 750
    '38328739987536', '38328740020304', // TASAKI タサキ パライバトルマリン・ダイヤモンド ネックレス 750WG ホ
    '38328739594320', '38328739627088', // TASAKI タサキ ラベッロ ダイヤモンド 0.20ct ネックレス 750PG
    '38328739201104', '38328739233872', // BVLGARI ブルガリ ブルガリブルガリ ダイヤモンド・オニキス ネックレス 75
    '38347272880208', '38347272912976', // HERMES エルメス シェーヌダンクルハート ネックレス 750PG ピンクゴー
    '38328738644048', '38328738676816', // CHAUMET ショーメ アノー ルビー #52 リング 750YG イエローゴール
    '38328738512976', '38328738578512', // BVLGARI ブルガリ パール・ダイヤモンド イヤリング 750WG ホワイトゴー
    '38328736055376', '38328736120912', // BVLGARI ブルガリ ビーゼロワン #57 リング 750PG ピンクゴールド 
    '38328736612432', '38328736677968', // Van Cleef & Arpels ヴァン クリーフ＆アーペル フラワー ダイヤモンド #47 リング 
    '38328737366096', '38328737398864', // BOUCHERON ブシュロン ルビー・ダイヤモンド ネックレス 750YG イエローゴ
    '38328735498320', '38328735563856', // DAMIANI ダミアーニ エメラルド・ダイヤモンド #56 リング 750WG ホ
    '38328738316368', '38328738381904', // PICCHIOTTI ピキョッティ ダイヤモンド・オニキス #52 リング 750WG ホ
    '38328735105104', '38328735170640', // Cartier カルティエ トリニティ #53 リング 750 ゴールド 9.1g
    '38328737562704', // Gimel ギメル ダイヤモンド 0.471ct #53 リング 750YG イ
    '38304109789264', // Van Cleef & Arpels ヴァン クリーフ＆アーペル ゾディアック ラピス 双子座 ネックレス
    '38304036520016', // Cartier カルティエ ラブアンリミテッド フレキシブル ブレスレット 750P
    '38374087589968', '38374087622736', // Louis Vuitton ルイ・ヴィトン アンプラント #49 リング 750WG ホワイトゴ
    '38334769692752', '38334769725520', // BOUCHERON ブシュロン キャトル ラディアン ピアス 750 ゴールド【箱・保付
    '38328741101648', '38328741134416', // BVLGARI ブルガリ スピガ リング 750YG イエローゴールド【ケース付き】
    '38195619528784', '38195619561552', // BVLGARI ブルガリ バード マルチカラーストーン・ダイヤモンド ブローチ 75
    '38235855192144', '38235855224912', // Tiffany & Co. ティファニー カーブリンク ダイヤモンド ブレスレット 750YG 
    '38235842674768', '38235842707536', // BOUCHERON ブシュロン セルパンボエム ラージ ダイヤモンド ネックレス 750
    '38195650134096', '38195650166864', // Van Cleef & Arpels ヴァン クリーフ＆アーペル ヴィンテージA グレーマザーオブパール・
    '38235843002448', '38235842969680', // Cartier カルティエ ディアマンレジェ ダイヤモンド ピアス 750WG ホワ
    '38198082535504', '38198082601040', // Harry Winston ハリー・ウィンストン リリークラスター 6モチーフ ダイヤモンド ブ
    '38195680837712', // Van Cleef & Arpels ヴァン クリーフ＆アーペル ソナタソリティア ダイヤモンド 1.37
    '38195678904400', // Cartier カルティエ ラブ SM ダイヤモンド 17cm ブレスレット 750
    '38374087131216', '38374087163984', // Van Cleef & Arpels ヴァン クリーフ＆アーペル ヴィンテージA マザーオブパール・ダイヤ
    '38374094569552', '38374094602320', // Cartier カルティエ マイヨンパンテール #51 リング 750WG ホワイト
    '38374095978576', '38374095945808', // Cartier カルティエ C2 #51 リング 750WG ホワイトゴールド 12
    '38195624050768', '38195624083536', // Van Cleef & Arpels ヴァン クリーフ＆アーペル スウィートAパピヨン マザーオブパール 
    '38374095749200', '38374095814736', // Cartier カルティエ トリニティ #56 リング 750 ゴールド 12.2g
    '38374088802384', '38374088835152', // Cartier カルティエ ラブ ハーフダイヤ ダイヤモンド #49 リング 750
    '38374094798928', '38374094831696', // BVLGARI ブルガリ ビーゼロワン 3バンド #49 リング 750WG ホワイ
    '38374095355984', '38374095421520', // Cartier カルティエ C2 #59 リング 750 ゴールド 7.3g
    '38374094372944', '38374094405712', // BVLGARI ブルガリ ビーゼロワン 1バンド マルチカラーストーン #53 リン
    '38374095585360', '38374095618128', // BVLGARI ブルガリ ビーゼロワン 2バンド #52 リング 750WG ホワイ
    '38374088245328', '38374088278096', // Cartier カルティエ ラブ #50 リング 750WG ホワイトゴールド 6.
    '38374095224912', '38374095257680', // Cartier カルティエ ラブ #49 リング 750WG ホワイトゴールド 6.
    '38374095028304', // Cartier カルティエ ラブ #49 リング 750WG ホワイトゴールド 6.
    '38374094209104', // BVLGARI ブルガリ ビーゼロワン 1バンド #49 リング 750WG ホワイ
    '38195668222032', '38195668287568', // Tiffany & Co. ティファニー オープンアトラス #58 リング 750WG ホワイト
    '38374088638544', // Cartier カルティエ ラブ #49 リング 750WG ホワイトゴールド 7g
    '38374088015952', '38374088048720', // Cartier カルティエ ラブ #48 リング 750WG ホワイトゴールド 3.
    '38374087819344', '38374087786576', // Cartier カルティエ ミニラブ ダイヤモンド #47 リング 750YG イエ
    '38374088474704', '38374088441936', // Cartier カルティエ マイヨンパンテール ダイヤモンド #49 リング 750
    '38374087327824', // GUCCI グッチ オクタゴナル #7 リング 750PG ピンクゴールド 2.
    '38196264894544', '38196264960080', // Cartier カルティエ ジュストアンクル #55 リング 750PG ピンクゴー
    '38196261748816', '38196261879888', // Van Cleef & Arpels ヴァン クリーフ＆アーペル ヴィンテージA ピンクエナメル ネックレ
    '38240834256976', // Cartier カルティエ エレファント ダイヤモンド・ルビー・エメラルド ブローチ
    '38240847364176', '38240847396944', // BVLGARI ブルガリ セルペンティ ヴァイパー ダイヤモンド イヤリング 750
  ];
  // the serial on this piece shows in every photo: use our own copy, where it has been smoothed over
  var OWN_COPY = { '38304109789264': '/assets/img/photos/van-cleef-zodiaque-clean-800.webp' };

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

  // stones move from the name to the small line below it, so names stay short and cards line up
  var STONE = '(?:ダイヤモンド|ルビー|サファイア|エメラルド|(?:グレー|ホワイト|ピンク)?マザーオブパール|パール|オニキス|ラピスラズリ|ラピス|マラカイト|カーネリアン|ターコイズ|オブシディアン|マルチカラーストーン|パライバトルマリン|トルマリン|アメシスト|シトリン|トパーズ|(?:ピンク|ブルー|グリーン)?エナメル)';
  var STONES = EN
    ? /\b(?:(?:Gr[ae]y|White|Pink)\s+)?Mother[\s-]of[\s-]Pearl\b|\bMulti[\s-]?colou?red\s+(?:Gem)?stones?\b|\bParaiba\s+Tourmaline\b|\b(?:Pink|Blue|Green)\s+Enamel\b|\b(?:Diamonds?|Rub(?:y|ies)|Sapphires?|Emeralds?|Pearls?|Onyx|Lapis\s+Lazuli|Lapis|Malachite|Carnelian|Turquoise|Obsidian|Tourmaline|Amethyst|Citrine|Topaz|Enamel)\b/gi
    : new RegExp('(^|\\s)(' + STONE + '(?:・' + STONE + ')*)(?=\\s|$)', 'g');

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }

  // "カルティエ ラブ SM ダイヤモンド 17cm ブレスレット 750PG ピンクゴールド 18.8g【保証書】"
  //   -> name "ラブ SM ダイヤモンド ブレスレット", spec "750PG・18.8g"
  function parse(title, vendor) {
    var t = title.replace(/【[^】]*】/g, '').replace(/\([^)]*\)\s*$/, '').trim();
    var spec = [], carat = [], stones = [];
    var size = /リング|\bring\b/i.test(t) && t.match(/#\s?\d+/);
    var ct = t.match(/(\d+\.\d+)\s?ct/i);
    var grade = t.match(/\b([D-K]\/(?:VVS\d|VS\d|SI\d|IF|FL))\b/);
    var metal = t.match(METAL);
    var weight = t.match(/(\d+(?:\.\d+)?)\s?g\b/);
    if (ct || grade) carat.push([ct ? ct[1] + 'ct' : '', grade ? grade[1] : ''].join(' ').trim());
    if (metal) spec.push(metal[1]);
    if (size) spec.push(size[0].replace(/\s/, ''));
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
    name = name.replace(STONES, function (m) { stones.push(m.trim()); return ' '; });
    if (EN) name = name.replace(/(?:\s*[,&・]\s*)+(?=\s|$)|\s+and\s+(?=\s|$)/g, ' ').replace(/\s[,&・]\s/g, ' ');
    spec = [stones.concat(carat).join(stones.length && carat.length ? ' ' : (EN ? ' · ' : '・'))].concat(spec).filter(Boolean);
    if (EN) name = name.replace(/^HERM[EÈ]S\s+/i, '').replace(/\s+\/\s+/g, ' ').replace(/\s+\/\s+/g, ' ');
    else name = name.replace(/(ヴィンテージ|スウィート|マジック|ラッキー)A(?=\s|$)/, '$1 アルハンブラ').replace(/スウィートA(?=パピヨン)/, 'スウィート アルハンブラ ');
    name = name.replace(/\s*\/\s*/g, ' / ').replace(/\s{2,}/g, ' ').replace(/^[\s・\/-]+|[\s・\/-]+$/g, '');
    return { name: name || t, spec: spec.join(EN ? ' · ' : '・') };
  }

  function sized(u, w) { return /^https:\/\/cdn\.shopify/.test(u) ? u.replace(/([?&]width=)\d+/, '$1' + w) : u; }

  function tile(p, i, list, soon) {
    var info = parse(p.title, p.vendor);
    var img = { url: p.images.nodes[0].url, altText: p.featuredImage.altText }, brand = BRAND[p.vendor] || p.vendor;
    var alt = (img && img.altText) || (brand + ' ' + info.name);
    var second = p.images && p.images.nodes[1]; // another angle: loaded only once a mouse pointer is over the piece
    var set = sized(img.url, 400) !== img.url ? ' srcset="' + esc(sized(img.url, 400)) + ' 400w, ' + esc(sized(img.url, 600)) + ' 600w, ' + esc(img.url) + ' 800w" sizes="(max-width: 600px) 46vw, (max-width: 900px) 30vw, 23vw"' : '';
    return '<figure class="tile tile--live" data-type="' + typeOf(p.title) + '" data-brand="' + esc(brand) + '"><div class="tile__ph">' +
      '<img src="' + esc(img.url) + '"' + set + ' width="800" height="1000" ' + (soon ? (i < 2 ? 'fetchpriority="high" ' : '') : 'loading="lazy" ') + 'decoding="async" alt="' + esc(alt) + '">' +
      (second ? '<img class="tile__alt" data-src="' + esc(sized(second.url, 600)) + '" width="800" height="1000" alt="">' : '') +
      '</div><figcaption><span class="tile__brand" lang="en">' + esc(brand) + '</span>' +
      '<span class="tile__name">' + esc(info.name) + '</span>' +
      (info.spec ? '<span class="tile__spec">' + esc(info.spec) + '</span>' : '') +
      '</figcaption></figure>';
  }

  var QUERY = 'query($q:String!,$n:Int!,$s:ProductSortKeys!) @inContext(country: JP, language: ' + (EN ? 'EN' : 'JA') + ') {' +
    ' products(first:$n, query:$q, sortKey: $s, reverse: true) { nodes {' +
    ' title vendor availableForSale tags' +
    ' featuredImage { url(transform:{maxWidth:800}) altText }' +
    ' images(first: 12) { nodes { id url(transform:{maxWidth:800, preferredContentType: WEBP}) small: url(transform:{maxWidth:40}) } } } } }';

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

  // A second safeguard for tagged products: intake photos (dark tray, stock tag in view) have a dark edge, studio
  // photos a light one. Anything dark, or that cannot be measured, is left out.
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

  // keeps the photos that may be shown, and leaves out pieces that have none
  function onlyChecked(list) {
    return Promise.all(list.map(function (p) {
      var all = (p.images && p.images.nodes) || [];
      var ok = all.map(function (i) { var n = String(i.id).split('/').pop(); return { url: OWN_COPY[n] || i.url, at: CHECKED.indexOf(n) }; })
        .filter(function (i) { return i.at > -1; }).sort(function (x, y) { return x.at - y.at; });
      if (ok.length) { p.images.nodes = ok.slice(0, 2); return p; }
      if ((p.tags || []).indexOf(OK_TAG) < 0) return null;
      var first = all.slice(0, 2);
      return Promise.all(first.map(function (i) { return isStudio(i.small); })).then(function (light) {
        if (!light[0]) return null;
        p.images.nodes = light[1] ? first : first.slice(0, 1);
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
    return cached('abby-c6-' + (EN ? 'en' : 'ja'), function () {
      return ask('tag:' + TAG + ' AND available_for_sale:true', 30).then(function (list) {
        list = list.filter(usable);
        if (list.length >= 12) return onlyChecked(list.slice(0, 24));
        return ask('available_for_sale:true', 60).then(function (all) {
          var seen = {};
          list.forEach(function (p) { seen[p.title] = 1; });
          return onlyChecked(list.concat(all.filter(function (p) { return usable(p) && !seen[p.title]; })).slice(0, 24));
        });
      });
    });
  }

  // new: everything in stock now, newest arrivals first
  function loadNew(max) {
    return cached('abby-c6-new-' + max + '-' + (EN ? 'en' : 'ja'), function () {
      return ask('available_for_sale:true', 250, 'CREATED_AT').then(function (all) {
        var seen = {};
        return onlyChecked(all.filter(function (p) { if (!usable(p) || seen[p.title]) return false; seen[p.title] = 1; return true; }).slice(0, max));
      });
    });
  }

  // the selling page shows the newest eight; "show more" or a filter opens the whole list in place.
  // The choice is kept in the address (?type=ring&brand=Cartier).
  var FIRST = 8;
  function fillAll(grid, list) {
    if (!list.length) return; // keep the page's own tiles
    grid.innerHTML = list.map(function (p, i) { return tile(p, i, list); }).join('');
    var more = document.querySelector('[data-stock-more]');
    var open = function () { grid.classList.remove('is-short'); if (more) more.hidden = true; };
    if (more && list.length > FIRST) {
      more.hidden = false;
      more.querySelector('button').addEventListener('click', function () {
        var y = window.scrollY, next = grid.children[FIRST];
        open();
        [].slice.call(grid.children, FIRST).forEach(function (t) { if (t.animate) t.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'ease-out' }); });
        next.tabIndex = -1; next.focus({ preventScroll: true });
        window.scrollTo({ top: y, behavior: 'instant' });
      });
    } else open();
    stockFilter(grid, open);
  }

  function stockFilter(grid, open) {
    var box = document.querySelector('[data-stock-filter]');
    if (!box) return;
    var tiles = [].slice.call(grid.querySelectorAll('.tile')), buttons = [].slice.call(box.querySelectorAll('.filter__btn')), select = box.querySelector('select');
    var q = new URLSearchParams(location.search), type = q.get('type') || 'all', brand = q.get('brand') || '';
    var is = function (t, k, v) { return t.getAttribute('data-' + k) === v; };
    var has = function (f, b) { return tiles.some(function (t) { return (f === 'all' || is(t, 'type', f)) && (!b || is(t, 'brand', b)); }); };
    if (!has(type, brand)) { type = 'all'; brand = ''; }
    if (type !== 'all' || brand) open();
    var show = function () {
      // only what is in stock can be chosen
      var names = {};
      tiles.forEach(function (t) { if (type === 'all' || is(t, 'type', type)) names[t.getAttribute('data-brand')] = 1; });
      if (brand && !names[brand]) brand = '';
      while (select.options.length > 1) select.remove(1);
      Object.keys(names).sort(function (x, y) { return x.localeCompare(y, 'en', { sensitivity: 'base' }); }).forEach(function (n) { select.add(new Option(n, n)); });
      select.value = brand;
      buttons.forEach(function (b) { var f = b.getAttribute('data-f'); b.hidden = !has(f, ''); b.setAttribute('aria-pressed', f === type ? 'true' : 'false'); });
      tiles.forEach(function (t) { t.hidden = !((type === 'all' || is(t, 'type', type)) && (!brand || is(t, 'brand', brand))); if (!t.hidden) t.classList.remove('is-waiting'); });
    };
    var changed = function () {
      open(); show();
      var p = new URLSearchParams(); if (type !== 'all') p.set('type', type); if (brand) p.set('brand', brand);
      history.replaceState(null, '', location.pathname + (String(p) ? '?' + p : ''));
      if (grid.getBoundingClientRect().top < box.getBoundingClientRect().bottom) window.scrollTo({ top: window.scrollY + grid.getBoundingClientRect().top - box.getBoundingClientRect().bottom - 32 }); // the bar is pinned: go back to the first piece
      if (grid.animate) grid.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
    };
    box.addEventListener('click', function (e) { var b = e.target.closest('.filter__btn'); if (b) { type = b.getAttribute('data-f'); changed(); } });
    select.addEventListener('change', function () { brand = select.value; changed(); });
    show();
    box.hidden = false;
  }

  // the second photo is fetched the first time a mouse pointer reaches the piece
  document.addEventListener('pointerover', function (e) {
    if (e.pointerType !== 'mouse') return;
    var t = e.target.closest && e.target.closest('.tile'), alt = t && t.querySelector('.tile__alt[data-src]');
    if (!alt) return;
    alt.onload = function () { alt.classList.add('is-loaded'); };
    alt.src = alt.getAttribute('data-src'); alt.removeAttribute('data-src');
  });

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
      var spec = part('.tile__spec'), item = (part('.tile__brand') + ' ' + part('.tile__name')).trim() + (spec ? (EN ? ' (' + spec + ')' : '（' + spec + '）') : '');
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
      var kind = grid.getAttribute('data-showcase'), job = kind === 'all' ? loadNew(250) : loadFeatured();
      return job.then(function (list) { (kind === 'all' ? fillAll : fill)(grid, list); addLinks(grid); if (window.abbyReveal) window.abbyReveal(grid.querySelectorAll('.tile')); })
        .catch(function () { // store unreachable: keep the static tiles, without filters
          var bar = kind === 'all' && document.querySelector('[data-stock-filter]'); if (bar) bar.remove();
        });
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
