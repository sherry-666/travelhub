import type { Metadata } from 'next';
import Link from 'next/link';
import { lang as langInAddress } from 'next/root-params';
import { getDict, href, isLocale } from '@/lib/i18n';

// This file gets no props, so the language comes from the address. Next.js sends the page along
// with every other page of the site: keep it small.
async function pageLang() {
  const lang = await langInAddress();
  return lang && isLocale(lang) ? lang : 'en';
}

export async function generateMetadata(): Promise<Metadata> {
  return { title: getDict(await pageLang()).notFound.title };
}

export default async function NotFound() {
  const lang = await pageLang();
  const d = getDict(lang);
  return (
    <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16 sm:py-20 flex flex-col gap-4 items-start">
      <h1 className="font-serif text-[36px] sm:text-[44px] leading-tight">{d.notFound.title}</h1>
      <p className="text-muted">{d.notFound.text}</p>
      <p className="flex flex-wrap gap-x-6 gap-y-3 font-semibold">
        <Link href={href(lang)}>{d.notFound.home} →</Link>
        <Link href={href(lang, '/destinations')}>{d.nav.destinations}</Link>
        <Link href={href(lang, '/search')}>{d.nav.searchLabel}</Link>
      </p>
    </main>
  );
}
