import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DM_Sans, DM_Serif_Display, Ma_Shan_Zheng, Noto_Serif_SC } from 'next/font/google';
import 'maplibre-gl/dist/maplibre-gl.css';
import '../globals.css';
import '../account.css';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { AccountProvider } from '@/components/account/AccountProvider';
import { getDict, isLocale } from '@/lib/i18n';
import { siteOrigin } from '@/lib/siteOrigin';
import { LOCALES } from '@/lib/types';

const sans = DM_Sans({ variable: '--font-dm-sans', subsets: ['latin', 'latin-ext'] });
const serif = DM_Serif_Display({ variable: '--font-dm-serif', weight: '400', subsets: ['latin', 'latin-ext'] });
const hanzi = Noto_Serif_SC({ variable: '--font-noto-serif-sc', weight: '700', preload: false });
// Brush lettering on travel stamps only; loaded on demand.
const brush = Ma_Shan_Zheng({ variable: '--font-brush', weight: '400', preload: false });

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<'/[lang]'>): Promise<Metadata> {
  const { lang } = await params;
  const d = getDict(isLocale(lang) ? lang : 'en');
  // Canonical address, language versions and share preview are per page: see src/lib/seo.ts.
  return {
    metadataBase: new URL(siteOrigin),
    title: { default: d.home.title, template: '%s · Go China' },
    description: d.home.lede,
  };
}

export default async function RootLayout({ children, params }: LayoutProps<'/[lang]'>) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const d = getDict(lang);
  return (
    <html lang={lang} className={`${sans.variable} ${serif.variable} ${hanzi.variable} ${brush.variable} antialiased`}>
      <body className="min-h-screen flex flex-col">
        <AccountProvider lang={lang}>
          <Header lang={lang} d={d.nav} langNames={d.langName} />
          <Wave />
          <div className="flex-1">{children}</div>
          <Footer lang={lang} d={d} />
        </AccountProvider>
      </body>
    </html>
  );
}

function Wave() {
  // One wavelength is 120 (a crest then a trough). Paths run one wavelength past each edge,
  // so the sideways drift (globals.css .lx-wave-*) never shows an end.
  const wave = (y: number, top: number) => `M-120 ${y} Q -90 ${top} -60 ${y} ` + Array.from({ length: 23 }, (_, i) => `T ${60 * i} ${y}`).join(' ');
  return (
    <svg aria-hidden="true" viewBox="0 0 1200 40" preserveAspectRatio="none" className="block w-full h-[22px] overflow-hidden">
      <path className="lx-wave-a" d={wave(20, 0)} fill="none" stroke="#1F4FA8" strokeWidth="2" />
      <path className="lx-wave-b" d={wave(30, 10)} fill="none" stroke="#9DBBE6" strokeWidth="1.5" />
    </svg>
  );
}
