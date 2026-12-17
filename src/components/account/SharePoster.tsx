'use client';
import { useEffect, useRef, useState } from 'react';
import { fill } from '@/lib/i18nAccount';
import { FRAMES, stampFor, stampSVG } from '@/lib/stamps';
import { ZOU_PATHS } from '@/components/Logo';
import type { CCity } from '@/lib/catalogTypes';
import { useAccount } from './AccountProvider';
import { BackIcon } from './icons';

// Same picture frame and projection as the ink map (src/components/InkMap.tsx).
const project = (lng: number, lat: number) => [((lng - 72.5) * 8.2 + 40) / 600, ((54.5 - lat) * 10 + 30) / 430] as const;
const CLOUD = 'M20 60 H150 C162 60 168 52 164 44 C160 36 148 38 150 46 C151 51 157 51 157 47 M150 46 C150 30 132 22 118 28 C112 18 96 14 86 22 C78 12 58 14 54 28 C42 26 32 36 38 46 C42 52 50 50 50 44 C50 40 45 39 44 42 M86 22 C80 26 80 34 88 36 C93 37 95 32 92 30 M118 28 C112 32 112 40 120 41 C125 41 126 36 123 35';

type Ratio = '916' | '45';
const imgCache = new Map<string, Promise<HTMLImageElement>>();
const loadImg = (src: string) => {
  let p = imgCache.get(src);
  if (!p) {
    p = new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
    imgCache.set(src, p);
  }
  return p;
};
const fam = (v: string, fallback: string) => {
  const f = getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  return f ? `${f}, ${fallback}` : fallback;
};

/** "Share my footprint": a PNG poster of the cities marked Been there. Only those cities, the
 *  province count and the optional display name go on it: never email, notes or visit dates. */
export function SharePoster({ cities, provinces, onClose }: { cities: CCity[]; provinces: number; onClose: () => void }) {
  const { t, user } = useAccount();
  const [ratio, setRatio] = useState<Ratio>('916');
  const [showName, setShowName] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const blob = useRef<Blob | null>(null);
  const back = useRef<HTMLButtonElement>(null);
  const name = showName ? (user?.name ?? '').trim() : '';

  useEffect(() => {
    back.current?.focus();
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', k);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', k); document.body.style.overflow = prev; };
  }, [onClose]);

  useEffect(() => {
    let off = false;
    draw(ratio, cities, provinces, name, t).then((r) => {
      if (off || !r) return;
      setUrl(r.url);
      blob.current = r.blob;
    }).catch(() => { /* keep the last preview */ });
    return () => { off = true; };
  }, [ratio, cities, provinces, name, t]);

  const fileName = `my-china-journey-${ratio === '916' ? '9x16' : '4x5'}.png`;
  const download = () => {
    if (!url) return;
    const a = document.createElement('a');
    a.href = url; a.download = fileName;
    document.body.appendChild(a); a.click(); a.remove();
  };
  const share = async () => {
    try {
      if (!blob.current || !navigator.canShare) throw new Error('no share');
      const file = new File([blob.current], fileName, { type: 'image/png' });
      if (!navigator.canShare({ files: [file] })) throw new Error('no share');
      await navigator.share({ files: [file], title: t.posterTitle, text: t.shareText });
    } catch (e) {
      if ((e as Error)?.name !== 'AbortError') setMsg(t.noShare);
    }
  };

  return (
    <div className="gc-share" role="dialog" aria-modal="true" aria-label={t.shareTitle}>
      <div className="gc-share-h">
        <button ref={back} type="button" className="gc-back" onClick={onClose} aria-label={t.back}><BackIcon /></button>
        <b>{t.shareTitle}</b>
      </div>
      <div className="gc-share-b">
        <div className="gc-seg">
          <button type="button" aria-pressed={ratio === '916'} onClick={() => { setRatio('916'); setMsg(''); }}>{t.story}</button>
          <button type="button" aria-pressed={ratio === '45'} onClick={() => { setRatio('45'); setMsg(''); }}>{t.post}</button>
        </div>
        {user?.name && (
          <div className="gc-optrow"><span id="gc-sn">{t.showName}</span>
            <button type="button" className="gc-sw" aria-pressed={showName} aria-labelledby="gc-sn" onClick={() => { setShowName((v) => !v); setMsg(''); }} />
          </div>
        )}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {url ? <img className={`gc-poster${ratio === '45' ? ' gc-r45' : ''}`} src={url} alt={t.posterAlt} />
          : <div className={`gc-poster gc-poster-ph${ratio === '45' ? ' gc-r45' : ''}`}><span className="gc-spin" /></div>}
        <p className="gc-pv-note">{t.posterNote}</p>
        <div className="gc-share-btns">
          <button type="button" className="gc-btn gc-pri" onClick={download} disabled={!url}>{t.download}</button>
          <button type="button" className="gc-btn gc-sec" onClick={() => void share()} disabled={!url}>{t.webShare}</button>
        </div>
        {msg && <div className="gc-inline-msg" role="status">{msg}</div>}
      </div>
    </div>
  );
}

