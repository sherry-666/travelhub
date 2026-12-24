import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AccountSettings } from '@/components/account/AccountSettings';
import { getDict, isLocale } from '@/lib/i18n';
import { getAccountDict } from '@/lib/i18nAccount';
import { pageMeta } from '@/lib/seo';

// Public shell; who is signed in is read in the browser, so nothing private is cached.
export async function generateMetadata({ params }: PageProps<'/[lang]/account'>): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return pageMeta(lang, '/account', {
    title: getAccountDict(lang).acctTitle, description: getDict(lang).home.lede, robots: { index: false, follow: false },
  });
}

export default async function AccountPage({ params }: PageProps<'/[lang]/account'>) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <main><AccountSettings /></main>;
}
