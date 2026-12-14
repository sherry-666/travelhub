"""Render each Find my trip reveal clip as a 10-second MP4 in a "one line" film style:
- every shot is framed so the photo's horizon (its strongest full-width line) sits on the same line, 50.5% down;
- hard cuts only, placed on the music's own onsets, getting quicker toward the end;
- each photo is used twice (wide and a closer detail), with a slow push-in anchored on the line;
- one gentle film grade, vignette and grain for all 13 trips;
- the trip's name appears once, in a thin serif, sitting on the line of the last shot, the Chinese name under it.
Input: clips.json. Output: out/<trip>.mp4 and out/credits.txt.
Usage: python3 render.py [trip ...]
"""
import hashlib, json, os, subprocess, sys, time, urllib.parse, urllib.request
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'out')
UA = 'GoChinaClipRender/1.0 (renders preview videos; https://commons.wikimedia.org)'
W, H, FPS, LENGTH = 1920, 1080, 24, 10.0
LINE = 0.505  # where every horizon sits, as a share of the frame height
TITLE_AT = {'shanghai': 'low', 'chongqing': 'low'}  # where the name goes when the calmest band is still busy
HERO = {'guiyang': 1, 'shanghai': 1, 'xian': 2, 'chongqing': 1, 'yunnan': 3, 'hainan': 1}  # which photo holds the name at the end, when it isn't the first
FONT_EN = ['/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf',
           '/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf']
FONT_ZH = ['/usr/share/fonts/opentype/noto/NotoSerifCJK-Regular.ttc',
           '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc']


# ---------- sources ----------

def fetch(url, path):
    for attempt in range(4):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=90) as r, open(path, 'wb') as f:
                f.write(r.read())
            return
        except Exception as e:  # noqa: BLE001
            if attempt == 3:
                raise
            print('  retry', url[:90], e)
            time.sleep(3 * (attempt + 1))


def commons(name, width=None):
    name = name.removeprefix('File:').replace(' ', '_')
    url = 'https://commons.wikimedia.org/w/index.php?title=Special:FilePath/' + urllib.parse.quote(name)
    return url + (f'&width={width}' if width else '')


def mp3_copy(name):
    name = name.removeprefix('File:').replace(' ', '_')
    h = hashlib.md5(name.encode()).hexdigest()
    q = urllib.parse.quote(name)
    return f'https://upload.wikimedia.org/wikipedia/commons/transcoded/{h[0]}/{h[:2]}/{q}/{q}.mp3'


def sources(clip, src):
    os.makedirs(src, exist_ok=True)
    imgs = []
    for k, p in enumerate(clip['photos']):
        path = os.path.join(src, f'photo-{k}.jpg')
        if not os.path.exists(path):
            fetch(commons(p['file'], 2560), path)
            time.sleep(0.5)
        imgs.append(path)
    music = os.path.join(src, 'music.mp3')
    if not os.path.exists(music):
        ext = os.path.splitext(clip['music']['file'])[1].lower()
        if ext == '.mp3':
            fetch(commons(clip['music']['file']), music)
        else:
            try:
                fetch(mp3_copy(clip['music']['file']), music)
            except Exception:  # noqa: BLE001
                music = os.path.join(src, 'music' + ext)
                fetch(commons(clip['music']['file']), music)
    return imgs, music


# ---------- looking at a photo ----------

def luma(a):
    return a[..., 0] * 0.2126 + a[..., 1] * 0.7152 + a[..., 2] * 0.0722


def blur1d(v, r):
    k = np.ones(2 * r + 1) / (2 * r + 1)
    return np.convolve(np.pad(v, r, mode='edge'), k, mode='valid')


def horizon(img):
    """Height (0-1) of the strongest line that runs across most of the width, or None."""
    small = np.asarray(img.convert('RGB').resize((480, max(2, round(480 * img.height / img.width)))), np.float32) / 255
    g = luma(small)
    g = np.asarray(Image.fromarray((g * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.5)), np.float32) / 255
    dy = np.abs(g[3:] - g[:-3])
    # a horizon is strong across the width, so take a low percentile per row, not the mean
    row = blur1d(np.percentile(dy, 40, axis=1), 2)
    n = len(row)
    lo, hi = int(n * 0.18), int(n * 0.82)
    band = row[lo:hi]
    if band.size == 0:
        return None
    i = int(np.argmax(band))
    peak, base = band[i], np.median(row) + 1e-4
    if peak / base < 2.2 or peak < 0.025:
        return None
    return (lo + i + 1.5) / n


