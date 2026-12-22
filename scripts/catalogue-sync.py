#!/usr/bin/env python3
"""Fills the unlisted jewellery catalogue from the Shopify store. Runs in .github/workflows/news.yml every few hours, or at once from catalogue.yml.

A product is shown when it has the tag "catalogue", is Active and has stock. It leaves the page when it sells,
is no longer Active, or loses the tag. Products tagged sold, reserved, broken or "do not upload" are left out.
Prices, serial numbers and store codes are never requested, so they cannot reach this public repository.
Only counts are printed: the logs are public too.

With no piece to show, or after --close, the page says that nothing is on show. --open brings the pieces back.
The buttons for both are in .github/workflows/catalogue.yml. If Shopify cannot be read, the page stays as it is.

Numbers: 01-40 belong to the printed First Edition and keep its wording and photos. Later pieces get the next
free number and keep it (_partials/catalogue.json). They also need the tag "website-ok", as on the top page:
somebody has looked at the first two photos and no serial number, certificate or stock tag can be read.

Secrets: SHOPIFY_CLIENT_ID and SHOPIFY_CLIENT_SECRET of a Shopify app with read_products only.
Test without the store:  python3 scripts/catalogue-sync.py --from answer.json
"""
import hashlib, io, json, os, re, sys, unicodedata, urllib.parse, urllib.request
from html import escape as E
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOP, TAG, OK_TAG, LEAVE_OUT = 'pdfypy-8e.myshopify.com', 'catalogue', 'website-ok', {'sold', 'reserved', 'broken', 'do not upload'}
PER_RUN = 60   # new photos prepared in one run
STATE = os.path.join(ROOT, '_partials', 'catalogue.json')
FOLDER = os.path.join(ROOT, json.load(open(STATE, encoding='utf-8'))['folder'])
PAGE, IMG = os.path.join(FOLDER, 'index.html'), os.path.join(FOLDER, 'img')
QUERY = '''query($after:String){ products(first:50, after:$after, query:"tag:catalogue status:active", sortKey:CREATED_AT){ pageInfo{hasNextPage endCursor} nodes{
 id title vendor status totalInventory tags material:metafield(namespace:"custom",key:"material"){value} size:metafield(namespace:"custom",key:"size"){value}
 media(first:6, query:"media_type:IMAGE"){nodes{ ... on MediaImage { id image{url} } } } } } }'''
JA = {'BVLGARI': 'ブルガリ', 'BOUCHERON': 'ブシュロン', 'Carrera y Carrera': 'カレライカレラ', 'Cartier': 'カルティエ', 'CHANEL': 'シャネル', 'CHAUMET': 'ショーメ', 'Chopard': 'ショパール',
      'Christian Dior': 'クリスチャン ディオール', 'DAMIANI': 'ダミアーニ', 'FABERGE': 'ファベルジェ', 'FRED': 'フレッド', 'Gimel': 'ギメル', 'GRAFF': 'グラフ', 'GUCCI': 'グッチ', 'Harry Winston': 'ハリー・ウィンストン',
      'HERMES': 'エルメス', 'Louis Vuitton': 'ルイ・ヴィトン', 'MIKIMOTO': 'ミキモト', 'PIAGET': 'ピアジェ', 'PICCHIOTTI': 'ピキョッティ', 'Pomellato': 'ポメラート', 'TASAKI': 'タサキ', 'Tiffany & Co.': 'ティファニー',
      'Van Cleef & Arpels': 'ヴァン クリーフ＆アーペル', 'AUDEMARS PIGUET': 'オーデマ・ピゲ', 'ROLEX': 'ロレックス'}
SHOW = {'HERMES': 'Hermès', 'FABERGE': 'Fabergé'}
KINDS = [('ピアス・イヤリング', 'ピアス|イヤリング'), ('ネックレス', 'ネックレス|ペンダントトップ|ペンダント|チョーカー'), ('ブレスレット', 'ブレスレット|バングル'), ('ブローチ・カフス', 'ブローチ|カフス'), ('リング', 'リング')]
ORDER = ['リング', 'ネックレス', 'ブレスレット', 'ピアス・イヤリング', 'ブローチ・カフス', 'その他']
STONE = '(?:(?:グレー|ホワイト|ブラック|ピンク)?マザーオブパール|マルチカラーストーン|グリーンカルセドニー|カルセドニー|パライバトルマリン|(?:ピンク|グリーン)?トルマリン|(?:ピンク|ブルー|グリーン)?エナメル|(?:ピンク|イエロー)?サファイア|(?:ピンク|ブラック)?ダイヤモンド|ラピスラズリ|ラピス|ロッククリスタル|ロードライトガーネット|ガーネット|ルビー|エメラルド|パール|オニキス|マラカイト|カーネリアン|ターコイズ|オブシディアン|アメジスト|アメシスト|シトリン|クォーツ|クリソプレーズ|アクアマリン|ペリドット|タンザナイト|トパーズ|オパール|サンゴ|ヒスイ|ネフライト|シェル|スピネル|ムーンストーン|マルチ)'
JEWEL_NOT = re.compile('時計|ウォッチ|バッグ|財布|watch|bag|wallet', re.I)
MATERIAL = {'YG': 'イエローゴールド', 'WG': 'ホワイトゴールド', 'PG': 'ピンクゴールド', 'Pt': 'プラチナ', 'SV': 'シルバー', '750': 'ゴールド 18金'}


