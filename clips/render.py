"""Render each Find my trip reveal clip as a 10-second MP4: four Wikimedia Commons photos with a slow
zoom, cross-fades, the trip's name at the end, and the trip's music (fade in and out).
Input: clips.json (same photos and music as the site). Output: out/<trip>.mp4 and out/credits.txt.
Usage: python3 render.py [--local DIR]  (--local reads photo-<k>.jpg and music.mp3 from DIR/<trip>/)
"""
import hashlib, json, os, re, subprocess, sys, time, urllib.parse, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'out')
UA = 'GoChinaClipRender/1.0 (renders preview videos; https://commons.wikimedia.org)'
W, H, FPS = 1280, 720, 30
SLIDE, FADE, LENGTH = 3.2, 0.7, 10.0
SERIF = '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'
SANS = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'


def fetch(url, path):
    for attempt in range(4):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=60) as r, open(path, 'wb') as f:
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


def esc(s):
    s = re.sub(r'\s*\([^)]*[\u3400-\u9fff][^)]*\)', '', s)  # the Latin fonts have no Chinese characters
    return s.replace('\\', '\\\\').replace(':', '\\:').replace("'", '’').replace('%', '\\%')


def render(clip, src_dir):
    trip = clip['trip']
    os.makedirs(src_dir, exist_ok=True)
    imgs = []
    for k, p in enumerate(clip['photos']):
        path = os.path.join(src_dir, f'photo-{k}.jpg')
        if not os.path.exists(path):
            fetch(commons(p['file'], 1920), path)
            time.sleep(0.5)
        imgs.append(path)
    music = os.path.join(src_dir, 'music.mp3')
    if not os.path.exists(music):
        ext = os.path.splitext(clip['music']['file'])[1].lower()
        if ext == '.mp3':
            fetch(commons(clip['music']['file']), music)
        else:
            try:
                fetch(mp3_copy(clip['music']['file']), music)
            except Exception:  # noqa: BLE001
                music = os.path.join(src_dir, 'music' + ext)
                fetch(commons(clip['music']['file']), music)

    n = len(imgs)
    frames = int(SLIDE * FPS)
    args = ['ffmpeg', '-y', '-loglevel', 'error']
    for path in imgs:
        args += ['-i', path]
    args += ['-ss', str(clip['music'].get('start', 0)), '-i', music]

    parts = []
    for k in range(n):
        # Slow zoom in on even photos, zoom out on odd ones; drawn at 2x then scaled down for smoothness.
        if k % 2 == 0:
            z = f"1+0.12*on/{frames}"
        else:
            z = f"1.12-0.12*on/{frames}"
        parts.append(
            f"[{k}:v]scale={2*W}:{2*H}:force_original_aspect_ratio=increase,crop={2*W}:{2*H},setsar=1,"
            f"zoompan=z='{z}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={frames}:s={W}x{H}:fps={FPS},"
            f"format=yuv420p,trim=duration={SLIDE},setpts=PTS-STARTPTS[v{k}]")
    last, total = 'v0', SLIDE
    for k in range(1, n):
        off = total - FADE
        parts.append(f"[{last}][v{k}]xfade=transition=fade:duration={FADE}:offset={off:.3f}[x{k}]")
        last, total = f'x{k}', total + SLIDE - FADE
    name_at = max(0.0, total - SLIDE)  # the name rises in on the last photo
    text = (f"[{last}]drawbox=x=0:y=ih-230:w=iw:h=230:color=black@0.35:t=fill,"
            f"drawtext=fontfile={SERIF}:text='{esc(clip['name'])}':fontcolor=white:fontsize=60:x=56:y=h-150:"
            f"alpha='if(lt(t,{name_at:.2f}),0,min(1,(t-{name_at:.2f})/0.6))',"
            f"drawtext=fontfile={SANS}:text='{esc(clip['music']['shows'])}':fontcolor=white@0.8:fontsize=22:x=58:y=h-62[vout]")
    parts.append(text)
    parts.append(f"[{n}:a]atrim=duration={LENGTH},asetpts=PTS-STARTPTS,afade=t=in:d=1,"
                 f"afade=t=out:st={LENGTH-1.5}:d=1.5,apad[aout]")
    args += ['-filter_complex', ';'.join(parts), '-map', '[vout]', '-map', '[aout]', '-t', str(LENGTH),
             '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p',
             '-c:a', 'aac', '-b:a', '160k', '-ar', '44100', '-movflags', '+faststart',
             os.path.join(OUT, f'{trip}.mp4')]
    subprocess.run(args, check=True)


def main():
    clips = json.load(open(os.path.join(HERE, 'clips.json'), encoding='utf-8'))
    local = sys.argv[2] if len(sys.argv) > 2 and sys.argv[1] == '--local' else None
    os.makedirs(OUT, exist_ok=True)
    credits, failed = [], []
    for clip in clips:
        src = os.path.join(local or os.path.join(HERE, 'src'), clip['trip'])
        try:
            render(clip, src)
            print('ok', clip['trip'])
        except Exception as e:  # noqa: BLE001
            failed.append(clip['trip'])
            print('FAILED', clip['trip'], e)
        credits.append(f"{clip['trip']}.mp4 ({clip['name']})")
        for p in clip['photos']:
            credits.append(f"  Photo: {p['shows']} by {p['artist']}, {p['licence']}, {commons(p['file']).replace('index.php?title=Special:FilePath/', 'wiki/File:')}")
        m = clip['music']
        credits.append(f"  Music: {m['shows']} by {m['artist']}, {m['licence']}, {commons(m['file']).replace('index.php?title=Special:FilePath/', 'wiki/File:')}")
    with open(os.path.join(OUT, 'credits.txt'), 'w', encoding='utf-8') as f:
        f.write('Photos and music from Wikimedia Commons, free to use under the licences below.\n\n' + '\n'.join(credits) + '\n')
    if failed:
        print('failed:', failed)
        sys.exit(1)


if __name__ == '__main__':
    main()