def interest_x(img, hy):
    """Horizontal position (0-1) with the most detail, near the horizon band when there is one."""
    small = np.asarray(img.convert('L').resize((240, max(2, round(240 * img.height / img.width)))), np.float32)
    gx = np.abs(np.diff(small, axis=1))[:-1]
    gy = np.abs(np.diff(small, axis=0))[:, :-1]
    e = gx + gy
    if hy is not None:
        y = int(hy * e.shape[0])
        e = e[max(0, y - e.shape[0] // 4):y + 2]
    col = blur1d(e.sum(axis=0), 20)
    n = len(col)
    col[: int(n * 0.2)] = 0
    col[int(n * 0.8):] = 0
    return (int(np.argmax(col)) + 0.5) / n


def grade(img):
    """One film grade for every photo: softer contrast, lifted blacks, a little less colour,
    cool shadows and warm highlights."""
    a = np.asarray(img.convert('RGB'), np.float32) / 255
    y = luma(a)[..., None]
    lo, hi = np.percentile(y, 1), np.percentile(y, 99.3)
    a = np.clip((a - lo) / max(hi - lo, 0.2), 0, 1)  # use the full range first
    y = luma(a)[..., None]
    a = y + (a - y) * 0.88
    a = np.clip(a, 0, 1)
    s = a * a * (3 - 2 * a)
    a = 0.55 * a + 0.45 * s
    a = 0.035 + a * 0.935
    y = luma(a)[..., None]
    shadow, light = np.clip(1 - y * 2, 0, 1), np.clip(y * 2 - 1, 0, 1)
    a = a + shadow * np.array([-0.012, 0.004, 0.022]) + light * np.array([0.018, 0.008, -0.014])
    return Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))


# ---------- framing ----------

def frame_box(img, hy, zoom, fx):
    """Crop box (x0, y0, w, h) in the photo for a 16:9 frame with the horizon on the line."""
    Ws, Hs = img.size
    if Ws / Hs > W / H:
        bh, bw = Hs, Hs * W / H
    else:
        bw, bh = Ws, Ws * H / W
    if hy is not None:
        y = hy * Hs
        fit = min(bh, y / LINE, (Hs - y) / (1 - LINE))
        zoom = max(zoom, min(bh / max(fit, 1), 1.45))
    cw, ch = bw / zoom, bh / zoom
    x0 = min(max(fx * Ws - cw / 2, 0), Ws - cw)
    if hy is not None:
        y0 = hy * Hs - LINE * ch
    else:
        y0 = Hs * 0.5 - ch / 2
    y0 = min(max(y0, 0), Hs - ch)
    return x0, y0, cw, ch


def shot_frames(img, box, n, push, drift):
    """n frames of a slow push-in anchored on the line point, with a slight sideways drift."""
    x0, y0, cw, ch = box
    ax, ay = x0 + cw / 2, y0 + ch * LINE
    Ws, Hs = img.size
    for f in range(n):
        t = f / max(n - 1, 1)
        e = 1 - (1 - t) ** 2  # eases out
        s = 1 + push * e
        w, h = cw / s, ch / s
        bx = ax - w / 2 + drift * cw * (e - 0.5)
        by = ay - h * LINE
        bx = min(max(bx, 0), Ws - w)
        by = min(max(by, 0), Hs - h)
        yield img.resize((W, H), Image.BICUBIC, box=(bx, by, bx + w, by + h), reducing_gap=2.0)


# ---------- music ----------

def onsets(music, start):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-ss', str(start), '-t', str(LENGTH), '-i', music,
                          '-ac', '1', '-ar', '22050', '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32)
    hop, win = 256, 1024
    if len(x) < win * 4:
        return np.array([])
    frames = np.lib.stride_tricks.sliding_window_view(x, win)[::hop] * np.hanning(win)
    mag = np.log1p(np.abs(np.fft.rfft(frames, axis=1)) * 10)
    flux = np.maximum(np.diff(mag, axis=0), 0).sum(axis=1)
    flux = flux - blur1d(flux, 8)
    thr = flux.mean() + 0.6 * flux.std()
    t = []
    for i in range(1, len(flux) - 1):
        if flux[i] > thr and flux[i] >= flux[i - 1] and flux[i] >= flux[i + 1]:
            t.append((i + 1) * hop / 22050)
    return np.array(t)


def cut_times(beats):
    """Six cuts plus the title cut, getting quicker, each moved onto a nearby onset when there is one."""
    target = [1.35, 2.50, 3.50, 4.40, 5.25, 6.00, 6.80]
    cuts, last = [], 0.0
    for c in target:
        near = beats[(beats > last + 0.5) & (np.abs(beats - c) <= 0.22)] if len(beats) else []
        if len(near):
            c = float(near[np.argmin(np.abs(near - c))])
        c = max(c, last + 0.5)
        cuts.append(round(c * FPS) / FPS)
        last = cuts[-1]
    return cuts