def key(gid): return hashlib.sha1(gid.split('/')[-1].encode()).hexdigest()[:12]


def fetch(url, data=None, headers=None):
    with urllib.request.urlopen(urllib.request.Request(url, data, headers or {}), timeout=60) as r: return r.read()


def store():
    if '--from' in sys.argv: return json.load(open(sys.argv[sys.argv.index('--from') + 1], encoding='utf-8'))
    cid, sec = os.environ.get('SHOPIFY_CLIENT_ID'), os.environ.get('SHOPIFY_CLIENT_SECRET')
    if not (cid and sec): print('catalogue: no Shopify secrets, nothing done'); sys.exit()
    body = urllib.parse.urlencode({'grant_type': 'client_credentials', 'client_id': cid, 'client_secret': sec}).encode()
    token = json.loads(fetch(f'https://{SHOP}/admin/oauth/access_token', body))['access_token']
    out, after = [], None
    while True:
        ans = json.loads(fetch(f'https://{SHOP}/admin/api/2026-07/graphql.json', json.dumps({'query': QUERY, 'variables': {'after': after}}).encode(), {'Content-Type': 'application/json', 'X-Shopify-Access-Token': token}))
        if ans.get('errors'): raise RuntimeError('Shopify refused the question')
        p = ans['data']['products']; out += p['nodes']
        if not p['pageInfo']['hasNextPage']: return out
        after = p['pageInfo']['endCursor']


def describe(p):
    """カルティエ ラブ ダイヤモンド #51 リング 750YG イエローゴールド 4.1g【保証書】 -> name, type and facts"""
    val = lambda k: ((p.get(k) or {}).get('value') or '').strip()
    t = p['title'].replace('　', ' ')
    acc = [a for a in re.split('[・、/]', ''.join(re.findall('【([^】]*)】', t)).replace('付き', '')) if a]
    t = re.sub('【[^】]*】', '', t).strip()
    ja = JA.get(p['vendor'])
    if ja and t.startswith(ja): t = t[len(ja):]
    elif not ja and ' ' in t: t = t.split(' ', 1)[1]
    metal, _, weight = val('material').partition(' / ')
    m = re.search(r'(\d+(?:\.\d+)?)\s?g\b', t); weight = weight or (m.group(0) if m else '')
    metal = metal or (re.search(r'\b(750/\w+|750[A-Z]{0,2}|K1[048][A-Z]{0,2}|Pt\d{3}|SV\d*)\b', t) or [''])[0]
    m = re.search(r'#\s?\d+(?:\.\d+)?', t); size = val('size') or (m.group(0) if m else '')
    t = re.sub(r'\s(?:750|K1[048]|Pt\d|Pt\b|SV)\S*.*$|\s(?:イエロー|ホワイト|ピンク)?ゴールド.*$|\s\d+(?:\.\d+)?\s?g\b.*$', '', t)
    t = re.sub(r'#\s?\d+(?:\.\d+)?', ' ', t)
    stones = []
    def take(m): stones.append(re.sub(r'\s+', ' ', m.group(0)).strip()); return ' '
    ct = r'(?:\s?\d+(?:\.\d+)?ct)?(?:\s?[D-K]/(?:VVS\d|VS\d|SI\d|IF|FL))?'
    t = re.sub(rf'(?<!\S){STONE}{ct}(?:[・\s]{STONE}{ct})*(?!\S)', take, t)
    kind = next((k for k, r in KINDS if re.search(r, t)), 'その他')
    name = re.sub(r'\s+', ' ', re.sub(r'その他', '', t)).strip(' ・')
    typ = re.search('|'.join(r for _, r in KINDS), name)
    stone = '、'.join(re.split(r'[・\s](?=' + STONE + ')', ' '.join(stones))) if stones else ''
    if typ and name == typ.group(0) and stone: name = re.sub(r'\s.*', '', stone.split('、')[0]) + ' ' + name   # "リング" alone says too little
    spec = [('素材', metal.replace('(', '（').replace(')', '）')), ('重量', weight), ('サイズ', size), ('石', stone),
            ('付属品', '、'.join({'修明': '修理明細', 'CGL': 'CGL鑑別書', '保証書JP': '保証書'}.get(a, a) for a in acc))]
    if '鑑別' not in name and 'シリコン' in p['title']: spec.append(('備考', '重量はシリコンを含みます'))
    return dict(brand=SHOW.get(p['vendor'], p['vendor']), ja=ja or '', name=name, kind=kind, en='', spec=[[a, b] for a, b in spec if b])


