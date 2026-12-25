import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isLocale } from '@/lib/i18n';
import { getAccountDict } from '@/lib/i18nAccount';
import { clip, pageMeta } from '@/lib/seo';
import { PRIVACY } from './text';

export async function generateMetadata({ params }: PageProps<'/[lang]/privacy'>): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return pageMeta(lang, '/privacy', { title: getAccountDict(lang).privacyPolicy, description: clip(PRIVACY[lang].intro) });
}

export default async function PrivacyPage({ params }: PageProps<'/[lang]/privacy'>) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const { updated, intro, sections } = PRIVACY[lang];
  return (
    <main className="max-w-[760px] mx-auto px-4 sm:px-6 py-8 flex flex-col gap-8">
      <header className="flex flex-col gap-3">
        <h1 className="font-serif text-[34px] sm:text-[44px] leading-tight">{getAccountDict(lang).privacyPolicy}</h1>
        <p className="text-sm text-muted">{updated}</p>
        <p className="text-[17px]">{intro}</p>
      </header>
      {sections.map(({ title, body }) => (
        <section key={title} className="flex flex-col gap-3 [&_a]:underline [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-2">
          <h2 className="font-serif text-2xl">{title}</h2>
          {body}
        </section>
      ))}
    </main>
  );
}
