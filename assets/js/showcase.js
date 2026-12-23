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
  // the brand's name in Japanese is sometimes typed without its dot
  var plain = function (s) { return s.replace(/・/g, ''); };
  // Photos that have been looked at: no serial number, certificate or stock tag in view. Best one first for each piece.
  // A photo that is not listed here is never shown, unless the product has the store tag "website-ok".
  var OK_TAG = 'website-ok';
  var HOLD_TAG = 'reserved'; // promised to someone: not shown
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
    // looked at on 2026-12-23, waiting for the owner's yes
    '38493512400976', '38493512433744', // カルティエ トリニティ スリーカラー ピアス 750 ゴールド 9.8g
    '38493513056336', '38493513089104', // ブシュロン ヴィンテージ ロッククリスタル ダイヤモンド ネックレス 750YG イエローゴールド 49.8g
    '38493510762576', '38493510795344', // ハリーウィンストン ハートシェイプクロス ダイヤモンド 0.11ct ネックレス Pt950 プラチナ 6g
    '38493510238288', '38493510271056', // カルティエ パンテール ツァボライト オニキス ネックレス 750YG イエローゴールド 29.7g
    '38493511385168', // ヴァン クリーフ＆アーペル ゾディアック 乙女座 マラカイト ネックレス 750PG ピンクゴールド 54.2g
    '38493511516240', // ハリーウィンストン オーバル サファイア 1.23ct ダイヤモンド #47 リング Pt950 プラチナ 4.1g
    '38493510402128', '38493510434896', // カルティエ シンフォニー ダイヤモンド #52 リング 750YG イエローゴールド 10.8g
    '38452962721872', '38452962754640', // カルティエ ジャンシアン ネックレス 750 ゴールド 50.7g
    '38453309997136', '38453310029904', // ヴァン クリーフ＆アーペル ヴィンテージアルハンブラ 1P オニキス ネックレス 750YG イエローゴールド 5.3g
    '38452749140048', // ティファニー トゥルーバンド #45 リング Pt950 プラチナ 2.6g
    '38452702740560', // ティファニー ミルグレイン #53 リング 750/Pt950 ゴールド/プラチナ 6.1g
    '38452701757520', // ヴァン クリーフ＆アーペル スウィートアルハンブラ 1P マザーオブパール ネックレス 750YG イエローゴールド 2
    '38453230436432', // ヴァン クリーフ＆アーペル マジックアルハンブラ 1P マザーオブパール ネックレス 750WG ホワイトゴールド 10
    '38453353939024', '38453353971792', // エルメス シェーヌダンクル TGM 10コマ ブレスレット SV シルバー 95.4g
    '38452779876432', // クリスチャン ディオール ダイヤモンド #50 リング Pt900 プラチナ 3.1g
    '38453051326544', '38453051359312', // ギメル パヴェ ダイヤモンド 3.085ct #55 リング Pt950 プラチナ 9.2g
    '38453346533456', '38453346566224', // エルメス シェーヌダンクル TGM 10コマ ブレスレット SV シルバー 98.5g
    '38453156970576', '38453156937808', // ヴァン クリーフ＆アーペル ヴィンテージアルハンブラ 1P オニキス ネックレス 750YG イエローゴールド 5.1g
    '38452697301072', '38452697333840', // ヴァン クリーフ＆アーペル ブレスレット 750/SV ゴールド/シルバー 44.2g
    '38452700905552', // ルイ・ヴィトン パンダンティフ クール ネックレス 750PG ピンクゴールド 22.8g
    '38452702314576', '38452702281808', // ブルガリ ビーゼロワン 1バンド #62 リング 750WG ホワイトゴールド 10.3g
    '38452838891600', '38452838858832', // カルティエ トリニティクッション スリーカラー #52 リング 750 ゴールド 8.7g
    '38452698742864', '38452698775632', // ルイ・ヴィトン ヴィヴィエンヌ 2Pダイヤモンド ネックレス 750 ゴールド 19.1g
    '38452702150736', // ティファニー スタッキングバンド #53 リング Pt950 プラチナ 5.8g
    '38453066432592', // ヴァン クリーフ＆アーペル ヴィンテージアルハンブラ 5P ダイヤモンド・グレーマザーオブパール ブレスレット 750P
    '38453287813200', '38453287845968', // カルティエ パンテール ネックレス 750YG イエローゴールド 45.2g
    '38452697661520', // ヴァン クリーフ＆アーペル ヴィンテージアルハンブラ 5P ダイヤモンド・グレーマザーオブパール ブレスレット 750P
    '38453119909968', '38453119877200', // ヴァン クリーフ＆アーペル ヴィンテージアルハンブラ 1P オニキス ネックレス 750YG イエローゴールド 5.1g
    '38453295186000', '38453295218768', // ヴァン クリーフ＆アーペル ヴィンテージアルハンブラ 2025年ホリデー限定 ダイヤモンド・ピンクマザーオブパール ネッ
    '38453359083600', '38453359116368', // タサキ 3連 パール ネックレス SV シルバー 32.8g
    '38452697137232', '38452697170000', // ティファニー センチメンタルハート 3Pダイヤモンド #47 リング Pt950 プラチナ 3.3g
    '38452698415184', '38452698447952', // カルティエ トリニティ ダイヤモンド ネックレス 750/CE ゴールド/セラミック 26g
    '38452701921360', '38452701954128', // ティファニー スタッキングバンド 1Pダイヤモンド #53 リング 750YG イエローゴールド 4.2g
    '38453108080720', '38453108113488', // ヴァン クリーフ＆アーペル ヴィンテージアルハンブラ 5P マラカイト ブレスレット 750YG イエローゴールド 13
    '38452701429840', // カルティエ ラブ #52 リング 750WG ホワイトゴールド 7.3g
    '38452696973392', '38452697006160', // ティファニー ハードウェア スモール ネックレス 750YG イエローゴールド 46.5g
    '38453368225872', '38453368291408', // カルティエ ラブ #58 リング 750WG ホワイトゴールド 8.8g
    '38452897677392', // カルティエ マーキスカット ダイヤモンド #47 リング Pt950 プラチナ 3.8g
    '38453236858960', // ルイ・ヴィトン バーグアルダント ダイヤモンド #48 リング 750WG ホワイトゴールド 4.2g
    '38452697792592', '38452697825360', // ヴァン クリーフ＆アーペル ヴィンテージアルハンブラ 5P マザーオブパール ブレスレット 750YG イエローゴールド
    '38452697989200', '38452698021968', // カルティエ ジュストアンクル #15 ブレスレット 750PG ピンクゴールド 9g
    '38452888764496', '38452888830032', // ヴァン クリーフ＆アーペル ヴィンテージアルハンブラ 20P ロッククリスタル ネックレス 750YG イエローゴールド
    '38453140029520', '38453139996752', // ヴァン クリーフ＆アーペル ヴィンテージアルハンブラ 1P オニキス ネックレス 750YG イエローゴールド 5.1g
    '38453339193424', '38453339160656', // エルメス シェーヌダンクル GM 14コマ ブレスレット SV シルバー 51.8g
    '38452696547408', // ハリー・ウィンストン ペアシェイプ ダイヤモンド 0.71ct E/VVS1 #46 リング Pt950 プラチナ 4.
    '38452812578896', '38452812611664', // カルティエ パンテール ダイヤモンド・エメラルド・オニキス ブレスレット 750WG ホワイトゴールド 45.6g
    '38452703068240', '38452703101008', // タサキ パール・ダイヤモンド 0.01ct ネックレス 750YG イエローゴールド 2.8g
    '38452852883536', '38452852916304', // ヴァン クリーフ＆アーペル スウィートアルハンブラパピヨン マザーオブパール ネックレス 750YG イエローゴールド 
    '38452698218576', // ヴァン クリーフ＆アーペル スウィートパピヨン マザーオブパール ネックレス 750YG イエローゴールド 2.8g
    '38453043298384', '38453043331152', // エルメス クルードフォルジュ ネックレス 750PG ピンクゴールド 33.4g
    '38452698579024', // ハリー・ウィンストン サンフラワーミニ ダイヤモンド・ルビー ネックレス Pt950 プラチナ 4.3g
    '38453658878032', '38453658910800', // ブルガリ パレンテシ ピアス 750YG イエローゴールド 20.8g
    '38453089927248', // ヴァン クリーフ＆アーペル スウィートパピヨン マザーオブパール ブレスレット 750YG イエローゴールド 1.9g
    '38452697497680', '38452697530448', // ティファニー バタフライ ダイヤモンド ネックレス 750YG イエローゴールド 6.8g
    '38452703199312', '38452703232080', // 4℃ ダイヤモンド・マルチストーン ネックレス Pt850 プラチナ 2.1g
    '38491050246224', '38491050278992', // ヴァン クリーフ＆アーペル クールハート 750 ゴールド 10.9g
    '38491050836048', '38491050868816', // カルティエ ダムール LM ダイヤモンド 750 ゴールド 3g
    '38491050672208', '38491050704976', // ヴァン クリーフ＆アーペル ヴィンテージ アルハンブラ ダイヤモンド 750 ゴールド 6.9g
    '38491050115152', '38491050147920', // ブルガリ フィオレヴァー ダイヤモンド ピアス 750 ゴールド 7g
    '38491049132112', '38491049164880', // ショーメ ネックレス 750 ゴールド 6.4g
    '38491049918544', '38491049951312', // ティファニー ドラゴンフライ ダイヤモンド Pt プラチナ 10.5g
    '38491049754704', '38491049787472', // ティファニー バイザヤード ダイヤモンド 750 ゴールド 2.3g
    '38491048902736', // エルメス ヴェルティージュ ダイヤモンド 750 ゴールド 3.5g
    '38491049328720', // カルティエ C2 750 ゴールド 8.2g
    '38491049558096', '38491049525328', // カルティエ トリニティ 750 ゴールド 7.7g
    '38491048509520', // カルティエ ラブ ハーフダイヤ ダイヤモンド 750 ゴールド 8.9g
    '38491048706128', '38491048738896', // ヴァン クリーフ＆アーペル フリヴォル 8フラワー 750 ゴールド 14.3g
    '38491048312912', '38491048345680', // シャネル プリュム ドゥ シャネル ダイヤモンド 750 ゴールド 10.3g
    '38304109428816', // ハリー・ウィンストン ミニループ ダイヤモンド ネックレス Pt950 プラチナ 4.7g
    '38235841101904', '38235841134672', // ブルガリ ドッピオクオーレ ブレスレット 750YG イエローゴールド 30.7g
  ];
  // the serial on this piece shows in every photo: use our own copy, where it has been smoothed over
  var OWN_COPY = { '38304109789264': '/assets/img/photos/van-cleef-zodiaque-clean-800.webp' };

  var NOT_JEWELLERY = /時計|ウォッチ|バッグ|財布|watch|bag|wallet/i;
  var METAL = /\b(750\/(?:SS|SV|CE|Pt\d{3})|750[A-Z]{0,2}|K18[A-Z]{0,2}|K14[A-Z]{0,2}|Pt(?:\d{3})?|SV\d{0,3}|SS)\b/;
  var METAL_WORDS = /(イエロー|ホワイト|ピンク)?ゴールド|プラチナ|シルバー|ステンレス|セラミック|\b(Yellow|White|Pink|Rose)\s+Gold\b|\bGold\b|\bPlatinum\b|\bSilver\b|\bCeramic\b|\bStainless( Steel)?\b/gi;

  // how the store's brand names are written on this site
  var BRAND = { 'HERMES': 'Hermès', 'CHANEL': 'Chanel', 'BOUCHERON': 'Boucheron', 'GRAFF': 'Graff', 'CHAUMET': 'Chaumet', 'PIAGET': 'Piaget',
    'DAMIANI': 'Damiani', 'MIKIMOTO': 'Mikimoto', 'TASAKI': 'Tasaki', 'GUCCI': 'Gucci', 'FRED': 'Fred', 'PICCHIOTTI': 'Picchiotti',
    'AUDEMARS PIGUET': 'Audemars Piguet', 'ROLEX': 'Rolex' };
  // piece types for the filter on the stock page (first match wins: "earring" before "ring")
  var TYPES = [['earrings', /ピアス|イヤリング|earring/i], ['necklace', /ネックレス|ペンダント|necklace|pendant/i], ['bracelet', /ブレス|バングル|bracelet|bangle/i], ['brooch', /ブローチ|brooch/i], ['ring', /リング|指輪|\bring\b/i]];
  function typeOf(title) { for (var i = 0; i < TYPES.length; i++) if (TYPES[i][1].test(title)) return TYPES[i][0]; return 'other'; }

  // English pages: names for pieces that have no English title in the store yet. A piece whose title is still Japanese
  // and is not listed here waits until the store has its English title.
  var EN_NAMES = {
    '7531356946512': 'Trinity Three-Colour Earrings', '7531356618832': 'Vintage Rock Crystal Diamond Necklace',
    '7531356258384': 'Heart-Shaped Cross Diamond 0.11ct Necklace', '7531356094544': 'Panthère Tsavorite Onyx Necklace',
    '7531355766864': 'Zodiaque Virgo Malachite Necklace', '7531355471952': 'Oval Sapphire 1.23ct Diamond Ring', '7531355045968': 'Symphony Diamond Ring'
  };
  // and the store's machine-made English put right
  var EN_TIDY = [[/\bGimmel\b/, 'Gimel'], [/Juste Ancre/, 'Juste un Clou'], [/Coudre Forger/, 'Clou de Forge'], [/Guimpe/, 'Gentiane'], [/Coeur Heart/, 'Cœur'], [/Chaine d'Ancre/, "Chaîne d'Ancre"],
    [/\bGray\b/, 'Grey'], [/Color\b/, 'Colour'], [/Multicolored/, 'Multicoloured'], [/\b(\d+)(?:P|-Piece)\b(?= (?:Onyx|Mother|Malachite|Rock|Diamond Gr))/, '$1-Motif'], [/\b1P (?=Diamond)/, ''], [/\b(\d)-(?:Prong|Piece) (?=Diamond)/, '$1-Stone ']];
  // pieces whose title does not say what they are (seen on their photos)
  var RINGS = ['7523299786832', '7523299393616', '7523299328080', '7523299295312', '7523299197008', '7523299131472', '7523299065936'], NECKLACES = ['7523299721296', '7523299688528', '7523299524688', '7523299459152'];
  function named(p) {
    var id = pieceId(p), word = RINGS.indexOf(id) > -1 ? (EN ? ' Ring ' : ' リング ') : NECKLACES.indexOf(id) > -1 ? (EN ? ' Necklace ' : ' ネックレス ') : '';
    if (word && typeOf(p.title) === 'other') p.title = p.title.replace(METAL, function (x) { return word + x; });
    return p;
  }
  function english(p) {
    if (!EN) return p;
    var id = pieceId(p), jp = /[\u3040-\u30ff\u4e00-\u9fff]/;
    if (EN_NAMES[id] && jp.test(p.title)) p.title = p.vendor + ' ' + EN_NAMES[id] + ' ' + [(p.title.match(/#\s?\d+/) || [])[0], (p.title.match(METAL) || [])[0], (p.title.match(/\d+(?:\.\d+)?g/) || [])[0]].filter(Boolean).join(' ');
    EN_TIDY.forEach(function (r) { p.title = p.title.replace(r[0], r[1]); });
    if (p.featuredImage && jp.test(p.featuredImage.altText || '')) p.featuredImage.altText = '';
    return jp.test(p.title) ? null : p;
  }

  // stones move from the name to the small line below it, so names stay short and cards line up
  var STONE = '(?:\\d+P)?(?:ダイヤモンド|ルビー|サファイア|エメラルド|(?:グレー|ホワイト|ピンク)?マザーオブパール|パール|オニキス|ラピスラズリ|ラピス|マラカイト|カーネリアン|ターコイズ|オブシディアン|マルチカラーストーン|パライバトルマリン|トルマリン|アメシスト|シトリン|トパーズ|ロッククリスタル|ツァボライト|マルチストーン|(?:ピンク|ブルー|グリーン)?エナメル)';
  var STONES = EN
    ? /\b(?:(?:Gr[ae]y|White|Pink)\s+)?Mother[\s-]of[\s-]Pearl\b|\bMulti[\s-]?colou?red\s+(?:Gem)?stones?\b|\bParaiba\s+Tourmaline\b|\b(?:Pink|Blue|Green)\s+Enamel\b|\b(?:Diamonds?|Rub(?:y|ies)|Sapphires?|Emeralds?|Pearls?|Onyx|Lapis\s+Lazuli|Lapis|Malachite|Carnelian|Turquoise|Obsidian|Tourmaline|Amethyst|Citrine|Topaz|Rock\s+Crystal|Tsavorite|Enamel)\b/gi
    : new RegExp('(^|\\s)(' + STONE + '(?:・' + STONE + ')*)(?=\\s|$)', 'g');

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }

  // "カルティエ ラブ SM ダイヤモンド 17cm ブレスレット 750PG ピンクゴールド 18.8g【保証書】"
  //   -> name "ラブ SM ダイヤモンド ブレスレット", spec "750PG・18.8g"
  function parse(title, vendor) {
    var t = title.replace(/【[^】]*】|\[[^\]]*\]/g, '').replace(/\([^)]*\)\s*$/, '').trim();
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
    else if (prefix && name.indexOf(plain(prefix)) === 0) name = name.slice(plain(prefix).length);
    // English titles shorten the brand ("Bvlgari", "Tiffany"): strip the full name, or its first word
    var lower = name.toLowerCase();
    var first = vendor.split(/\s/)[0].toLowerCase();
    if (lower.indexOf(vendor.toLowerCase()) === 0) name = name.slice(vendor.length);
    else if (first.length > 3 && lower.indexOf(first) === 0) name = name.slice(first.length);
    else if (lower.indexOf('bvlgari') === 0) name = name.slice(7);
    name = name.replace(/その他|\bOther\b/g, '');
    name = name.replace(STONES, function (m) { stones.push(m.trim()); return ' '; });
    if (EN) name = name.replace(/(?:\s*[,&・]\s*)+(?=\s|$)|\s+and\s+(?=\s|$)/g, ' ').replace(/\s[,&・]\s/g, ' ');
    // the carat belongs to the stone it is written after
    var owner = 0;
    stones.forEach(function (s, i) { var n = ct ? t.indexOf(s) : -1; if (n > -1 && n < ct.index) owner = i; });
    if (carat.length) { if (stones.length) stones[owner] += ' ' + carat[0]; else stones.push(carat[0]); }
    var gems = stones.join(EN ? ' · ' : '・');
    spec = [gems].concat(spec).filter(Boolean);
    if (EN) name = name.replace(/^HERM[EÈ]S\s+/i, '').replace(/\s+\/\s+/g, ' ').replace(/\s+\/\s+/g, ' ');
    else name = name.replace(/(ヴィンテージ|スウィート|マジック|ラッキー)A(?=\s|$)/, '$1 アルハンブラ').replace(/スウィートA(?=パピヨン)/, 'スウィート アルハンブラ ');
    name = name.replace(/\s*\/\s*/g, ' / ').replace(/\s{2,}/g, ' ').replace(/^[\s,・\/-]+|[\s,・\/-]+$/g, '').replace(/\s+,/g, ',');
    return {
      name: name || t, spec: spec.join(EN ? ' · ' : '・'),
      facts: { stones: gems, metal: metal ? metal[1] : '', size: size ? size[0].replace(/\s/, '') : '', weight: weight ? weight[1] + 'g' : '' }
    };
  }

  // ---------- one piece, opened over the page: photos, facts and an enquiry that already names it ----------
  var T = EN
    ? { open: 'See details', close: 'Close', prev: 'Previous', next: 'Next', stones: 'Stones', metal: 'Metal', size: 'Size', weight: 'Weight', price: 'Price', quote: 'Quoted individually', ask: 'Ask about this piece', photo: 'Photo ', photos: 'Photos', count: function (n) { return n + (n === 1 ? ' piece' : ' pieces'); }, clear: 'Clear filters', examples: 'Examples of our pieces' }
    : { open: '詳しく見る', close: '閉じる', prev: '前へ', next: '次へ', stones: '宝石', metal: '素材', size: 'サイズ', weight: '重量', price: '価格', quote: '個別にお見積り', ask: 'この商品について問い合わせる', photo: '写真 ', photos: '商品写真', count: function (n) { return n + '点'; }, clear: '絞り込みを解除', examples: 'お取扱いの一例' };
  var PIECES = {}, view = null, at = null, pushed = false;
  function pieceId(p) { return String(p.id || '').replace(/\D/g, ''); }
  function remember(list) { list.forEach(function (p) { PIECES[pieceId(p)] = p; }); }
  function tell(action, p) { // visitor statistics: which piece, never who
    document.dispatchEvent(new CustomEvent('abby:piece', { detail: { action: action, id: pieceId(p), brand: BRAND[p.vendor] || p.vendor, type: typeOf(p.title) } }));
  }
  function neighbours() { // the pieces on the page now, in order
    return [].filter.call(document.querySelectorAll('.tile[data-piece]'), function (t) { return !t.hidden && t.offsetParent && PIECES[t.getAttribute('data-piece')]; }).map(function (t) { return t.getAttribute('data-piece'); });
  }
  function build() {
    view = document.createElement('dialog');
    view.className = 'piece'; view.setAttribute('aria-labelledby', 'piece-name');
    view.innerHTML = '<div class="piece__bar"><span><button type="button" data-go="-1">' + T.prev + '</button><button type="button" data-go="1">' + T.next + '</button></span><button type="button" data-close>' + T.close + '</button></div>' +
      '<div class="piece__in"><div class="piece__pics"><div class="piece__shots" tabindex="0" role="group" aria-label="' + T.photos + '"></div><div class="piece__thumbs"></div></div>' +
      '<div class="piece__info"><p class="piece-brand" lang="en"></p><h2 id="piece-name"></h2><dl class="spec"></dl><p class="actions-row"><a class="btn"></a></p></div></div>';
    document.body.appendChild(view);
    var shots = view.querySelector('.piece__shots'), thumbs = view.querySelector('.piece__thumbs');
    view.addEventListener('click', function (e) {
      if (e.target === view || e.target.closest('[data-close]')) return view.close();
      var go = e.target.closest('[data-go]'), th = e.target.closest('.piece__thumbs button');
      if (go) step(+go.getAttribute('data-go'));
      if (th) shots.scrollTo({ left: shots.clientWidth * [].indexOf.call(thumbs.children, th), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
      if (e.target.closest('.btn')) tell('enquiry', PIECES[at]);
    });
    view.addEventListener('keydown', function (e) {
      if (e.target === shots && shots.children.length > 1) return; // the arrows move the photos there
      if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1);
    });
    shots.addEventListener('scroll', function () {
      var n = Math.round(shots.scrollLeft / (shots.clientWidth || 1));
      [].forEach.call(thumbs.children, function (b, i) { b.setAttribute('aria-current', i === n ? 'true' : 'false'); });
    }, { passive: true });
    view.addEventListener('close', function () {
      document.documentElement.classList.remove('is-viewing');
      if (pushed) { pushed = false; history.back(); } else if (/^#piece-/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
      var t = document.querySelector('.tile[data-piece="' + at + '"] .tile__open');
      if (t && t.offsetParent) t.focus({ preventScroll: true });
      at = null;
    });
  }
  function draw(id) {
    var p = PIECES[id], info = parse(p.title, p.vendor), brand = BRAND[p.vendor] || p.vendor, f = info.facts, name = brand + ' ' + info.name, many = p.images.nodes.length > 1;
    at = id;
    view.querySelector('.piece__shots').innerHTML = p.images.nodes.map(function (n, i) { return '<img src="' + esc(n.url) + '" width="800" height="800" alt="' + esc(name + (many ? ' ' + T.photo + (i + 1) : '')) + '">'; }).join('');
    view.querySelector('.piece__shots').scrollLeft = 0;
    var thumbs = view.querySelector('.piece__thumbs');
    thumbs.hidden = !many;
    thumbs.innerHTML = many ? p.images.nodes.map(function (n, i) { return '<button type="button" aria-label="' + T.photo + (i + 1) + '" aria-current="' + (i ? 'false' : 'true') + '"><img src="' + esc(sized(n.url, 160)) + '" width="80" height="80" alt=""></button>'; }).join('') : '';
    view.querySelector('.piece-brand').textContent = brand;
    view.querySelector('h2').textContent = info.name;
    view.querySelector('.spec').innerHTML = [[T.stones, f.stones], [T.metal, f.metal], [T.size, f.size], [T.weight, f.weight], [T.price, T.quote]].filter(function (r) { return r[1]; }).map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('');
    var a = view.querySelector('.btn');
    a.textContent = T.ask;
    a.href = (EN ? '/en' : '') + '/contact/?type=wholesale&item=' + encodeURIComponent([name, [f.metal, f.size, f.weight].filter(Boolean).join(EN ? ' · ' : '・')].filter(Boolean).join(EN ? ', ' : ' ').slice(0, 120));
    var one = neighbours().length < 2;
    [].forEach.call(view.querySelectorAll('[data-go]'), function (b) { b.hidden = one; });
    tell('open', p);
  }
  function openPiece(id, fromLink) {
    if (!PIECES[id] || !window.HTMLDialogElement) return;
    if (!view) build();
    draw(id);
    if (!fromLink) { history.pushState(null, '', '#piece-' + id); pushed = true; }
    document.documentElement.classList.add('is-viewing');
    if (!view.open) view.showModal();
    view.scrollTop = 0;
  }
  function step(n) {
    var ids = neighbours(), i = ids.indexOf(at);
    if (ids.length < 2) return;
    draw(ids[(i + n + ids.length) % ids.length]);
    history.replaceState(null, '', '#piece-' + at);
    view.scrollTop = 0;
  }
  function fromAddress() { var m = /^#piece-(\d+)$/.exec(location.hash); if (m && at !== m[1]) openPiece(m[1], true); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.tile__open');
    if (b) openPiece(b.closest('.tile').getAttribute('data-piece'));
  });
  window.addEventListener('popstate', function () {
    if (view && view.open && !/^#piece-/.test(location.hash)) { pushed = false; view.close(); } else fromAddress(); // the phone's back button closes the piece
  });

  function sized(u, w) { return /^https:\/\/cdn\.shopify/.test(u) ? u.replace(/([?&]width=)\d+/, '$1' + w) : u; }

  function tile(p, i, list, soon) {
    var info = parse(p.title, p.vendor);
    var img = { url: p.images.nodes[0].url, altText: p.featuredImage.altText }, brand = BRAND[p.vendor] || p.vendor;
    var alt = (img && img.altText) || (brand + ' ' + info.name);
    var second = p.images && p.images.nodes[1]; // another angle: loaded only once a mouse pointer is over the piece
    var set = sized(img.url, 400) !== img.url ? ' srcset="' + esc(sized(img.url, 400)) + ' 400w, ' + esc(sized(img.url, 600)) + ' 600w, ' + esc(img.url) + ' 800w" sizes="(max-width: 600px) 46vw, (max-width: 900px) 30vw, 23vw"' : '';
    return '<figure class="tile tile--live" data-type="' + typeOf(p.title) + '" data-brand="' + esc(brand) + '" data-piece="' + pieceId(p) + '"><div class="tile__ph">' +
      '<img src="' + esc(img.url) + '"' + set + ' width="800" height="1000" ' + (soon ? (i < 2 ? 'fetchpriority="high" ' : '') : 'loading="lazy" ') + 'decoding="async" alt="' + esc(alt) + '">' +
      (second ? '<img class="tile__alt" data-src="' + esc(sized(second.url, 600)) + '" width="800" height="1000" alt="">' : '') +
      '</div><figcaption><span class="tile__brand" lang="en">' + esc(brand) + '</span>' +
      '<span class="tile__name">' + esc(info.name) + '</span>' +
      (info.spec ? '<span class="tile__spec">' + esc(info.spec) + '</span>' : '') +
      '<button type="button" class="link tile__open" aria-haspopup="dialog">' + T.open + '<span class="visually-hidden"> ' + esc(brand + ' ' + info.name) + '</span></button>' +
      '</figcaption></figure>';
  }

  var QUERY = 'query($q:String!,$n:Int!,$s:ProductSortKeys!) @inContext(country: JP, language: ' + (EN ? 'EN' : 'JA') + ') {' +
    ' products(first:$n, query:$q, sortKey: $s, reverse: true) { nodes {' +
    ' id title vendor availableForSale tags' +
    ' featuredImage { url(transform:{maxWidth:800}) altText }' +
    ' images(first: 12) { nodes { id url(transform:{maxWidth:800, preferredContentType: WEBP}) small: url(transform:{maxWidth:40}) } } } } }';

  function ask(q, n, sort) {
    return fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Shopify-Storefront-Access-Token': TOKEN },
      body: JSON.stringify({ query: QUERY, variables: { q: q, n: n, s: sort || 'PRICE' } })
    }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) { return ((j.data && j.data.products && j.data.products.nodes) || []).map(english).filter(Boolean).map(named); });
  }

  function usable(p) {
    return p.availableForSale && p.featuredImage && p.vendor && (p.tags || []).indexOf(HOLD_TAG) < 0 &&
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
      if (ok.length) { p.images.nodes = ok.slice(0, 6); return p; }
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
    return cached('abby-c10-' + (EN ? 'en' : 'ja'), function () {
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
    return cached('abby-c10-new-' + max + '-' + (EN ? 'en' : 'ja'), function () {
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
    var line = document.createElement('p');
    line.className = 'stock-count';
    line.innerHTML = '<span role="status"></span><button type="button" class="link more-btn" hidden>' + T.clear + '</button>';
    box.after(line);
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
      line.firstChild.textContent = T.count(tiles.filter(function (t) { return !t.hidden; }).length);
      line.lastChild.hidden = type === 'all' && !brand;
    };
    line.lastChild.addEventListener('click', function () { type = 'all'; brand = ''; changed(); box.querySelector('.filter__btn').focus({ preventScroll: true }); });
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

  function run() {
    var grids = document.querySelectorAll('[data-showcase]');
    if (!TOKEN || !grids.length || !window.fetch) return Promise.resolve();
    return Promise.all(Array.prototype.map.call(grids, function (grid) {
      var kind = grid.getAttribute('data-showcase'), job = kind === 'all' ? loadNew(250) : loadFeatured();
      return job.then(function (list) { if (!list.length) throw new Error('empty'); remember(list); (kind === 'all' ? fillAll : fill)(grid, list); if (window.abbyReveal) window.abbyReveal(grid.querySelectorAll('.tile')); fromAddress(); })
        .catch(function () { // store unreachable: keep the page's own tiles, call them examples, and leave out the filters
          var bar = kind === 'all' && document.querySelector('[data-stock-filter]'); if (bar) bar.remove();
          var box = grid.closest('section'), h = box && box.querySelector('h2');
          if (h) h.textContent = T.examples;
          [].forEach.call(box ? box.querySelectorAll('[data-live-only]') : [], function (e) { e.hidden = true; });
        });
    }));
  }

  window.abbyShowcase = { run: run, parse: parse, setToken: function (t) { TOKEN = t; } };
  run();
})();