def photo(data, out, small):
    """Same look as the printed catalogue: plain background evened out, the piece centred in a square. False if it is not a studio photo."""
    import numpy as np
    from PIL import Image, ImageOps
    from scipy import ndimage as N
    im = ImageOps.exif_transpose(Image.open(io.BytesIO(data))).convert('RGB'); W, H = im.size; s = 700 / max(W, H)
    sm = np.asarray(im.resize((round(W * s), round(H * s)), Image.LANCZOS)).astype(float); h, w, _ = sm.shape
    edge = np.concatenate([sm[:8].reshape(-1, 3), sm[-8:].reshape(-1, 3), sm[:, :8].reshape(-1, 3), sm[:, -8:].reshape(-1, 3)]).mean(1)
    if (edge < 120).mean() > .25: return False   # dark tray, desk or certificate
    y, x = np.mgrid[0:h, 0:w]; x = x / w - .5; y = y / h - .5; B = np.stack([np.ones_like(x), x, y, x * x, y * y, x * y], -1)
    sat = sm.max(2) - sm.min(2); m = (sm.mean(2) > np.percentile(sm.mean(2), 35)) & (sat < np.percentile(sat, 60) + 6)
    for _ in range(6):
        c = np.stack([np.linalg.lstsq(B[m], sm[..., q][m], rcond=None)[0] for q in range(3)], -1); bg = B @ c
        m = N.binary_erosion(np.abs(sm - bg).max(2) < 7, iterations=2)
        if m.mean() < .1: break
    d = np.abs(sm - bg); obj = N.binary_opening((d.max(2) > 30) | ((d.max(2) - d.min(2)) > 11))
    lb, n = N.label(N.binary_dilation(obj, iterations=5))
    box = (0, 0, W, H)
    if n and m.mean() >= .1:
        sz = N.sum(obj, lb, range(1, n + 1)); keep = np.isin(lb, [q + 1 for q in range(n) if sz[q] > .02 * sz.max()]) & obj; ys, xs = np.where(keep)
        box = (xs.min() / s, ys.min() / s, xs.max() / s, ys.max() / s)
    side = min(max(box[2] - box[0], box[3] - box[1]) / .8, W, H)
    left = min(max((box[0] + box[2]) / 2 - side / 2, 0), W - side); top = min(max((box[1] + box[3]) / 2 - side / 2, 0), H - side)
    if box[3] - box[1] > side: top = min(max(box[3] + side * .08 - side, 0), H - side)   # long chains: keep the pendant
    l, t, r, b = (round(v) for v in (left, top, left + side, top + side)); im = im.crop((l, t, r, b))
    im = im.resize((min(1280, r - l),) * 2, Image.LANCZOS)
    if m.mean() >= .1:
        a = np.asarray(im).astype(np.float32); k = a.shape[0]; yy, xx = np.mgrid[0:k, 0:k].astype(np.float32); xx = (l + xx / k * (r - l)) / W - .5; yy = (t + yy / k * (b - t)) / H - .5
        P = [1, xx, yy, xx * xx, yy * yy, xx * yy]
        a = np.stack([a[..., q] * np.clip((241, 240, 238)[q] / np.maximum(sum(p * c[z, q] for z, p in enumerate(P)), 90), .8, 1.5) for q in range(3)], -1)
        im = Image.fromarray(np.clip(a, 0, 255).round().astype('uint8'))
    im.save(out, quality=80, method=4)
    if small: im.resize((640, 640), Image.LANCZOS).save(small, quality=80, method=4)
    return True


