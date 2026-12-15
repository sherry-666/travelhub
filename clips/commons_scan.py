"""Download a few Commons videos and make timestamped frame sheets; also search Commons for more terms."""
import json, os, subprocess, glob, time, urllib.request, urllib.parse, urllib.error
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__))
UA = 'GoChinaClipRender/1.0 (finds preview video footage; https://github.com/sherry-666/travelhub)'
OUT = os.path.join(HERE, 'scan'); os.makedirs(OUT, exist_ok=True)
TMP = '/tmp/scan'; os.makedirs(TMP, exist_ok=True)
JOB = json.load(open(os.path.join(HERE, 'scan.json')))
FONT = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 12)

def get(url, path):
    for a in range(5):
        try:
            r = urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=600)
            with open(path, 'wb') as f:
                while True:
                    b = r.read(1 << 20)
                    if not b: break
                    f.write(b)
            return True
        except urllib.error.HTTPError as e:
            print('http', e.code, flush=True); time.sleep(15 * (a + 1))
    return False

for it in JOB.get('scan', []):
    key, url, step = it['key'], it['url'], it.get('step', 5)
    p = os.path.join(TMP, key + os.path.splitext(urllib.parse.urlparse(url).path)[1])
    if not os.path.exists(p) and not get(url, p): print('failed', key); continue
    d = os.path.join(TMP, key + '_f'); os.makedirs(d, exist_ok=True)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-skip_frame', 'nokey', '-i', p, '-vf', f'fps=1/{step},scale=192:-2',
                    '-vsync', 'vfr', os.path.join(d, '%05d.jpg')])
    fs = sorted(glob.glob(os.path.join(d, '*.jpg')))
    if not fs: continue
    im0 = Image.open(fs[0]); w, h = im0.size; cols = 10
    for s in range(0, len(fs), 60):
        part = fs[s:s + 60]; rows = (len(part) + cols - 1) // cols
        sheet = Image.new('RGB', (cols * (w + 4), rows * (h + 18)), 'white'); dr = ImageDraw.Draw(sheet)
        for k, f in enumerate(part):
            x, y = (k % cols) * (w + 4), (k // cols) * (h + 18)
            sheet.paste(Image.open(f), (x, y + 16)); dr.text((x + 2, y + 1), f'{(s + k) * step}s', fill='black', font=FONT)
        sheet.save(os.path.join(OUT, f'{key}-{s // 60 + 1}.jpg'), quality=80)
    print(key, len(fs), 'frames', flush=True)

def api(params):
    u = 'https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode({**params, 'format': 'json'})
    for a in range(6):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': UA}), timeout=60))
        except urllib.error.HTTPError as e:
            if e.code != 429: raise
            time.sleep(10 * (a + 1))
    return {}
res = {}
for t in JOB.get('search', []):
    time.sleep(2)
    r = api({'action': 'query', 'generator': 'search', 'gsrsearch': f'{t} filetype:video', 'gsrnamespace': 6,
             'gsrlimit': 50, 'prop': 'imageinfo', 'iiprop': 'url|size|extmetadata'})
    for pg in (r.get('query', {}).get('pages', {}) or {}).values():
        ii = (pg.get('imageinfo') or [{}])[0]; em = ii.get('extmetadata', {})
        res[pg['title']] = {'term': t, 'url': ii.get('url'), 'w': ii.get('width'), 'h': ii.get('height'), 'dur': ii.get('duration'),
                            'license': em.get('LicenseShortName', {}).get('value'), 'artist': em.get('Artist', {}).get('value', '')[:200],
                            'desc': em.get('ImageDescription', {}).get('value', '')[:300]}
json.dump(res, open(os.path.join(HERE, 'commons_videos2.json'), 'w'), ensure_ascii=False, indent=1)
print(len(res), 'search results')
