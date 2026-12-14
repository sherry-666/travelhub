"""Find Wikimedia Commons photos for each trip that hold a clear vertical arc (a curve running top to
bottom, like ")" ), for 9:16 portrait clips. For each trip: search Commons with a few queries, keep large
photos, find the strongest top-to-bottom curve in each, and make a contact sheet of the best ones,
cropped to 9:16 with the curve's apex on the centre line and the curve drawn in red.
Output: cand/<trip>.jpg (sheet) and cand/<trip>.json (numbered candidates with file, licence, author, curve).
"""
import json, os, re, sys, time, urllib.parse, urllib.request
from io import BytesIO
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'cand')
UA = 'GoChinaClipRender/1.0 (picks photos for preview videos; https://commons.wikimedia.org)'
API = 'https://commons.wikimedia.org/w/api.php'
TH = 480          # analysis height
KEEP = 36         # candidates on each sheet

QUERIES = json.load(open(os.path.join(HERE, 'queries.json'), encoding='utf-8'))


def get(url, tries=4):
    for k in range(tries):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read()
        except Exception as e:  # noqa: BLE001
            if k == tries - 1:
                raise
            time.sleep(2 * (k + 1))
            print('  retry', e)


def search(q, limit=40, cat=None):
    extra = f' incategory:"{cat}"' if cat else ''
    params = dict(action='query', format='json', generator='search', gsrnamespace=6,
                  gsrsearch=f'{q} filetype:bitmap{extra}', gsrlimit=limit, prop='imageinfo',
                  iiprop='url|size|mime|extmetadata', iiurlheight=TH * 2)
    data = json.loads(get(API + '?' + urllib.parse.urlencode(params)))
    pages = (data.get('query') or {}).get('pages', {}).values()
    out = []
    for p in pages:
        ii = (p.get('imageinfo') or [{}])[0]
        if ii.get('mime') not in ('image/jpeg', 'image/png'):
            continue
        w, h = ii.get('width', 0), ii.get('height', 0)
        if h < 1900 or w < h * 9 / 16:  # must give a sharp 1080x1920 portrait
            continue
        md = ii.get('extmetadata', {})
        val = lambda k: re.sub('<[^>]+>', '', (md.get(k) or {}).get('value', '')).strip()  # noqa: E731
        lic = val('LicenseShortName')
        if not lic or 'fair use' in lic.lower():
            continue
        out.append(dict(file=p['title'], w=w, h=h, thumb=ii.get('thumburl'), licence=lic,
                        artist=val('Artist')[:120], desc=val('ImageDescription')[:160], query=q, good=bool(cat)))
    return out


def edges(img):
    g = np.asarray(img.convert('L').filter(ImageFilter.GaussianBlur(1.2)), np.float32) / 255
    dx = np.zeros_like(g)
    dx[:, 2:-2] = np.abs(g[:, 4:] - g[:, :-4])
    norm = np.percentile(dx, 99.5, axis=1, keepdims=True) + 0.02
    return np.clip(dx / norm, 0, 1)


def find_arc(img):
    """Best curve x = c + t*v + s*v^2 (v from -0.95 at the top to 0.95 at the bottom), in thumbnail pixels.
    Returns (score, c, t, s). s < 0 bulges left, s > 0 bulges right; |s| > 0 means a real arc."""
    e = edges(img)
    Hh, Ww = e.shape
    win = Hh * 9 / 16
    v = np.linspace(-0.95, 0.95, 77)
    rows = ((v + 1) / 2 * (Hh - 1)).astype(int)
    cs = np.arange(8, Ww - 8, 2, dtype=np.float32)
    best = (0, 0, 0, 0)
    for s in np.linspace(-0.3, 0.3, 13) * win:
        for t in np.linspace(-0.12, 0.12, 7) * win:
            xs = cs[:, None] + t * v[None, :] + s * v[None, :] ** 2
            xi = np.clip(np.round(xs).astype(int), 0, Ww - 1)
            vals = e[rows[None, :], xi]
            inside = (xs >= 0) & (xs < Ww)
            sc = np.where(inside, vals, 0).mean(axis=1)
            # reward curves that hold along the whole height (low share of weak rows)
            sc = sc * (1 - (vals < 0.25).mean(axis=1) * 0.6)
            i = int(np.argmax(sc))
            # a real arc gets a small bonus over a straight edge
            bonus = 1 + 0.25 * min(abs(s) / (0.15 * win), 1)
            if sc[i] * bonus > best[0]:
                best = (float(sc[i] * bonus), float(cs[i]), float(t), float(s))
    return best


