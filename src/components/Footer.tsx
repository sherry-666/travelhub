import Link from 'next/link';
import type { Dict } from '@/lib/i18n';
import type { Locale } from '@/lib/types';

export function Footer({ lang, d }: { lang: Locale; d: Dict }) {
  return (
    <footer className="mt-16 border-t border-line bg-white">
      <div className="mx-auto max-w-[1280px] px-6 py-10 flex flex-wrap gap-8 justify-between text-sm text-muted">
        <div className="max-w-[460px] flex flex-col gap-2">
          <span className="font-serif text-xl text-ink">Luxian <span className="font-hanzi text-base text-cobalt">路线</span></span>
          <p className="m-0">{d.common.sampleNote}</p>
          <p className="m-0">{d.common.mapCredit} Videos play in YouTube&apos;s embedded player.</p>
        </div>
        <nav aria-label="Footer" className="flex gap-6 flex-wrap">
          <Link href={`/${lang}/destinations`}>{d.nav.destinations}</Link>
          <Link href={`/${lang}/routes`}>{d.nav.routes}</Link>
          <Link href={`/${lang}/creators`}>{d.nav.creators}</Link>
        </nav>
      </div>
    </footer>
  );
}
