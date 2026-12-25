import Link from 'next/link';
import localFont from 'next/font/local';
import { Heart } from './account/Heart';
import { cityItem } from './account/items';

// Only the single-character seals on ranked city photos use this brush font.
const sealFont = localFont({
  src: './fonts/MaShanZheng-Seals.woff2',
  preload: false,
  adjustFontFallback: false,
  fallback: ['var(--font-hanzi)'],
});

export type DestData = {
  id: string; href: string; name: string; zh: string; seal: string; tint: string;
  img?: { src: string; alt: string; position?: string };
  /** "30 videos · 12 creators" */
  count: string;
  /** Label of the video row. */
  videosIn: string;
  sights: { id: string; href: string; name: string; zh: string }[];
  videos: { id: string; href: string; title: string; yt?: string; time: string }[];
};

/** A ranked city: photo, top sights and newest videos (home page, Explore, a chosen province). */
export function DestCard({ x, rank, topSights }: { x: DestData; rank: number; topSights: string }) {
  return (
    <li className="relative flex flex-col bg-white border border-line rounded-[22px] overflow-hidden">
      <Link href={x.href} className="group relative block h-44 overflow-hidden no-underline" style={{ background: x.tint }}>
        {x.img ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={x.img.src} alt={x.img.alt} loading="lazy" decoding="async" className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" style={{ objectPosition: x.img.position }} />
            <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[rgba(16,34,63,.5)] via-transparent to-transparent" />
          </>
        ) : (
          <span lang="zh" aria-hidden="true" className="absolute inset-0 flex items-center justify-center font-hanzi text-white text-[54px] leading-none">{x.zh}</span>
        )}
        <svg viewBox="0 0 200 60" preserveAspectRatio="none" className="absolute bottom-0 w-full h-8" aria-hidden="true">
          <path d="M0 42 Q 25 27 50 42 T 100 42 T 150 42 T 200 42" fill="none" stroke="rgba(255,255,255,.45)" strokeWidth="2" />
        </svg>
        <span className="absolute left-3 top-3 min-w-8 h-8 px-2 rounded-full bg-white text-ink text-sm font-bold flex items-center justify-center">{rank}</span>
        <span lang="zh" aria-hidden="true" className={`absolute right-3 bottom-3 w-10 h-10 rounded-[11px] border-2 border-white/80 text-white ${sealFont.className} text-[20px] flex items-center justify-center shadow-sm`} style={{ background: x.tint }}>{x.seal}</span>
      </Link>
      <Heart item={cityItem(x.id)} label={x.name} onImage />
      <div className="p-4 flex flex-col gap-3 flex-1">
        <div className="flex items-baseline justify-between gap-2 flex-wrap">
          <Link href={x.href} className="font-serif text-[26px] leading-tight text-ink no-underline hover:underline">{x.name}</Link>
          <span className="text-[13px] text-muted-2">{x.count}</span>
        </div>
        {x.sights.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-bold tracking-[.06em] uppercase text-muted-2">{topSights}</span>
            <ul className="flex flex-wrap gap-1.5">
              {x.sights.map((p) => (
                <li key={p.id}>
                  <Link href={p.href} className="inline-flex items-center gap-1.5 min-h-9 px-3 rounded-full bg-[#EEF3FA] border border-line text-ink no-underline text-[13px] font-semibold hover:border-mist">
                    {p.name}<span lang="zh" className="font-hanzi text-xs text-muted-2">{p.zh}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
        <ul className="grid grid-cols-3 gap-2 mt-auto" aria-label={x.videosIn}>
          {x.videos.map((v) => (
            <li key={v.id}>
              <Link href={v.href} title={v.title} className="relative block aspect-video rounded-[10px] overflow-hidden" style={{ background: x.tint }}>
                {v.yt && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`https://i.ytimg.com/vi/${v.yt}/mqdefault.jpg`} alt={v.title} loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
                )}
                <span className="absolute right-1 bottom-1 bg-[rgba(16,34,63,.85)] text-white text-[11px] font-semibold px-1.5 rounded">{v.time}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </li>
  );
}
