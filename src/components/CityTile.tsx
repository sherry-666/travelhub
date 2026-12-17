import Link from 'next/link';
import 'server-only';
import { getCityImage } from '@/lib/cityImages';
import { getPoisByCity, getVideosByCity } from '@/lib/data';
import { fmt, href, tr, type Dict } from '@/lib/i18n';
import type { City, Locale } from '@/lib/types';
import { Heart } from './account/Heart';
import { cityItem } from './account/items';

export function CityTile({ c, lang, d, wide }: { c: City; lang: Locale; d: Dict; wide?: boolean }) {
  const img = getCityImage(c.id);
  return (
    <div className="relative grid">
    <Link href={href(lang, `/city/${c.id}`)} className="group flex flex-col bg-white border border-line rounded-[22px] overflow-hidden no-underline text-ink hover:border-mist hover:shadow-[0_6px_20px_rgba(31,79,168,.12)]">
      {img ? (
        <div className={`relative ${wide ? 'h-44' : 'h-36'} overflow-hidden`} style={{ background: c.tint }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img.src} alt={img.shows ?? ''} loading="lazy" decoding="async" className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
          <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[rgba(16,34,63,.55)] via-[rgba(16,34,63,.05)] to-transparent" />
          <svg viewBox="0 0 200 60" preserveAspectRatio="none" className="absolute bottom-0 w-full h-8" aria-hidden="true">
            <path d="M0 42 Q 25 27 50 42 T 100 42 T 150 42 T 200 42" fill="none" stroke="rgba(255,255,255,.45)" strokeWidth="2" />
          </svg>
          <span lang="zh" aria-hidden="true" className="absolute left-3 bottom-3 w-11 h-11 rounded-[12px] border-2 border-white/80 text-white font-hanzi text-[22px] flex items-center justify-center shadow-sm" style={{ background: c.tint }}>{c.seal}</span>
        </div>
      ) : (
        <div className={`relative ${wide ? 'h-40' : 'h-32'} flex items-center justify-center overflow-hidden`} style={{ background: c.tint }}>
          <svg viewBox="0 0 200 60" preserveAspectRatio="none" className="absolute bottom-0 w-full h-10" aria-hidden="true">
            <path d="M0 30 Q 25 15 50 30 T 100 30 T 150 30 T 200 30" fill="none" stroke="rgba(255,255,255,.35)" strokeWidth="2" />
            <path d="M0 42 Q 25 27 50 42 T 100 42 T 150 42 T 200 42" fill="none" stroke="rgba(255,255,255,.2)" strokeWidth="2" />
          </svg>
          <span lang="zh" className="relative font-hanzi text-white text-[54px] leading-none drop-shadow-sm">{c.zh}</span>
        </div>
      )}
      <div className="p-4 flex flex-col gap-1">
        <span className="font-serif text-xl">{tr(c.name, lang)}</span>
        <span className="text-[13px] text-muted leading-snug">{tr(c.tagline, lang)}</span>
        <span className="text-[13px] text-muted-2 mt-1">{fmt(d.common.sights, { n: getPoisByCity(c.id).length })} · {fmt(d.common.videos, { n: getVideosByCity(c.id).length })}</span>
      </div>
    </Link>
    <Heart item={cityItem(c.id)} label={tr(c.name, lang)} onImage />
    </div>
  );
}
