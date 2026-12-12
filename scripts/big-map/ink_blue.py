"""Home page big map: blue ink-wash China (with Taiwan) on a cool white ground, with a light ink wash on
neighbouring land and ink waves on the sea, fading out toward the edges. Rendered at 6x the 600x430 frame
(China's 520x370 box plus a margin of 40 left/right and 30 top/bottom, so the fade has room).
Projection: x=(lon-72.5)*8.2+40, y=(54.5-lat)*10+30."""
import json, math, sys, io
import numpy as np
from PIL import Image, ImageFilter
import cairosvg, shapely
from shapely.geometry import shape, Polygon, LineString, box, Point
from shapely.geometry.polygon import orient
from shapely.ops import unary_union

NE, OUT = sys.argv[1], sys.argv[2]
PROX_R, PROX_E = 110, 0.07  # how far the wash and waves reach from China (blur radius, ramp)
PADX, PADY = 40, 30
W, H, S = 520 + 2 * PADX, 370 + 2 * PADY, 6
K = S / 3
PW, PH = W * S, H * S
rng = np.random.default_rng(7)
def proj(x, y): return ((x - 72.5) * 8.2 + PADX, (54.5 - y) * 10 + PADY)
def P(g): return shapely.transform(g, lambda a: [proj(x, y) for x, y in a])
view = box(60, 8, 150, 62)

cs = json.load(open(f"{NE}/countries50.geojson"))
parts = [shape(f['geometry']) for f in cs['features']
         if f['properties']['SOVEREIGNT'] == 'China' or f['properties']['ADMIN'] == 'Taiwan']
land_ll = unary_union(parts).buffer(0)
land = P(land_ll)

def polys(g):
    if isinstance(g, Polygon): return [g]
    return [x for x in getattr(g, 'geoms', []) if isinstance(x, Polygon)]
def lines(g):
    if isinstance(g, LineString): return [g]
    return [x for x in getattr(g, 'geoms', []) if isinstance(x, LineString)]
def d_of(g, tol=0.25, min_area=0.1):
    out = []
    for pg in polys(g.simplify(tol, preserve_topology=True)):
        if pg.area < min_area: continue
        pg = orient(pg, 1.0)
        for ring in [pg.exterior] + list(pg.interiors):
            c = list(ring.coords)
            out.append('M' + ' L'.join(f"{x:.2f} {y:.2f}" for x, y in c[:-1]) + 'Z')
    return ' '.join(out)

def render(body, defs=''):
    """Render SVG body (in 520x370 units) to a float alpha array 0..1."""
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{PW}" height="{PH}">'
           f'<defs>{defs}</defs>{body}</svg>')
    png = cairosvg.svg2png(bytestring=svg.encode())
    im = Image.open(io.BytesIO(png)).convert('RGBA')
    return np.asarray(im, dtype=np.float32)[..., 3] / 255.0

def blur(a, r):
    im = Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8))
    return np.asarray(im.filter(ImageFilter.GaussianBlur(r * K)), dtype=np.float32) / 255.0