def portrait(img, arc):
    """9:16 crop with the curve's apex on the centre line, as (x0, width) in thumbnail pixels."""
    _, c, t, s = arc
    Hh, Ww = img.height, img.width
    win = Hh * 9 / 16
    apex = c - t * t / (4 * s) if abs(s) > 1e-3 and abs(t / (2 * s)) <= 0.95 else c
    x0 = min(max(apex - win / 2, 0), Ww - win)
    return x0, win


def sheet(trip, cands):
    cw, ch, cols = 180, 320, 12
    rows = (len(cands) + cols - 1) // cols
    sh = Image.new('RGB', (cols * cw, rows * (ch + 22)), (20, 20, 20))
    d = ImageDraw.Draw(sh)
    try:
        f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 18)
    except OSError:
        f = None
    for i, c in enumerate(cands):
        img = c.pop('_img')
        x0, win = c['crop']
        tile = img.crop((int(x0), 0, int(x0 + win), img.height)).resize((cw, ch))
        td = ImageDraw.Draw(tile)
        k = cw / win
        _, cc, t, s = c['arc']
        pts = []
        for v in np.linspace(-0.95, 0.95, 40):
            x = (cc + t * v + s * v * v - x0) * k
            y = (v + 1) / 2 * (img.height - 1) * ch / img.height
            pts.append((x, y))
        td.line(pts, fill=(255, 40, 40), width=1)
        X, Y = (i % cols) * cw, (i // cols) * (ch + 22)
        sh.paste(tile, (X, Y))
        d.text((X + 4, Y + ch + 1), f'{i + 1}', fill=(255, 255, 255), font=f)
    sh.save(os.path.join(OUT, f'{trip}.jpg'), quality=82)


def main():
    os.makedirs(OUT, exist_ok=True)
    only = set(sys.argv[1:])
    if not only and os.path.exists(os.path.join(HERE, 'cand_only.txt')):
        only = set(open(os.path.join(HERE, 'cand_only.txt')).read().split())
    for trip, qs in QUERIES.items():
        if only and trip not in only:
            continue
        seen, found = set(), []
        for q in qs:
            res = []
            for cat in ('Quality images', 'Featured pictures on Wikimedia Commons', None):
                try:
                    res += search(q, 30 if cat else 60, cat)
                except Exception as e:  # noqa: BLE001
                    print('search failed', q, cat, e)
            for c in res:
                if c['file'] in seen:
                    continue
                seen.add(c['file'])
                found.append(c)
            time.sleep(0.5)
        print(trip, len(found), 'large photos')
        scored = []
        for c in found:
            try:
                img = Image.open(BytesIO(get(c['thumb']))).convert('RGB')
            except Exception as e:  # noqa: BLE001
                print('  thumb failed', c['file'], e)
                continue
            img = img.resize((max(1, round(img.width * TH / img.height)), TH))
            arc = find_arc(img)
            c['arc'] = arc
            c['crop'] = portrait(img, arc)
            c['score'] = arc[0]
            c['_img'] = img
            scored.append(c)
            time.sleep(0.1)
        # photos Commons reviewers rated as quality or featured come first
        scored.sort(key=lambda c: -(c['score'] + (0.25 if c['good'] else 0)))
        per_q, keep = {}, []
        for c in scored:  # keep variety: at most 5 from any one query
            if per_q.get(c['query'], 0) >= 6:
                continue
            per_q[c['query']] = per_q.get(c['query'], 0) + 1
            keep.append(c)
            if len(keep) >= KEEP:
                break
        for c in scored:
            if c not in keep:
                c.pop('_img', None)
        sheet(trip, keep)
        for i, c in enumerate(keep):
            c['n'] = i + 1
            c.pop('thumb', None)
            c['crop'] = [round(x / TH, 4) for x in c['crop']]  # in units of the photo height
            c['arc'] = [round(c['arc'][0], 3)] + [round(x / TH, 4) for x in c['arc'][1:]]
        json.dump(keep, open(os.path.join(OUT, f'{trip}.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