# ---------- the title ----------

def font(paths, size):
    for p in paths:
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return None


def spaced(draw, xy, text, fnt, track, fill):
    """Draw text with extra letter spacing; xy is the centre of the baseline."""
    widths = [draw.textlength(ch, font=fnt) for ch in text]
    total = sum(widths) + track * (len(text) - 1)
    x = xy[0] - total / 2
    for ch, w in zip(text, widths):
        draw.text((x, xy[1]), ch, font=fnt, fill=fill, anchor='ls')
        x += w + track


def title_place(frame, force=None):
    """Pick where the name goes on the last frame: on the line, high in the sky or low, whichever band is
    calmest; and whether it should be light text on a dark ground or dark text on a light ground."""
    a = luma(np.asarray(frame.resize((480, 270)), np.float32) / 255)
    gx = np.abs(np.diff(a, axis=1))[:-1]
    gy = np.abs(np.diff(a, axis=0))[:, :-1]
    e = gx + gy
    best = None
    for name, base, weight in (('line', LINE - 0.035, 0.8), ('high', 0.2, 1.0), ('low', 0.8, 1.0)):
        y0, y1 = int((base - 0.08) * 270), int((base + 0.08) * 270)
        band_e = e[y0:y1, 120:360].mean() * weight
        if force == name or (force is None and (best is None or band_e < best[0])):
            best = (band_e, name, base, a[y0:y1, 120:360].mean())
    busy, name, base, light = best
    baseline = H * LINE - 22 if name == 'line' else H * base + 28
    return baseline, light > 0.6, busy > 0.035


def title_layer(name, zh, baseline, dark, busy):
    """RGBA layer with the trip's name, the Chinese name under it, and a soft glow instead of a box."""
    ink = (24, 28, 36, 255) if dark else (255, 255, 255, 255)
    halo = (255, 255, 255) if dark else (0, 0, 0)
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    spaced(d, (W / 2, baseline), name, font(FONT_EN, 84), 3, ink)
    zf = font(FONT_ZH, 40)
    if zf is not None and zh:
        spaced(d, (W / 2, baseline + 66), zh.replace(' · ', '  ·  '), zf, 10, ink[:3] + (225,))
    alpha = layer.split()[3].filter(ImageFilter.GaussianBlur(16))
    glow = Image.new('RGBA', (W, H), halo + (0,))
    glow.putalpha(alpha.point(lambda v: min(255, int(v * 0.85))))
    return Image.alpha_composite(glow, layer)


# ---------- the film ----------