def noise(scale, octaves=3):
    acc = np.zeros((PH, PW), np.float32); amp = 1.0; tot = 0
    for o in range(octaves):
        s = max(2, int(scale * K / (2 ** o)))
        small = rng.random((PH // s + 2, PW // s + 2)).astype(np.float32)
        im = Image.fromarray((small * 255).astype(np.uint8)).resize((PW + 2 * s, PH + 2 * s), Image.BICUBIC)
        acc += amp * np.asarray(im, np.float32)[s:s + PH, s:s + PW] / 255.0
        tot += amp; amp *= 0.5
    acc /= tot
    return (acc - acc.min()) / (acc.max() - acc.min() + 1e-6)

def smooth(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)

# ---------- geometry layers
land_d = d_of(land)
m_land = render(f'<path d="{land_d}" fill="#000"/>')

rv = json.load(open(f"{NE}/ne_10m_rivers_lake_centerlines.geojson"))
riv = {}
lb = land_ll.buffer(0.05)
for f in rv['features']:
    p = f['properties']
    if p.get('featurecla') != 'River': continue
    r = p.get('scalerank') or 9
    if r > 6: continue
    g = shape(f['geometry'])
    if not g.intersects(lb): continue
    w = 1.6 if r <= 1 else 1.2 if r <= 3 else 0.8 if r <= 5 else 0.55
    riv.setdefault(w, []).append(g.intersection(lb))
riv_svg = ''
for w, gs in riv.items():
    g = P(unary_union(gs)).simplify(0.25)
    d = ' '.join('M' + ' L'.join(f"{x:.2f} {y:.2f}" for x, y in ln.coords) for ln in lines(g) if ln.length > 2)
    riv_svg += f'<path d="{d}" fill="none" stroke="#000" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
m_riv = render(riv_svg)

lk = json.load(open(f"{NE}/ne_10m_lakes.geojson"))
lakes = [shape(f['geometry']) for f in lk['features']]
lakes = [g for g in lakes if g.intersects(land_ll) and g.area > 0.03]
m_lake = render(f'<path d="{d_of(P(unary_union(lakes)).intersection(land), 0.1, 0.3)}" fill="#000"/>')

# mountains: misty ridge silhouettes
gr = json.load(open(f"{NE}/ne_10m_geography_regions_polys.geojson"))
ranges = []
for f in gr['features']:
    p = f['properties']
    if p['FEATURECLA'] == 'Range/mtn' and (p.get('SCALERANK') or 9) <= 4:
        g = shape(f['geometry'])
        if g.intersects(land_ll): ranges.append((p['SCALERANK'], P(g)))
heng = Polygon([(98.6, 32.6), (100.8, 32.4), (102.6, 30.3), (102.9, 27.2), (101.2, 25.0), (99.2, 25.2), (98.1, 27.6), (97.4, 30.4)])
ranges.append((2, P(heng)))
# Taiwan's Central Range and the Wuyi/Nanling already in data; add Taiwan ridge by hand
ranges.append((4, P(Polygon([(120.7, 24.9), (121.6, 24.9), (121.0, 22.3), (120.7, 22.6)]))))
inner = land.buffer(-1.2)
SZ = {1: 12.0, 2: 10.0, 3: 8.0, 4: 6.5}
peaks = []
for r, g in ranges:
    s = SZ.get(r, 5)
    g = g.intersection(inner)
    if g.is_empty: continue
    minx, miny, maxx, maxy = g.bounds
    sp = s * 1.35
    y = miny; row = 0
    while y < maxy + sp:
        x = minx + (sp * 0.5 if row % 2 else 0)
        while x < maxx + sp:
            jx, jy = (rng.random() - 0.5) * sp * 0.8, (rng.random() - 0.5) * sp * 0.5
            if g.contains(Point(x + jx, y + jy)) and rng.random() > 0.12:
                peaks.append((x + jx, y + jy, s * (0.75 + 0.5 * rng.random()), r))
            x += sp
        y += sp * 0.55; row += 1
peaks.sort(key=lambda t: t[1])

def ridge_path(x, y, s):
    """Mountain silhouette: 2-3 sub-peaks, flat misty base."""
    w = s * 2.4; h = s * 1.25
    n = 2 + int(rng.random() * 2)
    pts = [(x - w / 2, y + h * 0.35)]
    for i in range(n):
        t = (i + 0.5) / n
        px = x - w / 2 + w * t + (rng.random() - 0.5) * w * 0.12
        ph = h * (0.55 + 0.45 * rng.random()) * (1.0 if abs(t - 0.5) < 0.3 else 0.7)
        pts.append((px - w / n * 0.28, y + h * 0.35 - ph * 0.55))
        pts.append((px, y + h * 0.35 - ph))
        pts.append((px + w / n * 0.3, y + h * 0.35 - ph * 0.5))
    pts.append((x + w / 2, y + h * 0.35))
    d = f'M{pts[0][0]:.2f} {pts[0][1]:.2f} '
    for i in range(1, len(pts)):
        x0, y0 = pts[i - 1]; x1, y1 = pts[i]
        d += f'Q{(x0 + x1) / 2:.2f} {min(y0, y1) - 0.3:.2f} {x1:.2f} {y1:.2f} '
    return d + 'Z', y - h * 0.65, y + h * 0.35

defs = ''; body = ''; body_line = ''
for i, (x, y, s, r) in enumerate(peaks):
    d, top, bot = ridge_path(x, y, s)
    a = {1: 0.95, 2: 0.85, 3: 0.7, 4: 0.6}.get(r, 0.6)
    defs += (f'<linearGradient id="g{i}" x1="0" y1="{top:.2f}" x2="0" y2="{bot:.2f}" gradientUnits="userSpaceOnUse">'
             f'<stop offset="0" stop-color="#000" stop-opacity="{a}"/><stop offset="0.55" stop-color="#000" stop-opacity="{a * 0.35:.2f}"/>'
             f'<stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>')
    body += f'<path d="{d}" fill="url(#g{i})"/>'
    body_line += f'<path d="{d.rsplit("Q", 1)[0]}" fill="none" stroke="#000" stroke-width="0.35" stroke-opacity="{a * 0.8:.2f}"/>'
m_mtn = render(body, defs)
m_mtn_line = render(body_line)

print('peaks', len(peaks))

# ---------- textures
n_big = noise(90, 4)
n_mid = noise(24, 3)
n_fine = noise(5, 2)
fiber = noise(2, 1)

def to_img(rgb):
    return Image.fromarray(np.clip(rgb * 255, 0, 255).astype(np.uint8), 'RGB')

def lay(base, dens, color):
    c = np.array(color, np.float32)[None, None, :] / 255.0
    d = np.clip(dens, 0, 1)[..., None]
    return base * (1 - d) + c * d

def edge_alpha(m=0.07):
    yy = np.linspace(0, 1, PH)[:, None]; xx = np.linspace(0, 1, PW)[None, :]
    d = np.minimum(np.minimum(xx, 1 - xx) * PW / PH, np.minimum(yy, 1 - yy))
    a = smooth(0.0, m, d)
    return a

def save_rgba(rgb, path):
    a = np.maximum(edge_alpha(), np.clip(blur(m_land, 6) * 1.6, 0, 1))
    img = np.dstack([np.clip(rgb, 0, 1), a])
    Image.fromarray((img * 255).astype(np.uint8), 'RGBA').save(path, quality=90)

def hexrgb(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))

# shared land edge
lb2 = blur(m_land, 1.6 )
inside_far = blur(m_land, 16 )
edge = np.clip(lb2 - inside_far * 0.95, 0, 1)
edge = edge * smooth(0.25, 0.6, n_mid * 0.6 + n_fine * 0.4)  # dry brush gaps
mt = m_mtn * (0.55 + 0.65 * n_mid) * (0.8 + 0.4 * n_fine)
mt = blur(mt, 0.7)


# ---------- context around China: other land (soft wash) and sea (ink waves)
oth = [shape(f['geometry']) for f in cs['features']
       if not (f['properties']['SOVEREIGNT'] == 'China' or f['properties']['ADMIN'] == 'Taiwan')]
oth = [g for g in oth if g.intersects(view)]
oth_ll = unary_union(oth).buffer(0).intersection(view)
m_oth = render(f'<path d="{d_of(P(oth_ll), 0.3, 0.5)}" fill="#000"/>') * (1 - m_land)
all_land = np.maximum(m_land, m_oth)
sea = 1 - blur(all_land, 0.8)

# fade: strongest next to China, gone well before the frame edge
prox = blur(m_land, PROX_R)
prox = smooth(0.0, PROX_E, prox / (prox.max() + 1e-6))
ea = edge_alpha(0.12)
ctx = prox * ea

# wave strokes (青花 style ripples), in 520x370 units
wl = []
yy = 1.5
while yy < H:
    xx = -rng.random() * 20
    while xx < W:
        L = 10 + rng.random() * 26
        A = 0.6 + rng.random() * 0.5
        lam = 5.5 + rng.random() * 2.0
        n = max(2, int(L / lam * 2))
        d = f'M{xx:.2f} {yy:.2f} '
        for i in range(n):
            x1 = xx + (i + 1) * lam / 2
            d += f'Q{x1 - lam / 4:.2f} {yy + (-A if i % 2 == 0 else A):.2f} {x1:.2f} {yy:.2f} '
        wl.append(f'<path d="{d}" fill="none" stroke="#000" stroke-width="{0.32 + rng.random() * 0.22:.2f}" stroke-opacity="{0.45 + rng.random() * 0.55:.2f}" stroke-linecap="round"/>')
        xx += L + 3 + rng.random() * 14
    yy += 3.6 + rng.random() * 1.2
m_wave = render(''.join(wl))
coast = blur(all_land, 14)
near_coast = smooth(0.0, 0.5, coast / (coast.max() + 1e-6))
wave_d = m_wave * sea * (0.45 + 0.55 * near_coast) * (0.6 + 0.6 * n_mid) * ctx

# ---- A: blue ink on rice paper (蓝墨宣纸), with ink context
paper = np.array(hexrgb('#F5F8FC'), np.float32) / 255.0
base = np.ones((PH, PW, 3), np.float32) * paper
base = base - (n_big[..., None] - 0.5) * 0.03 * ea[..., None] - (fiber[..., None] - 0.5) * 0.025 * ea[..., None]
# sea: faint wash near coasts, then wave strokes
base = lay(base, sea * near_coast * (0.10 + 0.10 * n_big) * ctx, hexrgb('#9DB7DE'))
base = lay(base, wave_d * 0.85, hexrgb('#2F5FA8'))
# other land: soft uneven ink wash and a dry, broken coastline, no borders
base = lay(base, blur(m_oth, 5) * (0.16 + 0.18 * n_big) * ctx, hexrgb('#9DB7DE'))
oe = np.clip(blur(m_oth, 1.4) - blur(m_oth, 7), 0, 1) * smooth(0.3, 0.7, n_mid * 0.6 + n_fine * 0.4)
base = lay(base, oe * 0.55 * ctx, hexrgb('#4F74B2'))
# China
sh = blur(np.roll(np.roll(m_land, 10 * S // 3, 0), 6 * S // 3, 1), 22) * 0.10
base = lay(base, sh, hexrgb('#8FA8CF'))
wash = blur(m_land, 3) * (0.09 + 0.12 * n_big)
base = lay(base, wash, hexrgb('#9DB7DE'))
base = lay(base, edge * 0.85, hexrgb('#1F3F7A'))
base = lay(base, mt * 0.95, hexrgb('#173A78'))
base = lay(base, m_mtn_line * 0.5, hexrgb('#10223F'))
base = lay(base, blur(m_riv, 0.6) * 0.8, hexrgb('#2A5A9E'))
base = lay(base, m_lake * 0.75, hexrgb('#3F74C0'))
alpha = np.maximum(ea, np.clip(blur(m_land, 6) * 1.6, 0, 1))
img = np.dstack([np.clip(base, 0, 1), alpha])
Image.fromarray((img * 255).astype(np.uint8), 'RGBA').save(f"{OUT}/map-ink-blue-v2.webp", quality=86, method=6)
pg = Image.new('RGB', (PW + 200, PH + 200), hexrgb('#F5F8FC'))
im = Image.open(f"{OUT}/map-ink-blue-v2.webp"); pg.paste(im, (100, 100), im)
pg.resize(((PW + 200) // 3, (PH + 200) // 3)).save(f"{OUT}/chk-v2.png")
pg.crop((100 + PW * 55 // 100, 100 + PH * 45 // 100, 100 + PW * 80 // 100, 100 + PH * 70 // 100)).save(f"{OUT}/chk-v2-zoom.png")
print('done')
