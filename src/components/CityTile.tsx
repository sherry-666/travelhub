import Link from 'next/link';
import 'server-only';
import { getPoisByCity, getVideosByCity } from '@/lib/data';
import { fmt, href, tr, type Dict } from '@/lib/i18n';
import type { City, Locale } from '@/lib/types';

export function CityTile({ c, lang, d, wide }: { c: City; lang: Locale; d: Dict; wide?: boolean }) {
  return (
    <Link href={href(lang, `/city/${c.id}`)} className="group flex flex-col bg-white border border-line rounded-[22px] overflow-hidden no-underline text-ink hover:border-mist hover:shadow-[0_6px_20px_rgba(31,79,168,.12)]">
      <div className={`relative ${wide ? 'h-40' : 'h-32'} flex items-center justify-center overflow-hidden`} style={{ background: c.tint }}>
        <svg viewBox="0 0 200 60" preserveAspectRatio="none" className="absolute bottom-0 w-full h-10" aria-hidden="true">
          <path d="M0 30 Q 25 15 50 30 T 100 30 T 150 30 T 200 30" fill="none" stroke="rgba(255,255,255,.35)" strokeWidth="2" />
          <path d="M0 42 Q 25 27 50 42 T 100 42 T 150 42 T 200 42" fill="none" stroke="rgba(255,255,255,.2)" strokeWidth="2" />
        </svg>
        <span lang="zh" className="relative font-hanzi text-white text-[54px] leading-none drop-shadow-sm">{c.zh}</span>
      </div>
      <div className="p-4 flex flex-col gap-1">
        <span className="font-serif text-xl">{tr(c.name, lang)}</span>
        <span className="text-[13px] text-muted leading-snug">{tr(c.tagline, lang)}</span>
        <span className="text-[13px] text-muted-2 mt-1">{fmt(d.common.sights, { n: getPoisByCity(c.id).length })} · {fmt(d.common.videos, { n: getVideosByCity(c.id).length })}</span>
      </div>
    </Link>
  );
}
