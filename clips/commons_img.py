"""Search Wikimedia Commons for still images, save their details and a numbered thumbnail sheet to choose from."""
import json, os, time, io, urllib.request, urllib.parse, urllib.error
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__))
UA = 'GoChinaClipRender/1.0 (finds preview images; https://github.com/sherry-666/travelhub)'
JOB = json.load(open(os.path.join(HERE, 'img_search.json')))
OUT = os.path.join(HERE, 'imgs'); os.makedirs(OUT, exist_ok=True)
FONT = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 14)

def fetch(u, js=True):
    for a in range(6):
        try:
            r = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': UA}), timeout=90).read()
            return json.loads(r) if js else r
        except urllib.error.HTTPError as e:
            if e.code not in (429, 503): print('http', e.code, u[:120]); return None
            time.sleep(10 * (a + 1))
    return None

res = []
seen = set()
for q in JOB['search']:
    time.sleep(2)
    p = {'action': 'query', 'format': 'json', 'iiprop': 'url|size|extmetadata', 'iiurlwidth': 400, 'prop': 'imageinfo'}
    if q.startswith('Category:'):
        p.update({'generator': 'categorymembers', 'gcmtitle': q, 'gcmtype': 'file', 'gcmlimit': 40})
    else:
        p.update({'generator': 'search', 'gsrsearch': q + ' filetype:bitmap', 'gsrnamespace': 6, 'gsrlimit': 30})
    r = fetch('https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode(p))
    for pg in ((r or {}).get('query', {}).get('pages', {}) or {}).values():
        if pg['title'] in seen: continue
        seen.add(pg['title'])
        ii = (pg.get('imageinfo') or [{}])[0]; em = ii.get('extmetadata', {})
        res.append({'n': len(res), 'q': q, 'title': pg['title'], 'url': ii.get('url'), 'thumb': ii.get('thumburl'),
                    'page': ii.get('descriptionurl'), 'w': ii.get('width'), 'h': ii.get('height'),
                    'license': em.get('LicenseShortName', {}).get('value'), 'artist': em.get('Artist', {}).get('value', '')[:200]})
json.dump(res, open(os.path.join(OUT, 'images.json'), 'w'), ensure_ascii=False, indent=1)
tiles = []
for it in res:
    if not it['thumb']: continue
    time.sleep(0.3)
    b = fetch(it['thumb'], js=False)
    if not b: continue
    try: im = Image.open(io.BytesIO(b)).convert('RGB')
    except Exception: continue
    im.thumbnail((300, 220)); t = Image.new('RGB', (304, 244), 'white'); t.paste(im, (2, 22))
    ImageDraw.Draw(t).text((3, 2), f"#{it['n']} {it['w']}x{it['h']} {it['license'] or ''}"[:44], fill='black', font=FONT)
    tiles.append(t)
for s in range(0, len(tiles), 30):
    part = tiles[s:s + 30]; cols = 6; rows = (len(part) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * 304, rows * 244), (220, 220, 220))
    for k, t in enumerate(part): sheet.paste(t, ((k % cols) * 304, (k // cols) * 244))
    sheet.save(os.path.join(OUT, f'sheet-{s // 30 + 1}.jpg'), quality=82)
print(len(res), 'images', len(tiles), 'tiles')
