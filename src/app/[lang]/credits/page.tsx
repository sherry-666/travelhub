import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import provinces from '@/lib/provinceNames.json';
import photos from '@/lib/provincePhotos.json';
import { PhotoCredit } from '@/components/PhotoCredit';
import { allCityImages, commonsPage, getCityImage, licenceUrl } from '@/lib/cityImages';
import { getCities, loadData } from '@/lib/data';
import { allTripMusic, allTripPhotos, allTripVideos } from '@/lib/tripPhotos';
import { TRIPS } from '@/lib/favoritesQuiz';
import { getDict, href, isLocale, tr } from '@/lib/i18n';
import { pageMeta } from '@/lib/seo';

// Data comes from MongoDB through an in-memory cache (see src/lib/data.ts).
export const revalidate = 3600;

export async function generateMetadata({ params }: PageProps<'/[lang]/credits'>): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const d = getDict(lang);
  return pageMeta(lang, '/credits', { title: d.photos.creditsTitle, description: d.photos.creditsIntro });
}

export default async function CreditsPage({ params }: PageProps<'/[lang]/credits'>) {
  const { lang } = await params;
  await loadData();
  if (!isLocale(lang)) notFound();
  const d = getDict(lang);
  const imgs = new Map(allCityImages());
  const tripPhotos = allTripPhotos();
  const tripMusic = allTripMusic();
  const tripVideos = allTripVideos();
  return (
    <main className="max-w-[900px] mx-auto px-4 sm:px-6 py-8 flex flex-col gap-6">
      <h1 className="font-serif text-[44px]">{d.photos.creditsTitle}</h1>
      <p className="text-muted -mt-2 max-w-[68ch]">{d.photos.creditsIntro}</p>
      <section>
        <h2 className="font-serif text-2xl mb-3">{d.explore.provincePhotos}</h2>
        <ul className="divide-y divide-line bg-white rounded-[22px]">
          {Object.entries(photos).map(([id, img]) => (
            <li key={id} id={`photo-${id}`} className="p-4 flex flex-wrap gap-x-4 scroll-mt-16 target:bg-line-soft">
              <Link className="font-semibold sm:w-44" href={`${href(lang, '/destinations')}#provinces/${id}`}>
                {tr(provinces[id as keyof typeof provinces], lang)}
              </Link>
              <PhotoCredit img={{ ...img, page: commonsPage(img) }} d={d} className="text-sm text-muted" />
            </li>
          ))}
        </ul>
      </section>
      <ul className="flex flex-col divide-y divide-line bg-white border border-line rounded-[22px]">
        {getCities().map((c) => {
          const own = imgs.get(c.id);
          const img = own ? { ...own, page: commonsPage(own) } : getCityImage(c.id);
          return (
            <li key={c.id} className="p-4 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4">
              <Link href={href(lang, `/city/${c.id}`)} className="font-semibold sm:w-44 shrink-0">{tr(c.name, lang)}</Link>
              <span className="text-[14px] text-muted">
                {img ? <PhotoCredit img={img} d={d} /> : d.photos.noPhoto}
              </span>
            </li>
          );
        })}
      </ul>
      {tripPhotos.length > 0 && (
        <section className="flex flex-col gap-3 pt-4" aria-labelledby="trip-photos">
          <h2 id="trip-photos" className="font-serif text-3xl">{d.photos.tripsTitle}</h2>
          <p className="text-muted max-w-[68ch]">{d.photos.tripsIntro}</p>
          <ul className="flex flex-col divide-y divide-line bg-white border border-line rounded-[22px]">
            {TRIPS.map((trip) => {
              const ps = tripPhotos.filter((p) => p.trip === trip.id);
              if (!ps.length) return null;
              return (
                <li key={trip.id} className="p-4 flex flex-col sm:flex-row gap-1 sm:gap-4">
                  <span className="font-semibold sm:w-44 shrink-0">{trip.name[lang]}</span>
                  <ul className="flex flex-col gap-1 text-[14px] text-muted">
                    {ps.map((p) => <li key={p.id}>{p.shows && <span className="text-ink">{p.shows} · </span>}<PhotoCredit img={p} d={d} /></li>)}
                  </ul>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {tripMusic.length > 0 && (
        <section className="flex flex-col gap-3 pt-4" aria-labelledby="trip-music">
          <h2 id="trip-music" className="font-serif text-3xl">{d.photos.musicTitle}</h2>
          <p className="text-muted max-w-[68ch]">{d.photos.musicIntro}</p>
          <ul className="flex flex-col divide-y divide-line bg-white border border-line rounded-[22px]">
            {TRIPS.map((trip) => {
              const m = tripMusic.find((x) => x.trip === trip.id);
              if (!m) return null;
              const lic = licenceUrl(m.licence);
              return (
                <li key={trip.id} className="p-4 flex flex-col sm:flex-row gap-1 sm:gap-4">
                  <span className="font-semibold sm:w-44 shrink-0">{trip.name[lang]}</span>
                  <span className="text-[14px] text-muted">
                    {m.shows && <span className="text-ink">{m.shows} · </span>}
                    {d.photos.composer} {m.artist}, {lic ? <a href={lic} target="_blank" rel="noopener noreferrer license">{m.licence}</a> : m.licence},{' '}
                    <a href={m.page} target="_blank" rel="noopener noreferrer">Wikimedia Commons</a>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {tripVideos.length > 0 && (
        <section className="flex flex-col gap-3 pt-4" aria-labelledby="trip-videos">
          <h2 id="trip-videos" className="font-serif text-3xl">{d.photos.videosTitle}</h2>
          <p className="text-muted max-w-[68ch]">{d.photos.videosIntro}</p>
          <ul className="flex flex-col divide-y divide-line bg-white border border-line rounded-[22px]">
            {TRIPS.map((trip) => {
              const v = tripVideos.find((x) => x.trip === trip.id);
              if (!v) return null;
              return (
                <li key={trip.id} className="p-4 flex flex-col sm:flex-row gap-1 sm:gap-4">
                  <span className="font-semibold sm:w-44 shrink-0">{trip.name[lang]}</span>
                  <span className="text-[14px] text-muted">
                    {d.photos.footage}: {[['pexels.com', 'Pexels'], ['pixabay.com', 'Pixabay'], ['wikimedia.org', 'Wikimedia Commons']].filter(([h]) => v.footage.some((u) => u.includes(h))).map(([, n]) => n).join(', ')}{' '}
                    {v.footage.map((u, k) => <span key={u}>{k > 0 && ' '}<a href={u} target="_blank" rel="noopener noreferrer">{k + 1}</a></span>)}
                    {v.attribution && ` (${v.attribution})`}
                    {' · '}{d.photos.musicMadeWith} {v.music}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </main>
  );
}
