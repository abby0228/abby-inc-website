#!/usr/bin/env python3
"""Fills the unlisted jewellery catalogue from a Google Sheet. Runs in .github/workflows/news.yml every few hours, or at
once from catalogue.yml.

One row per piece. A row is shown when 表示 is はい and it has 番号, ブランド, 商品名 and a photo. Only the columns named in
COLS and 写真1 / 写真2 are read; 管理番号 and any other column never reach this public repository. A row with a price in it
is left out. Only counts are printed: the logs are public too.

番号 is the piece: 1-40 belong to the printed First Edition, so a number is never used again for another piece.
Photos: Google Drive links ("Anyone with the link") or cdn.shopify.com links. With the photo cells empty, a piece keeps
the photos it already has on the site.

With no piece to show, or after --close, the page says that nothing is on show. --open brings the pieces back.
If the sheet cannot be read, the page stays as it is.

The tab カタログ sits in the website's usual sheet (お知らせ, 記事, 会社情報). Its address is found from the secret NEWS_SHEET:
the published page of that sheet lists its published tabs. The optional secret CATALOGUE_SHEET (the tab's own CSV link)
is used instead when it is set.
Test with a file:   python3 scripts/catalogue-sync.py --from sheet.csv
"""
import csv, hashlib, io, json, os, re, sys, unicodedata, urllib.error, urllib.parse, urllib.request
from html import escape as E
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STATE = os.path.join(ROOT, '_partials', 'catalogue.json')
FOLDER = os.path.join(ROOT, json.load(open(STATE, encoding='utf-8'))['folder'])
PAGE, IMG = os.path.join(FOLDER, 'index.html'), os.path.join(FOLDER, 'img')
TAB = 'カタログ'
PER_RUN = 60   # pieces whose photos are prepared in one run
COLS = ['表示', '番号', 'ブランド', '商品名', '種類', '素材', '重量', 'サイズ', '石', '付属品', '備考']
SPEC = ['素材', '重量', 'サイズ', '石', '付属品', '備考']
JA = {'BVLGARI': 'ブルガリ', 'BOUCHERON': 'ブシュロン', 'Carrera y Carrera': 'カレライカレラ', 'Cartier': 'カルティエ', 'CHANEL': 'シャネル', 'CHAUMET': 'ショーメ', 'Chopard': 'ショパール',
      'Christian Dior': 'クリスチャン ディオール', 'DAMIANI': 'ダミアーニ', 'FABERGE': 'ファベルジェ', 'FRED': 'フレッド', 'Gimel': 'ギメル', 'GRAFF': 'グラフ', 'GUCCI': 'グッチ', 'Harry Winston': 'ハリー・ウィンストン',
      'HERMES': 'エルメス', 'Louis Vuitton': 'ルイ・ヴィトン', 'MIKIMOTO': 'ミキモト', 'PIAGET': 'ピアジェ', 'PICCHIOTTI': 'ピキョッティ', 'Pomellato': 'ポメラート', 'TASAKI': 'タサキ', 'Tiffany & Co.': 'ティファニー',
      'Van Cleef & Arpels': 'ヴァン クリーフ＆アーペル', 'AUDEMARS PIGUET': 'オーデマ・ピゲ', 'ROLEX': 'ロレックス'}
JA = {k.lower(): v for k, v in {**JA, 'Hermès': 'エルメス', 'Fabergé': 'ファベルジェ'}.items()}
ORDER = ['リング', 'ネックレス', 'ブレスレット', 'ピアス・イヤリング', 'ブローチ・カフス', 'その他']
MATERIAL = {'YG': 'イエローゴールド', 'WG': 'ホワイトゴールド', 'PG': 'ピンクゴールド', 'Pt': 'プラチナ', 'SV': 'シルバー', '750': 'ゴールド 18金'}
PRICE = re.compile(r'[¥￥]|\d\s*(?:円|万円|yen|jpy)', re.I)


def fetch(url):
    with urllib.request.urlopen(url, timeout=60) as r: return r.read(25_000_000)


def tab_link():
    """The CSV link of the tab カタログ, or None when that tab is not published."""
    own, news = (os.environ.get(k, '').strip() for k in ('CATALOGUE_SHEET', 'NEWS_SHEET'))
    if own: return own
    m = re.match(r'(https://docs\.google\.com/spreadsheets/d/e/[\w-]+)/pub\?', news)
    if not m: return None
    page = fetch(m[1] + '/pubhtml').decode('utf-8', 'replace')
    page = re.sub(r'\\u([0-9a-fA-F]{4})', lambda c: chr(int(c[1], 16)), page).replace('\\x22', '"').replace('\\/', '/')
    for pattern in (r'name:\s*"([^"]*)"[^{}]*?gid:\s*"(\d+)"', r'id="sheet-button-(?P<g>\d+)"[^>]*>(?:<a[^>]*>)?([^<]*)<'):
        for t in re.finditer(pattern, page):
            name, gid = (t[2], t['g']) if 'g' in t.groupdict() else (t[1], t[2])
            if name.strip() == TAB: return f'{m[1]}/pub?gid={gid}&single=true&output=csv'
    return None


