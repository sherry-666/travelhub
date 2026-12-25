import Link from 'next/link';
import { LogoMark } from '@/components/Logo';
import type { Dict } from '@/lib/i18n';
import { getAccountDict } from '@/lib/i18nAccount';
import type { Locale } from '@/lib/types';

export function Footer({ lang, d }: { lang: Locale; d: Dict }) {
  return (
    <footer className="mt-16 border-t border-line bg-white">
      <div className="mx-auto max-w-[1280px] px-6 py-10 flex flex-wrap gap-8 justify-between text-sm text-muted">
        <div className="max-w-[460px] flex flex-col gap-2">
          <span className="flex items-center gap-2 font-serif text-xl text-ink"><LogoMark className="w-7 h-7" />Go China</span>
          <p className="m-0">{d.common.mapCredit} {d.common.ytCredit}</p>
        </div>
        <nav aria-label={d.common.footer} className="flex gap-6 flex-wrap">
          <Link href={`/${lang}/destinations`}>{d.nav.destinations}</Link>
          <Link href={`/${lang}/creators`}>{d.nav.creators}</Link>
          <Link href={`/${lang}/credits`}>{d.photos.credits}</Link>
          <Link href={`/${lang}/privacy`}>{getAccountDict(lang).privacyPolicy}</Link>
        </nav>
      </div>
    </footer>
  );
}
