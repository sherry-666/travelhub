"""Render Shanghai sample clips from real portrait footage (Pexels), cut on the music's beats.
Input: footage_cut.json -> {"versions": [{"name": "shanghai-a", "music": "jazz1930", "start": null|sec,
       "shots": [[pexels_id, in_sec], ...]}]}  (the last shot carries the title).
Footage URLs come from foot/meta.json; music from music_f/<name>.mp3.
Output: out_f/<name>.mp4 and out_f/credits.txt.
"""
import json, os, subprocess, urllib.request
import numpy as np
from PIL import Image

import render as R
import render_v as V

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'out_f'); os.makedirs(OUT, exist_ok=True)
TMP = '/tmp/foot'; os.makedirs(TMP, exist_ok=True)
W, H, FPS, LENGTH = 1080, 1920, 24, 10.0
R.LENGTH = LENGTH
UA = {'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36'}
META = json.load(open(os.path.join(HERE, 'foot', 'meta.json')))
CUT = json.load(open(os.path.join(HERE, 'footage_cut.json')))


def clip_path(i):
    p = os.path.join(TMP, f'{i}.mp4')
    if not os.path.exists(p):
        m = META[str(i)]
        if 'img' in m:  # still picture: slow pan across it, made into a short clip
            ip = os.path.join(TMP, f'{i}.img')
            open(ip, 'wb').write(urllib.request.urlopen(urllib.request.Request(m['img'], headers={'User-Agent': 'GoChinaClipRender/1.0 (finds preview video footage; https://github.com/sherry-666/travelhub)'}), timeout=180).read())
            d = m.get('dur', 6); a, b = m.get('pan', [0.5, 0.5])
            vf = (f"scale=-2:1920:flags=lanczos,crop=1080:1920:x='(iw-1080)*({a}+({b}-{a})*t/{d})':y=0,unsharp=5:5:0.6")
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-loop', '1', '-i', ip, '-vf', vf, '-t', str(d), '-r', '30',
                            '-c:v', 'libx264', '-crf', '16', '-pix_fmt', 'yuv420p', p], check=True)
            return p
        u = m['url']
        open(p, 'wb').write(urllib.request.urlopen(urllib.request.Request(u, headers=({'User-Agent': 'GoChinaClipRender/1.0 (finds preview video footage; https://github.com/sherry-666/travelhub)'} if 'wikimedia.org' in u else UA)), timeout=180).read())
    return p


def best_start(music):
    """Start of the busiest 10 s (most energy and onsets), skipping a quiet intro."""
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', music, '-ac', '1', '-ar', '8000', '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32)
    sec = np.sqrt(np.add.reduceat(x ** 2, np.arange(0, len(x), 8000)) / 8000)
    best, bs = None, 0.0
    for s in range(4, max(5, len(sec) - 11)):
        e = sec[s:s + 10].mean() + 0.5 * sec[s:s + 3].mean()
        if best is None or e > best:
            best, bs = e, float(s)
    b = R.onsets(music, max(0, bs - 1))  # snap to an onset near the chosen second
    if len(b):
        near = b[np.argmin(np.abs(b - 1.0))]
        bs = max(0, bs - 1 + float(near))
    return round(bs, 2)


def cuts_for(beats, n):
    """n-1 cut times: first shot longer, quicker toward the end, each snapped to a nearby onset."""
    base = np.linspace(0, 1, n + 1)[1:-1]
    target = list(1.6 + (LENGTH - 3.6 - 1.6) * (base ** 0.85)) if n > 2 else [LENGTH - 3.2]
    target[-1] = LENGTH - 3.2  # the title shot holds the last ~3 s
    out, last = [], 0.0
    for c in target:
        near = beats[(beats > last + 0.55) & (np.abs(beats - c) <= 0.3)] if len(beats) else []
        if len(near):
            c = float(near[np.argmin(np.abs(near - c))])
        c = max(c, last + 0.55)
        out.append(round(c * FPS) / FPS)
        last = out[-1]
    return out


