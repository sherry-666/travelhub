import localFont from 'next/font/local';
import type { CreatorProfile } from '@/lib/creatorProfiles';
import { fmt, type Dict } from '@/lib/i18n';
import { ZouGlyph } from './Logo';
import { Avatar, SampleTag } from './VideoCard';

const brush = localFont({ src: './fonts/MaShanZheng-Creators.ttf', adjustFontFallback: false, preload: false });

export function CreatorCover({ c, d, profile = false }: { c: CreatorProfile; d: Dict; profile?: boolean }) {
  const t = d.creator;
  const Heading = profile ? 'h1' : 'h2';
  const stats = [
    c.cityIds.length === 1 ? t.city : fmt(t.cityCount, { n: c.cityIds.length }),
    c.videoCount === 1 ? t.video : fmt(d.common.videos, { n: c.videoCount }),
    c.placeCount === 1 ? t.place : fmt(t.placeCount, { n: c.placeCount }),
  ];
  return (
    <div className={`relative isolate overflow-hidden bg-ink text-white flex items-end p-4 ${profile ? 'min-h-44 sm:min-h-60 sm:p-7' : 'min-h-40 sm:min-h-44'}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/creators/covers/${c.cover}.webp`} alt="" loading={profile ? 'eager' : 'lazy'}
        className="absolute inset-0 -z-20 w-full h-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-105" />
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,#05142bf5,transparent_76%),linear-gradient(-130deg,#0d204962,transparent_38%)]" />
      <span lang="zh" aria-hidden="true" className={`absolute right-4 top-3 flex items-center gap-1.5 [writing-mode:vertical-rl] text-[31px] leading-none drop-shadow-md ${brush.className}`}>
        {c.brush}<span className="size-[17px] p-0.5 bg-[#b33626] border border-[#ffab8c] rotate-3 rounded-[3px]"><ZouGlyph /></span>
      </span>
      {c.sample && <div className="absolute top-3 left-3"><SampleTag d={d} /></div>}
      <div className="flex items-center gap-3 pt-18 w-full">
        <span className="rounded-full ring-2 ring-white shadow-md shrink-0"><Avatar initials={c.initials} tint={c.tint} src={c.avatar} size={profile ? 62 : 50} /></span>
        <div className="min-w-0 drop-shadow-md">
          <Heading className={`font-serif leading-tight text-balance wrap-anywhere ${profile ? 'text-3xl sm:text-[40px]' : 'text-[26px]'}`}>{c.name}</Heading>
          <p className="text-[13px] font-medium mt-1 text-pretty">{stats.join(' · ')}</p>
        </div>
      </div>
    </div>
  );
}
