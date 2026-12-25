'use client';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { fmt } from '@/lib/i18n';
import { Cards, type CityCard } from './AllCities';
import { DestCard, type DestData } from './DestCard';
import { ProvinceIcon } from './ProvinceIcon';
import { chooseProvince, useProvince } from './useProvince';

export type ProvinceInfo = {
  id: string; name: string; zh: string; intro: string;
  /** What the Chinese name means, in English: "South of the Clouds". */
  meaning: string;
  /** The place in the photo, and where its credit is. */
  place: string; credit: string;
  /** "12 cities", "84 places", "60 videos" */
  stats: string[];
  /** The most filmed cities, best first. Empty when the province has too few cities to rank. */
  top: DestData[];
  /** Every city, the most filmed first: as ranked cards when there are only a few, else as small tiles. */
  few: DestData[]; all: CityCard[];
};

/** Explore page: the chosen province's introduction, top destinations and all its destinations. */
export function ProvinceGuide({ provinces, t }: {
  provinces: ProvinceInfo[];
  t: { allChina: string; topIn: string; topSub: string; allIn: string; topSights: string; none: string; credits: string };
}) {
  const { province } = useProvince();
  const p = provinces.find((x) => x.id === province);
  if (!p) return null;
  // This part goes away, so go back up to the map.
  const back = () => { chooseProvince(); document.getElementById('provinces')?.scrollIntoView({ block: 'start' }); };
  return (
    <div id="province-guide" className="flex flex-col gap-10 scroll-mt-20">
      <section aria-labelledby="province-title" className="grid md:grid-cols-[2fr_3fr] bg-white border border-line rounded-[22px] overflow-hidden">
        <figure className="relative min-h-52 md:min-h-72 bg-line-soft">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img key={p.id} src={`/provinces/${p.id}.webp`} alt={p.place} className="absolute inset-0 w-full h-full object-cover" />
          <figcaption className="absolute inset-x-0 bottom-0 pt-8 pb-3 px-4 flex items-end justify-between gap-3 text-white text-sm font-semibold bg-linear-to-t from-[#071830cc] to-transparent">
            {p.place}
            <Link href={p.credit} aria-label={t.credits} className="shrink-0 w-8 h-8 rounded-full grid place-items-center text-white no-underline bg-[#10223fa8]">©</Link>
          </figcaption>
        </figure>
        <div className="p-5 sm:p-8 flex flex-col justify-center gap-4" aria-live="polite">
          <div className="flex items-center gap-4">
            <ProvinceIcon id={p.id} size={56} />
            <div className="min-w-0">
              <h2 id="province-title" className="font-serif text-3xl sm:text-4xl leading-tight">{p.name} <span lang="zh" className="font-hanzi text-xl text-cobalt whitespace-nowrap">{p.zh}</span></h2>
              <p lang="en" className="text-[15px] text-muted-2 italic">“{p.meaning}”</p>
            </div>
          </div>
          <p className="text-[17px] leading-relaxed">{p.intro}</p>
          {p.stats.length > 0 && <p className="text-[15px] font-semibold text-muted">{p.stats.join(' · ')}</p>}
          <button type="button" onClick={back} className="self-start min-h-11 px-5 rounded-full border border-line font-semibold text-cobalt hover:border-cobalt">← {t.allChina}</button>
        </div>
      </section>
      {p.top.length > 0 && (
        <Section id="province-top" title={fmt(t.topIn, { x: p.name })} sub={t.topSub}><Ranked cities={p.top} topSights={t.topSights} /></Section>
      )}
      {p.few.length + p.all.length > 0 ? (
        <Section id="province-all" title={fmt(t.allIn, { x: p.name })}>
          {p.few.length > 0 ? <Ranked cities={p.few} topSights={t.topSights} /> : <Cards cities={p.all} />}
        </Section>
      ) : <p className="text-muted">{t.none}</p>}
    </div>
  );
}

const Ranked = ({ cities, topSights }: { cities: DestData[]; topSights: string }) => (
  <ol className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
    {cities.map((x, i) => <DestCard key={x.id} x={x} rank={i + 1} topSights={topSights} />)}
  </ol>
);

function Section({ id, title, sub, children }: { id: string; title: string; sub?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id={id} className="font-serif text-3xl">{title}</h2>
        {sub && <p className="text-[15px] text-muted">{sub}</p>}
      </div>
      {children}
    </section>
  );
}

/** The country-wide lists, put away while a province is chosen. */
export function AllChina({ children }: { children: ReactNode }) {
  return <div hidden={!!useProvince().province} className="flex flex-col gap-10 [&[hidden]]:hidden">{children}</div>;
}