def shot_frames(path, start, n, push):
    """n frames of footage from start, filled to 9:16, with a slow push-in."""
    vf = (f'fps={FPS},scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},'
          'eq=' + META.get(os.path.basename(path)[:-4], {}).get('eq', 'contrast=1.06:saturation=1.08:gamma=0.98'))
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-ss', str(start), '-i', path, '-vf', vf,
                          '-frames:v', str(n), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                         capture_output=True, check=True).stdout
    fr = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3)
    k = 0
    for k in range(len(fr)):
        z = 1 + push * k / max(1, n - 1)
        im = Image.fromarray(fr[k])
        if z > 1.001:
            w, h = W / z, H / z
            im = im.resize((W, H), Image.BICUBIC, box=((W - w) / 2, (H - h) / 2, (W + w) / 2, (H + h) / 2))
        yield im
    for _ in range(n - len(fr)):  # footage ran out: hold the last frame
        yield im


def render(v):
    global LENGTH
    LENGTH = R.LENGTH = float(v.get('length', 10.0))
    silent = v.get('silent', False)
    music = None if silent else os.path.join(HERE, 'music_f', v['music'] + '.mp3')
    start = v.get('start') or 0
    shots = v['shots']
    if v.get('cuts'):
        cuts = [round(c * FPS) / FPS for c in v['cuts']]
    else:
        if v.get('start') is None:
            start = best_start(music)
        cuts = cuts_for(R.onsets(music, start), len(shots))
    bounds = [0.0] + cuts + [LENGTH]
    print(v['name'], 'music', v.get('music'), 'start', start, 'cuts', cuts, flush=True)
    vig, grain = V.vignette(), V.grains()
    hero_id, hero_in = shots[-1]
    t_title = bounds[-2]
    n_title = round(LENGTH * FPS) - round(t_title * FPS)
    last = list(shot_frames(clip_path(hero_id), hero_in, n_title, 0.05))[-1]
    baseline, dark, busy = V.title_place(last)
    title = V.title_layer(*v.get('title', ['SHANGHAI', '上海']), baseline, dark, busy)
    out = os.path.join(OUT, v['name'] + '.mp4')
    vin = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS),
           '-i', '-']
    venc = ['-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart']
    if silent:
        cmd = vin + ['-t', str(LENGTH)] + venc + [out]
    else:
        cmd = vin + ['-ss', str(start), '-i', music,
                     '-filter_complex', f'[1:a]atrim=duration={LENGTH},asetpts=PTS-STARTPTS,afade=t=in:d=0.15,'
                                        f'afade=t=out:st={LENGTH - 1.2}:d=1.2,apad[a]',
                     '-map', '0:v', '-map', '[a]', '-t', str(LENGTH)] + venc + ['-c:a', 'aac', '-b:a', '192k', '-ar', '44100', out]
    enc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    fno = 0
    for i, (sid, sin) in enumerate(shots):
        n = round(bounds[i + 1] * FPS) - round(bounds[i] * FPS)
        is_title = i == len(shots) - 1
        for j, fr in enumerate(shot_frames(clip_path(sid), sin, n, 0.05 if is_title else 0.035)):
            t = fno / FPS
            if is_title and t >= t_title + 0.25:
                a = min(1.0, (t - t_title - 0.25) / 0.6)
                lay = title.copy()
                lay.putalpha(lay.split()[3].point(lambda q, a=a: int(q * a)))
                fr = Image.alpha_composite(fr.convert('RGBA'), lay).convert('RGB')
            a = np.asarray(fr, np.float32) / 255
            if i > 0 and j < 2:  # a short flash on each beat cut
                a = a + (0.22 if j == 0 else 0.08)
            a = np.clip(a * vig + grain[fno % len(grain)] * 0.6, 0, 1)
            enc.stdin.write((a * 255 + 0.5).astype(np.uint8).tobytes())
            fno += 1
    enc.stdin.close()
    if enc.wait() != 0:
        raise RuntimeError('ffmpeg failed')
    return start


def main():
    lines = ['Footage: Pexels (free to use, no attribution required)']
    used = set()
    for v in CUT['versions']:
        render(v)
        used.update(str(s[0]) for s in v['shots'])
    for i in sorted(used):
        lines.append(f'  https://www.pexels.com/video/{i}/')
    open(os.path.join(OUT, 'credits.txt'), 'w').write('\n'.join(lines) + '\n')


if __name__ == '__main__':
    main()