def rows():
    if '--from' in sys.argv: text = open(sys.argv[sys.argv.index('--from') + 1], encoding='utf-8-sig').read()
    else:
        link = tab_link()
        if not link: print('catalogue: no published tab カタログ in the sheet yet, nothing done'); sys.exit()
        if not re.match(r'https://docs\.google\.com/spreadsheets/[^\s"<>]+output=csv', link): sys.exit('catalogue: CATALOGUE_SHEET is not a "Publish to web" CSV link')
        text = fetch(link).decode('utf-8-sig')
    table = list(csv.reader(io.StringIO(text))); first = lambda r: [c.split('\n')[0].strip() for c in r]
    at = next((i for i, r in enumerate(table[:6]) if set(COLS[:4] + ['写真1']) <= set(first(r))), None)
    if at is None: sys.exit('catalogue: this is not the catalogue sheet; the page was not changed')
    col = first(table[at]); out = [dict(zip(col, (re.sub(r'\s+', ' ', c).strip() for c in r))) for r in table[at + 1:]]
    out = [r for r in out if r.get('商品名')]
    if not out: sys.exit('catalogue: the sheet has no pieces at all; the page was not changed')
    return out


def picture(link):
    """The address to download, or None when the link is not a Drive file or a Shopify photo."""
    m = re.match(r'https://(?:drive|docs)\.google\.com/(?:file/d/|open\?id=|uc\?(?:\S*&)?id=)([\w-]{20,})', link)
    if m: return f'https://lh3.googleusercontent.com/d/{m[1]}=w2400'
    if link.startswith('https://cdn.shopify.com/'): return link + ('&' if '?' in link else '?') + 'width=2400'


def photo(data, out, small):
    """Same look as the printed catalogue: plain background evened out, the piece centred in a square."""
    import numpy as np
    from PIL import Image, ImageOps
    from scipy import ndimage as N
    im = ImageOps.exif_transpose(Image.open(io.BytesIO(data))).convert('RGB'); W, H = im.size; s = 700 / max(W, H)
    sm = np.asarray(im.resize((round(W * s), round(H * s)), Image.LANCZOS)).astype(float); h, w, _ = sm.shape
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
    have = {i['no']: i for i in state['items']}; now = set(); left = dict.fromkeys(('no number or number used twice', 'name, brand or photo missing', 'price in the row', 'photo could not be opened', 'photos wait for the next run'), 0); done = 0
    wanted = [r for r in rows() if r.get('表示') == 'はい']; numbers = [r.get('番号', '') for r in wanted]
    for r in wanted:
        num = unicodedata.normalize('NFKC', r['番号'])
        if not re.fullmatch(r'0*[1-9]\d{0,3}', num) or numbers.count(r['番号']) > 1: left['no number or number used twice'] += 1; continue
        if any(PRICE.search(r.get(c, '')) for c in COLS): left['price in the row'] += 1; continue
        links = [r[c] for c in ('写真1', '写真2') if r.get(c)]; no = int(num); it = have.get(no) or dict(no=no, img=[], mark='', en='')
        mark = hashlib.sha1(' '.join(links).encode()).hexdigest()[:8] if links else it.get('mark', '')
        if not r['ブランド'] or not (links or it['img']): left['name, brand or photo missing'] += 1; continue
        if links and mark != it.get('mark'):
            if done >= PER_RUN:
                left['photos wait for the next run'] += 1; continue
            done += 1; n = f'{no:02d}'
            try:
                data = [fetch(picture(u) or 'bad:') for u in links]
                for f in os.listdir(IMG):
                    if re.fullmatch(rf'{n}-\d(-s)?\.webp', f): os.remove(os.path.join(IMG, f))
                for k, d in enumerate(data, 1): photo(d, f'{IMG}/{n}-{k}.webp', f'{IMG}/{n}-1-s.webp' if k == 1 else None)
            except (OSError, ValueError): left['photo could not be opened'] += 1; it['img'], it['mark'] = [k for k in it['img'] if os.path.exists(f'{IMG}/{n}-{k}.webp')], ''; continue
            it.update(img=list(range(1, len(data) + 1)), mark=mark, v='?' + mark)
        kind = r.get('種類', '') if r.get('種類') in ORDER else 'その他'
        it.update(brand=r['ブランド'], ja=JA.get(r['ブランド'].lower(), ''), name=r['商品名'], kind=kind, spec=[[c, r[c]] for c in SPEC if r.get(c)])
        have[no] = it; now.add(no)
    state['items'] = [have[k] for k in sorted(have)]
    for i in state['items']: i['shown'] = i['no'] in now
    print('catalogue:', write(state), 'piece(s) shown;', '; '.join(f'{v} left out: {k}' for k, v in left.items() if v) or 'none left out')


if __name__ == '__main__':
    try: main()
    except urllib.error.URLError: sys.exit('catalogue: the sheet could not be read; the page was not changed')