async function draw(ratio: Ratio, cities: CCity[], provinces: number, name: string, t: ReturnType<typeof useAccount>['t']) {
  const tall = ratio === '916';
  const W = 1080, H = tall ? 1920 : 1350;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  if (!g) return null;
  const serif = fam('--font-dm-serif', 'Georgia, serif');
  const sans = fam('--font-dm-sans', 'system-ui, sans-serif');
  const brush = fam('--font-brush', `${fam('--font-noto-serif-sc', 'serif')}`);
  const zhText = cities.map((c) => c.zh).join('');
  try {
    await Promise.all([
      document.fonts.load(`96px ${serif}`, 'My China Journey'),
      document.fonts.load(`40px ${brush}`, zhText || '中国'),
      document.fonts.load(`700 30px ${sans}`), document.fonts.load(`500 30px ${sans}`),
    ]);
  } catch { /* draw with fallback fonts */ }

  // rice paper
  g.fillStyle = '#F7F1E3'; g.fillRect(0, 0, W, H);
  let r = 7;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(120,96,58,${rnd() * 0.07})`; g.fillRect(rnd() * W, rnd() * H, 1.6, 1.6); }
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, 'rgba(157,187,230,.18)'); gr.addColorStop(0.25, 'rgba(157,187,230,0)');
  gr.addColorStop(0.85, 'rgba(157,187,230,0)'); gr.addColorStop(1, 'rgba(157,187,230,.2)');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // cloud and birds
  g.save(); g.translate(tall ? 770 : 820, tall ? 70 : 46); g.scale(1.5, 1.5);
  g.strokeStyle = 'rgba(31,79,168,.32)'; g.lineWidth = 2.4; g.lineCap = 'round'; g.stroke(new Path2D(CLOUD)); g.restore();
  g.save(); g.translate(60, tall ? 150 : 110); g.strokeStyle = 'rgba(31,79,168,.4)'; g.lineWidth = 3; g.lineCap = 'round';
  g.stroke(new Path2D('M0 0 q8 -8 16 0 q8 -8 16 0 M44 -18 q6 -6 12 0 q6 -6 12 0')); g.restore();
  // title
  g.fillStyle = '#10223F'; g.textAlign = 'center';
  const ty = tall ? 230 : 130;
  g.font = `${tall ? 100 : 84}px ${serif}`;
  fitText(g, t.posterTitle, W / 2, ty, W - 120);
  if (name) { g.font = `500 34px ${sans}`; g.fillStyle = '#51607A'; fitText(g, name, W / 2, ty + (tall ? 62 : 52), W - 200); }
  // map with gold dots
  const map = await loadImg('/maps/china-ink-blue.webp');
  const mw = tall ? 1040 : 780, mh = mw * 430 / 600, mx = (W - mw) / 2, my0 = tall ? 330 : 210;
  g.drawImage(map, mx, my0, mw, mh);
  for (const c of cities) {
    const [px, py] = project(c.lng, c.lat);
    const x = mx + px * mw, y = my0 + py * mh;
    g.beginPath(); g.arc(x, y, tall ? 13 : 11, 0, 7); g.fillStyle = '#fff'; g.fill();
    g.beginPath(); g.arc(x, y, tall ? 9.5 : 8, 0, 7); g.fillStyle = '#C08A2E'; g.fill();
  }
  // counts
  const sy = my0 + mh + (tall ? 90 : 62);
  g.fillStyle = '#10223F'; g.font = `${tall ? 64 : 52}px ${serif}`;
  const cityLine = cities.length === 1 ? t.posterCities1 : fill(t.posterCitiesN, { n: cities.length });
  const provLine = provinces === 1 ? t.posterProv1 : fill(t.posterProvN, { n: provinces });
  fitText(g, `${cityLine} · ${provLine}`, W / 2, sy, W - 100);
  // stamps
  const cols = tall ? 5 : 6, size = tall ? 176 : 150, gap = tall ? 18 : 14, maxRows = tall ? 2 : 1;
  const cap = cols * maxRows;
  const shown = cities.slice(0, cities.length > cap ? cap - 1 : cap);
  const extra = cities.length - shown.length;
  const total = shown.length + (extra ? 1 : 0);
  const top = sy + (tall ? 50 : 34);
  const pos = (i: number) => {
    const row = Math.floor(i / cols), col = i % cols;
    const inRow = Math.min(cols, total - row * cols);
    return [(W - (inRow * size + (inRow - 1) * gap)) / 2 + col * (size + gap), top + row * (size + gap)] as const;
  };
  const defs = shown.map((c) => stampFor({ id: c.id, zh: c.zh, en: c.name, seal: c.seal }));
  const imgs = await Promise.all(defs.map((s, i) =>
    loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(stampSVG(s, { text: false, size: 240, uid: `poster-${i}` })))));
  defs.forEach((s, i) => {
    const [x0, y0] = pos(i);
    const f = FRAMES[s.shape] || FRAMES.square, k = size / 120;
    g.save(); g.translate(x0 + size / 2, y0 + size / 2); g.rotate((((i * 37) % 7) - 3) * Math.PI / 180); g.translate(-size / 2, -size / 2);
    g.drawImage(imgs[i], 0, 0, size, size);
    g.fillStyle = s.color; g.globalAlpha = 0.93; g.textAlign = 'center';
    g.font = `${(s.zh.length > 2 ? 14 : 16.5) * k}px ${brush}`; g.fillText(s.zh, size / 2, f.zh * k);
    g.font = `700 ${5.6 * k}px ${sans}`;
    const ls = 'letterSpacing' in g;
    if (ls) (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${1.3 * k}px`;
    fitText(g, s.en.toUpperCase(), size / 2, f.en * k, size * 0.8);
    if (ls) (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '0px';
    g.restore();
  });
  if (extra) {
    const [x0, y0] = pos(shown.length);
    g.strokeStyle = '#C9B48A'; g.setLineDash([6, 6]); g.lineWidth = 2;
    g.beginPath(); g.roundRect(x0 + 10, y0 + 10, size - 20, size - 20, 16); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#8A7350'; g.font = `${size * 0.26}px ${serif}`; g.textAlign = 'center';
    g.fillText(`+${extra}`, x0 + size / 2, y0 + size / 2 + size * 0.09);
  }
  // footer: logo, name and the site's address
  const fy = H - (tall ? 130 : 96);
  g.strokeStyle = 'rgba(31,79,168,.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(120, fy - 40); g.lineTo(W - 120, fy - 40); g.stroke();
  const lx = W / 2 - 150, lsz = 66;
  g.fillStyle = '#1F4FA8'; g.beginPath(); g.roundRect(lx, fy, lsz, lsz, 18); g.fill();
  g.save(); g.translate(lx + lsz * 0.11, fy + lsz * 0.11); const zs = lsz * 0.78 / 260; g.scale(zs, zs); g.translate(-25, -30);
  g.strokeStyle = '#fff'; g.lineWidth = 20; g.lineCap = 'round'; g.lineJoin = 'round';
  ZOU_PATHS.forEach((p) => g.stroke(new Path2D(p))); g.restore();
  g.textAlign = 'left'; g.fillStyle = '#10223F'; g.font = `48px ${serif}`; g.fillText('Go China', lx + lsz + 20, fy + 44);
  g.textAlign = 'center'; g.fillStyle = '#51607A'; g.font = `500 26px ${sans}`; fitText(g, window.location.host, W / 2, fy + lsz + 44, W - 160);

  const url = cv.toDataURL('image/png');
  const blob = await new Promise<Blob | null>((res) => cv.toBlob(res, 'image/png'));
  return { url, blob };
}

/** Draws centred text, shrinking it to fit the width. */
function fitText(g: CanvasRenderingContext2D, s: string, x: number, y: number, max: number) {
  const w = g.measureText(s).width;
  if (w <= max) { g.fillText(s, x, y); return; }
  g.save(); g.translate(x, y); g.scale(max / w, 1); g.fillText(s, 0, 0); g.restore();
}
