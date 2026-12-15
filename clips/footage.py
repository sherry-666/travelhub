"""Fetch candidate Pexels clips for one trip and make a contact sheet to choose from."""
import json, os, subprocess, urllib.request
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__))
IDS = json.load(open(os.path.join(HERE, 'footage_ids.json')))
OUT = os.path.join(HERE, 'foot'); os.makedirs(OUT, exist_ok=True)
TMP = '/tmp/foot'; os.makedirs(TMP, exist_ok=True)
UA = {'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36'}

def ok(url):
    try:
        r = urllib.request.urlopen(urllib.request.Request(url, method='HEAD', headers=UA), timeout=20)
        return r.status == 200
    except Exception:
        return False

def find(i):
    for size in ('hd_1080_1920', 'uhd_2160_3840', 'hd_720_1280', 'uhd_1440_2560'):
        for fps in (30, 25, 24, 60, 50, 29, 23):
            u = f'https://videos.pexels.com/video-files/{i}/{i}-{size}_{fps}fps.mp4'
            if ok(u): return u
    # Newer clips: follow the public download link and keep it only if it lands on a video file.
    try:
        r = urllib.request.urlopen(urllib.request.Request(f'https://www.pexels.com/download/video/{i}/', headers=UA), timeout=30)
        ct = r.headers.get('Content-Type', '')
        print('  download link ->', r.status, r.geturl()[:120], ct, flush=True)
        if r.status == 200 and ct.startswith('video/') and r.geturl().startswith('https://videos.pexels.com/'):
            r.close(); return r.geturl()
        r.close()
    except Exception as e:
        print('  download link failed:', e, flush=True)
    return None

def probe(p):
    r = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries',
                        'stream=width,height,r_frame_rate:format=duration', '-of', 'json', p], capture_output=True, text=True)
    j = json.loads(r.stdout); s = j['streams'][0]
    return s['width'], s['height'], s['r_frame_rate'], float(j['format']['duration'])

def frame(p, t):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-ss', str(t), '-i', p, '-frames:v', '1',
                          '-vf', 'scale=150:-2', '-f', 'image2pipe', '-vcodec', 'png', '-'], capture_output=True).stdout
    import io
    return Image.open(io.BytesIO(raw)).convert('RGB')

MP = os.path.join(OUT, 'meta.json')
meta = json.load(open(MP)) if os.path.exists(MP) else {}
tiles = []
for group, ids in IDS.items():
    for i in ids:
        if isinstance(i, dict):  # a direct file from another free library, e.g. Pixabay
            u = i['url']; i = i['key']
        else:
            u = find(i)
        print(i, u, flush=True)
        if not u:
            meta[str(i)] = {'group': group, 'url': None}; continue
        p = os.path.join(TMP, f'{i}.mp4')
        if not os.path.exists(p):
            urllib.request.urlretrieve(u, p) if False else open(p, 'wb').write(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=120).read())
        w, h, fr, d = probe(p)
        meta[str(i)] = {'group': group, 'url': u, 'w': w, 'h': h, 'fps': fr, 'dur': round(d, 2)}
        fr3 = [frame(p, d * f) for f in (0.1, 0.5, 0.9)]
        th = fr3[0].height
        tile = Image.new('RGB', (450, th + 22), 'white')
        for k, im in enumerate(fr3): tile.paste(im, (k * 150, 22))
        ImageDraw.Draw(tile).text((4, 4), f'{i}  {group}  {w}x{h} {d:.0f}s', fill='black',
                                  font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 13))
        tiles.append(tile)
json.dump(meta, open(os.path.join(OUT, 'meta.json'), 'w'), indent=1)
cols = 4
H = max(t.height for t in tiles)
for s in range(0, len(tiles), 12):
    part = tiles[s:s + 12]
    rows = (len(part) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * 460, rows * (H + 10)), (230, 230, 230))
    for k, t in enumerate(part): sheet.paste(t, ((k % cols) * 460, (k // cols) * (H + 10)))
    sheet.save(os.path.join(OUT, f'sheet-{"-".join(IDS)}-{s // 12 + 1}.jpg'), quality=82)
raise SystemExit(0)

# Music: find each Pixabay track's mp3 on its page and save it.
import re
MUS = json.load(open(os.path.join(HERE, 'music_f.json')))
MD = os.path.join(HERE, 'music_f'); os.makedirs(MD, exist_ok=True)
mlog = {}
for name, page in MUS.items():
    try:
        html = urllib.request.urlopen(urllib.request.Request(page, headers={**UA, 'Accept': 'text/html', 'Accept-Language': 'en'}), timeout=30).read().decode('utf-8', 'ignore')
        urls = sorted(set(re.findall(r'https://cdn\.pixabay\.com/(?:download/)?audio/[^"\'\s<>\\]+?\.mp3', html)))
        print(name, len(html), urls[:5], flush=True)
        mlog[name] = urls
        if urls:
            data = urllib.request.urlopen(urllib.request.Request(urls[0], headers={**UA, 'Referer': page}), timeout=60).read()
            open(os.path.join(MD, name + '.mp3'), 'wb').write(data)
    except Exception as e:
        print(name, 'ERR', e, flush=True); mlog[name] = str(e)
json.dump(mlog, open(os.path.join(MD, 'log.json'), 'w'), indent=1)