def vignette():
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    r = np.sqrt(((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2) / np.sqrt(2)
    return (1 - 0.28 * np.clip((r - 0.45) / 0.55, 0, 1) ** 1.6)[..., None]


def grains(n=8, seed=7):
    rng = np.random.default_rng(seed)
    out = []
    for _ in range(n):
        g = rng.normal(0, 1, (H // 2, W // 2)).astype(np.float32)
        g = np.asarray(Image.fromarray(((g * 40) + 128).clip(0, 255).astype(np.uint8)).resize((W, H), Image.BILINEAR),
                       np.float32) / 255 - 0.5
        out.append(g[..., None] * 0.045)
    return out


def order_shots(shots):
    """Put a bright shot after a dark one and the other way round, never the same photo twice in a row."""
    left = shots[:]
    seq = [max(left, key=lambda s: s['top'])]
    left.remove(seq[0])
    while left:
        prev = seq[-1]
        options = [s for s in left if s['photo'] != prev['photo']] or left
        nxt = max(options, key=lambda s: abs(s['top'] - prev['top']) + (0.08 if s['kind'] != prev['kind'] else 0))
        seq.append(nxt)
        left.remove(nxt)
    return seq


def render(clip, src):
    trip = clip['trip']
    paths, music = sources(clip, src)
    photos = [grade(Image.open(p)) for p in paths]
    shots = []
    for k, img in enumerate(photos):
        hy = horizon(img)
        ix = interest_x(img, hy)
        for kind in ('wide', 'detail'):
            if k == HERO.get(trip, 0) and kind == 'wide':
                continue  # the first photo's wide view is kept for the title
            box = frame_box(img, hy, 1.0 if kind == 'wide' else 1.7, 0.5 if kind == 'wide' else ix)
            x0, y0, cw, ch = box
            top = luma(np.asarray(img.crop((int(x0), int(y0), int(x0 + cw), int(y0 + ch * LINE))).resize((64, 18)),
                                  np.float32) / 255).mean()
            shots.append(dict(photo=k, kind=kind, img=img, box=box, top=top, hy=hy))
        print(f'  photo {k}: horizon {"%.2f" % hy if hy is not None else "none"}, detail x {ix:.2f}')
    seq = order_shots(shots)
    hk = HERO.get(trip, 0)
    hero = photos[hk]
    hhy = horizon(hero)
    seq.append(dict(photo=hk, kind='title', img=hero, box=frame_box(hero, hhy, 1.0, 0.5), hy=hhy))

    m = clip['music']
    beats = onsets(music, m.get('start', 0))
    cuts = cut_times(beats)
    bounds = [0.0] + cuts + [LENGTH]
    assert len(bounds) == len(seq) + 1, (len(bounds), len(seq))
    print('  cuts', cuts, f'({len(beats)} onsets)')

    vig, grain = vignette(), grains()
    t_title = bounds[-2]
    n_title = round(LENGTH * FPS) - round(t_title * FPS)
    last = list(shot_frames(seq[-1]['img'], seq[-1]['box'], n_title, 0.05, 0.0))[-1]
    baseline, dark, busy = title_place(last, TITLE_AT.get(trip))
    print('  title at', round(baseline), 'dark text' if dark else 'light text', 'with shade' if busy else '')
    title = title_layer(clip['name'], clip.get('zh', ''), baseline, dark, busy)
    out = os.path.join(OUT, f'{trip}.mp4')
    enc = subprocess.Popen(
        ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS),
         '-i', '-', '-ss', str(m.get('start', 0)), '-i', music,
         '-filter_complex', f'[1:a]atrim=duration={LENGTH},asetpts=PTS-STARTPTS,afade=t=in:d=0.25,'
                            f'afade=t=out:st={LENGTH - 1.4}:d=1.4,apad[a]',
         '-map', '0:v', '-map', '[a]', '-t', str(LENGTH),
         '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-tune', 'film',
         '-c:a', 'aac', '-b:a', '192k', '-ar', '44100', '-movflags', '+faststart', out],
        stdin=subprocess.PIPE)
    fno = 0
    for i, s in enumerate(seq):
        n = round(bounds[i + 1] * FPS) - round(bounds[i] * FPS)
        push = 0.05 if s['kind'] == 'title' else (0.035 if s['kind'] == 'wide' else 0.045)
        drift = 0.0 if s['kind'] == 'title' else (0.012 if i % 2 else -0.012)
        for fr in shot_frames(s['img'], s['box'], n, push, drift):
            t = fno / FPS
            if s['kind'] == 'title' and t >= t_title + 0.2:
                a = min(1.0, (t - t_title - 0.2) / 0.7)
                lay = title.copy()
                lay.putalpha(lay.split()[3].point(lambda v, a=a: int(v * a)))
                fr = Image.alpha_composite(fr.convert('RGBA'), lay).convert('RGB')
            a = np.asarray(fr, np.float32) / 255
            a = np.clip(a * vig + grain[fno % len(grain)], 0, 1)
            enc.stdin.write((a * 255 + 0.5).astype(np.uint8).tobytes())
            fno += 1
    enc.stdin.close()
    if enc.wait() != 0:
        raise RuntimeError('ffmpeg failed')


def main():
    clips = json.load(open(os.path.join(HERE, 'clips.json'), encoding='utf-8'))
    only = set(sys.argv[1:])
    if not only and os.path.exists(os.path.join(HERE, 'only.txt')):
        only = set(open(os.path.join(HERE, 'only.txt')).read().split())
    os.makedirs(OUT, exist_ok=True)
    credits, failed = [], []
    for clip in clips:
        if only and clip['trip'] not in only:
            continue
        print(clip['trip'])
        try:
            render(clip, os.path.join(HERE, 'src', clip['trip']))
            print('ok', clip['trip'])
        except Exception as e:  # noqa: BLE001
            failed.append(clip['trip'])
            print('FAILED', clip['trip'], repr(e))
        page = lambda f: commons(f).replace('w/index.php?title=Special:FilePath/', 'wiki/File:')  # noqa: E731
        credits.append(f"{clip['trip']}.mp4 ({clip['name']})")
        for p in clip['photos']:
            credits.append(f"  Photo: {p['shows']} by {p['artist']}, {p['licence']}, {page(p['file'])}")
        m = clip['music']
        credits.append(f"  Music: {m['shows']} by {m['artist']}, {m['licence']}, {page(m['file'])}")
    with open(os.path.join(OUT, 'credits.txt'), 'w', encoding='utf-8') as f:
        f.write('Photos and music from Wikimedia Commons, free to use under the licences below.\n\n'
                + '\n'.join(credits) + '\n')
    if failed:
        print('failed:', failed)
        sys.exit(1)


if __name__ == '__main__':
    main()
