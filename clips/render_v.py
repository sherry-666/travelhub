"""Render each Find my trip reveal clip as a 10-second portrait (1080x1920) MP4:
- every shot holds one vertical curve (a tower edge, a pylon, a shore) and is framed so the curve's
  apex sits on the centre line of the frame, so the eye follows one line from shot to shot;
- hard cuts on the music's onsets, getting quicker toward the end;
- one film grade, vignette and grain for all 13 trips;
- the trip's name appears once on the last shot, in the calmest band, the Chinese name under it.
Input: picks.json (photos and their curves, from candidates.py) and clips.json (names and music).
Output: out_v/<trip>.mp4 and out_v/credits.txt.  Usage: python3 render_v.py [trip ...]
"""
import json, os, re, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

import render as R

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'out_v')
W, H, FPS, LENGTH = 1080, 1920, 24, 10.0
MAXH = 2880  # photo height to download: enough for a 1.5x push at 1920


def arc_point(arc):
    """The curve's apex (x, y) in units of the photo height. For a near-straight edge, its middle."""
    _, c, t, s = arc
    v = -t / (2 * s) if abs(s) > 1e-3 and abs(t / (2 * s)) <= 0.95 else 0.0
    return c + t * v + s * v * v, (v + 1) / 2


def frame_box(img, apex, zoom):
    """Crop box (x0, y0, w, h) for a 9:16 frame with the apex on the centre line."""
    Ws, Hs = img.size
    ax, ay = apex[0] * Hs, apex[1] * Hs
    room = max(min(ax, Ws - ax), 1)
    zoom = max(zoom, min(Hs * 9 / 16 / (2 * room), 1.6))  # zoom in until the apex can sit in the middle
    ch = min(Hs / zoom, Ws * 16 / 9)
    cw = ch * 9 / 16
    x0 = min(max(ax - cw / 2, 0), Ws - cw)
    y0 = min(max(ay - ch * apex[1], 0), Hs - ch)
    return x0, y0, cw, ch, (ax, ay)


def shot_frames(img, box, n, push):
    """A slow push-in anchored on the apex, which stays on the centre line."""
    x0, y0, cw, ch, (ax, ay) = box
    Ws, Hs = img.size
    fy = (ay - y0) / ch
    for f in range(n):
        e = 1 - (1 - f / max(n - 1, 1)) ** 2
        s = 1 + push * e
        w, h = cw / s, ch / s
        bx = min(max(ax - w / 2, 0), Ws - w)
        by = min(max(ay - h * fy, 0), Hs - h)
        yield img.resize((W, H), Image.BICUBIC, box=(bx, by, bx + w, by + h), reducing_gap=2.0)


def title_place(frame):
    """Find the calmest band for the name, scanning top to bottom. The middle of the frame holds the
    curve and the subject, so it counts as busier. Returns (baseline, dark text?, needs a shade?)."""
    a = R.luma(np.asarray(frame.resize((270, 480)), np.float32) / 255)
    e = np.abs(np.diff(a, axis=1))[:-1] + np.abs(np.diff(a, axis=0))[:, :-1]
    best = None
    for base in np.arange(0.10, 0.89, 0.02):
        y0, y1 = int((base - 0.05) * 480), int((base + 0.06) * 480)
        be = e[y0:y1, 20:250].mean()
        be *= 1.35 if 0.32 < base < 0.68 else (1.1 if 0.24 < base < 0.76 else 1.0)
        if best is None or be < best[0]:
            best = (be, base, a[y0:y1, 20:250].mean(), a[y0:y1, 20:250].std())
    busy, base, light, spread = best
    return H * base, light > 0.6, busy > 0.03 or spread > 0.12


def title_layer(name, zh, baseline, dark, shade):
    ink = (24, 28, 36, 255) if dark else (255, 255, 255, 255)
    halo = (255, 255, 255) if dark else (0, 0, 0)
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    size = 96
    while size > 50:
        f = R.font(R.FONT_EN, size)
        if sum(d.textlength(ch, font=f) for ch in name) + 3 * len(name) <= W * 0.84:
            break
        size -= 4
    R.spaced(d, (W / 2, baseline), name, f, 3, ink)
    zf = R.font(R.FONT_ZH, 46)
    if zf is not None and zh:
        R.spaced(d, (W / 2, baseline + 78), zh.replace(' · ', '  ·  '), zf, 10, ink[:3] + (225,))
    alpha = layer.split()[3].filter(ImageFilter.GaussianBlur(16))
    glow = Image.new('RGBA', (W, H), halo + (0,))
    glow.putalpha(alpha.point(lambda v: min(255, int(v * 0.85))))
    out = Image.alpha_composite(glow, layer)
    if shade:  # a soft full-width band behind the name, no hard edges
        yy = np.arange(H, dtype=np.float32)
        mid = baseline + 10
        band = np.exp(-((yy - mid) / 120) ** 2) * (0.42 if not dark else 0.5)
        sh = Image.new('RGBA', (W, H), halo + (0,))
        sh.putalpha(Image.fromarray(np.repeat((band * 255).astype(np.uint8)[:, None], W, axis=1)))
        out = Image.alpha_composite(sh, out)
    return out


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


