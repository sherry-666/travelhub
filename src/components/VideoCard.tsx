import Link from 'next/link';
import type { Dict } from '@/lib/i18n';
import { fmt, mmss } from '@/lib/i18n';
import type { VideoCardData } from '@/lib/view';
import { TagIcons } from './TagIcons';
import { LangTag } from './LangTag';
import { Heart } from './account/Heart';
import { videoItem } from './account/items';

export function VideoCover({ v, photo }: { v: VideoCardData; photo?: string }) {
  return (
    <span className="absolute inset-0" style={{ background: v.tint }}>
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} alt="" className="absolute inset-0 w-full h-full object-cover" />
      ) : (
        <svg viewBox="0 0 160 90" className="absolute inset-0 w-full h-full" aria-hidden="true">
          <path d="M0 70 Q 20 60 40 70 T 80 70 T 120 70 T 160 70" fill="none" stroke="rgba(255,255,255,.18)" strokeWidth="1.2" />
          <path d="M0 78 Q 20 68 40 78 T 80 78 T 120 78 T 160 78" fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="1.2" />
          <polyline points={v.thumbPts} fill="none" stroke="#fff" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" strokeDasharray="1 4.5" />
          {v.thumbPts.split(' ').map((p, i) => { const [x, y] = p.split(','); return <circle key={i} cx={x} cy={y} r="2.6" fill="#fff" />; })}
        </svg>
      )}
      {v.youtubeVideoId && (
        <span className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(https://i.ytimg.com/vi/${encodeURIComponent(v.youtubeVideoId)}/hqdefault.jpg)` }} />
      )}
    </span>
  );
}

export function VideoThumb({ v, d, badge }: { v: VideoCardData; d: Dict; badge?: React.ReactNode }) {
  return (
    <div className="relative aspect-video rounded-[12px] overflow-hidden">
      <VideoCover v={v} />
      <LangTag lang={v.lang} d={d} className="absolute left-2.5 top-2.5 bg-white text-ink" />
      {badge}
      <span className="absolute right-2.5 bottom-2.5 bg-[rgba(16,34,63,.85)] text-white text-xs font-semibold px-2 py-1 rounded-md">
        {mmss(v.durationSec)} · {fmt(d.common.stops, { n: v.stopCount })}
      </span>
    </div>
  );
}

export function VideoCard({ v, d, badge, action }: { v: VideoCardData; d: Dict; badge?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <article className="relative flex flex-col gap-2.5 bg-white border border-line rounded-[22px] p-2.5 pb-3.5">
      <Link href={v.href} className="flex flex-col gap-2.5 no-underline text-ink">
        <VideoThumb v={v} d={d} badge={badge} />
        <span className="px-1 font-semibold text-[15px] leading-snug">{v.title}</span>
      </Link>
      {v.creatorId && (
        // Over the thumbnail: top right, or bottom left when a badge already sits top right.
        <Heart item={videoItem(v.id, v.cityId, v.creatorId)} label={v.title} onImage small
          style={badge ? { top: 0, right: 'auto', left: 14, marginTop: 'calc(10px + (100% - 20px) * 9 / 16 - 44px)' } : { top: 14, right: 14 }} />
      )}
      <div className="px-1 flex items-center justify-between gap-2">
        <span className="min-w-0 text-[13px] text-muted-2"><Link href={v.creatorHref} className="text-muted-2 no-underline hover:underline">{v.creatorName}</Link> · {v.cityLabel}</span>
        <span className="flex items-center gap-2 shrink-0"><TagIcons tags={v.tags} labels={d.tags} size={26} />{action}</span>
      </div>
    </article>
  );
}

export function Avatar({ initials, tint, src, size = 44 }: { initials: string; tint: string; src?: string; size?: number }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" aria-hidden="true" width={size} height={size} loading="lazy"
      className="shrink-0 rounded-full object-cover" style={{ width: size, height: size, background: tint }} />;
  }
  return (
    <span aria-hidden="true" className="shrink-0 rounded-full text-white flex items-center justify-center font-bold"
      style={{ width: size, height: size, background: tint, fontSize: size * 0.32 }}>{initials}</span>
  );
}

export function SampleTag({ d }: { d: Dict }) {
  return <span className="inline-flex items-center h-6 px-2 rounded-md bg-[#FFF4DD] text-[#7A5410] text-xs font-semibold" title={d.common.sampleNote}>{d.common.sample}</span>;
}