def card(it, k):
    n = f"{it['no']:02d}"; nm = it['name']; sp = dict(it['spec'])
    find = ' '.join([it['brand'], it['ja'], nm, it['en'], it['kind'], sp.get('石', ''), sp.get('素材', '')] + [v for a, v in MATERIAL.items() if a in sp.get('素材', '')])
    ask = '/contact/?type=wholesale&amp;item=' + urllib.parse.quote(f"カタログ No.{n} {it['brand']} {nm}")
    dl = ''.join(f'<dt>{E(a)}</dt><dd>{E(b)}</dd>' for a, b in it['spec'])
    return f'''<li class="cat-item" id="no-{n}" data-kind="{E(it['kind'])}" data-brand="{E(it['brand'])}" data-en="{E(it['en'])}" data-img="{' '.join(map(str, it['img']))}" data-find="{E(find)}">
<a class="cat-open" href="#no-{n}"><img src="img/{n}-1-s.webp{it.get('v', '')}" width="640" height="640" alt=""{' loading="lazy"' if k > 7 else ''}><span class="cat-line"><span class="no">{n}</span><span><b>{E(it['brand'])}</b><span class="nm">{E(nm)}</span><span class="mt">{E('　'.join(x for x in (sp.get('素材'), sp.get('重量')) if x))}</span></span></span></a>
<dl class="cat-spec">{dl}</dl><a class="cat-ask" href="{ask}">この商品を問い合わせる</a></li>'''


def write(state):
    shown = sorted((i for i in state['items'] if i['shown'] and state['open']), key=lambda i: i['no'])
    kinds = [k for k in ORDER if any(i['kind'] == k for i in shown)]; brands = sorted({i['brand'] for i in shown}, key=lambda b: unicodedata.normalize('NFKD', b).lower())
    html = open(PAGE, encoding='utf-8').read()
    for name, body in (('items', '\n'.join(card(i, k) for k, i in enumerate(shown))), ('brands', ''.join(f'<option>{E(b)}</option>' for b in brands)),
                       ('kinds', ''.join(f'<button type="button" value="{k}" aria-pressed="false">{k}</button>' for k in kinds)), ('count', f'{len(shown)}点')):
        html, n = re.subn(rf'<!-- @{name} -->.*?<!-- /@{name} -->', lambda _: f'<!-- @{name} -->{body}<!-- /@{name} -->', html, flags=re.S)
        if n != 1: raise RuntimeError(f'catalogue page: the {name} markers are missing')
    html = re.sub(r'data-state="\w+"', f'data-state="{"open" if shown else "closed"}"', html, count=1)
    open(PAGE, 'w', encoding='utf-8').write(html)
    open(STATE, 'w', encoding='utf-8').write(json.dumps(state, ensure_ascii=False, indent=1) + '\n')
    return len(shown)


def main():
    state = json.load(open(STATE, encoding='utf-8'))
    for flag, value in (('--open', True), ('--close', False)):
        if flag in sys.argv: state['open'] = value
    if {'--open', '--close', '--write'} & set(sys.argv): print('catalogue:', write(state), 'piece(s) shown'); return
    wanted = [p for p in store() if TAG in p['tags'] and p['status'] == 'ACTIVE' and p['totalInventory'] > 0 and not LEAVE_OUT & {t.lower() for t in p['tags']} and not JEWEL_NOT.search(p['title'])]
    have = {i['key']: i for i in state['items']}; now = set(); skipped = waiting = done = unchecked = 0
    for p in wanted:
        k = key(p['id']); it = have.get(k)
        if it and it.get('printed'): now.add(k); continue
        if OK_TAG not in p['tags']: unchecked += 1; continue
        pics = [m for m in p['media']['nodes'] if m.get('image')][:2]
        mark = hashlib.sha1(' '.join(m['id'] + m['image']['url'] for m in pics).encode()).hexdigest()[:8]
        new = it or dict(key=k, no=state['next'], img=[], mark='')
        if new['mark'] != mark and done >= PER_RUN:   # a large batch arrives over several runs
            waiting += 1
            if it: now.add(k)
            continue
        if new['mark'] != mark:
            done += 1
            n, got = f"{new['no']:02d}", []
            for m in pics:
                j = len(got) + 1; u = m['image']['url']
                if photo(fetch(u + ('&' if '?' in u else '?') + 'width=2400'), f'{IMG}/{n}-{j}.webp', f'{IMG}/{n}-1-s.webp' if j == 1 else None): got.append(j)
                elif j == 1: break   # the first photo must be the piece itself
            if not got: skipped += 1; continue
            for j in new['img']:
                if j not in got: os.remove(f'{IMG}/{n}-{j}.webp')
            new.update(img=got, mark=mark, v='?' + mark)
        new.update(describe(p))
        if not it: state['items'].append(new); have[k] = new; state['next'] += 1
        now.add(k)
    for i in state['items']: i['shown'] = i['key'] in now
    print('catalogue:', write(state), 'piece(s) shown,', skipped, 'left out because the first photo is missing or not a studio photo,', waiting, 'more in the next run,', unchecked, 'waiting for the website-ok tag')


if __name__ == '__main__':
    try: main()
    except urllib.error.HTTPError as e: sys.exit(f'catalogue: Shopify answered {e.code}; the page was not changed')
    except urllib.error.URLError: sys.exit('catalogue: Shopify could not be reached; the page was not changed')