def order(shots):
    """Bright after dark and the other way round."""
    left = shots[:]
    seq = [max(left, key=lambda s: s['top'])]
    left.remove(seq[0])
    while left:
        nxt = max(left, key=lambda s: abs(s['top'] - seq[-1]['top']))
        seq.append(nxt)
        left.remove(nxt)
    return seq


def sources(trip, picks, music_file):
    src = os.path.join(HERE, 'src_v', trip)
    os.makedirs(src, exist_ok=True)
    paths = []
    for k, p in enumerate(picks):
        path = os.path.join(src, f'photo-{k}.jpg')
        if not os.path.exists(path):
            width = round(p['w'] * min(1.0, MAXH / p['h']))
            R.fetch(R.commons(p['file'], width), path)
        paths.append(path)
    music = os.path.join(src, 'music.mp3')
    if not os.path.exists(music):
        if music_file.lower().endswith('.mp3'):
            R.fetch(R.commons(music_file), music)
        else:
            R.fetch(R.mp3_copy(music_file), music)
    return paths, music


def render(clip, picks):
    trip = clip['trip']
    paths, music = sources(trip, picks, clip['music']['file'])
    shots = []
    for k, (p, path) in enumerate(zip(picks, paths)):
        img = R.grade(Image.open(path))
        box = frame_box(img, arc_point(p['arc']), 1.0)
        x0, y0, cw, ch, _ = box
        top = R.luma(np.asarray(img.crop((int(x0), int(y0), int(x0 + cw), int(y0 + ch))).resize((27, 48)),
                                np.float32) / 255).mean()
        shots.append(dict(k=k, img=img, box=box, top=top))
    hero = shots.pop(0)  # the first pick holds the name
    seq = order(shots) + [hero]
    m = clip['music']
    cuts = R.cut_times(R.onsets(music, m.get('start', 0)))[-(len(seq) - 1):]
    bounds = [0.0] + cuts + [LENGTH]
    assert len(bounds) == len(seq) + 1, (len(bounds), len(seq))
    print('  cuts', cuts)
    vig, grain = vignette(), grains()
    t_title = bounds[-2]
    n_title = round(LENGTH * FPS) - round(t_title * FPS)
    last = list(shot_frames(hero['img'], hero['box'], n_title, 0.05))[-1]
    baseline, dark, busy = title_place(last)
    print('  title at', round(baseline), 'dark' if dark else 'light', 'busy' if busy else '')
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
        is_title = s is hero
        for fr in shot_frames(s['img'], s['box'], n, 0.05 if is_title else 0.04):
            t = fno / FPS
            if is_title and t >= t_title + 0.2:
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
    picks = json.load(open(os.path.join(HERE, 'picks.json'), encoding='utf-8'))
    only = set(sys.argv[1:])
    if not only and os.path.exists(os.path.join(HERE, 'only.txt')):
        only = set(open(os.path.join(HERE, 'only.txt')).read().split())
    os.makedirs(OUT, exist_ok=True)
    credits, failed = [], []
    page = lambda f: R.commons(f).replace('w/index.php?title=Special:FilePath/', 'wiki/File:')  # noqa: E731
    for clip in clips:
        trip = clip['trip']
        if (only and trip not in only) or trip not in picks:
            continue
        print(trip)
        try:
            render(clip, picks[trip])
            print('ok', trip)
        except Exception as e:  # noqa: BLE001
            failed.append(trip)
            print('FAILED', trip, repr(e))
        credits.append(f"{trip}.mp4 ({clip['name']})")
        for p in picks[trip]:
            artist = re.sub(r'\s+', ' ', p['artist']) or 'unknown'
            credits.append(f"  Photo: {p['file'][5:]} by {artist}, {p['licence']}, {page(p['file'])}")
        mu = clip['music']
        credits.append(f"  Music: {mu['shows']} by {mu['artist']}, {mu['licence']}, {page(mu['file'])}")
    with open(os.path.join(OUT, 'credits.txt'), 'w', encoding='utf-8') as f:
        f.write('Photos and music from Wikimedia Commons, free to use under the licences below.\n\n'
                + '\n'.join(credits) + '\n')
    if failed:
        print('failed:', failed)
        sys.exit(1)


if __name__ == '__main__':
    main()
