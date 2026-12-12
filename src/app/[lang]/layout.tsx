import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DM_Sans, DM_Serif_Display, Noto_Serif_SC } from 'next/font/google';
import 'maplibre-gl/dist/maplibre-gl.css';
import '../globals.css';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { getDict, isLocale } from '@/lib/i18n';
import { LOCALES } from '@/lib/types';

const sans = DM_Sans({ variable: '--font-dm-sans', subsets: ['latin', 'latin-ext'] });
const serif = DM_Serif_Display({ variable: '--font-dm-serif', weight: '400', subsets: ['latin', 'latin-ext'] });
const hanzi = Noto_Serif_SC({ variable: '--font-noto-serif-sc', weight: '700', preload: false });

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<'/[lang]'>): Promise<Metadata> {
  const { lang } = await params;
  const d = getDict(isLocale(lang) ? lang : 'en');
  return {
    title: { default: `Go China · ${d.home.title}`, template: '%s · Go China' },
    description: d.home.lede,
    alternates: { languages: Object.fromEntries(LOCALES.map((l) => [l, `/${l}`])) },
  };
}

export default async function RootLayout({ children, params }: LayoutProps<'/[lang]'>) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const d = getDict(lang);
  return (
    <html lang={lang} className={`${sans.variable} ${serif.variable} ${hanzi.variable} antialiased`}>
      <body className="min-h-screen flex flex-col">
        <Header lang={lang} d={d.nav} langNames={d.langName} />
        <Wave />
        <div className="flex-1">{children}</div>
        <Footer lang={lang} d={d} />
      </body>
    </html>
  );
}

function Wave() {
  const d1 = 'M0 20 ' + Array.from({ length: 20 }, (_, i) => (i === 0 ? 'Q 30 0 60 20' : `T ${60 * (i + 1)} 20`)).join(' ');
  const d2 = 'M0 30 ' + Array.from({ length: 20 }, (_, i) => (i === 0 ? 'Q 30 10 60 30' : `T ${60 * (i + 1)} 30`)).join(' ');
  return (
    <svg aria-hidden="true" viewBox="0 0 1200 40" preserveAspectRatio="none" className="block w-full h-[22px]">
      <path d={d1} fill="none" stroke="#1F4FA8" strokeWidth="2" />
      <path d={d2} fill="none" stroke="#9DBBE6" strokeWidth="1.5" />
    </svg>
  );
}
