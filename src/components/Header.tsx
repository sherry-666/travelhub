'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Dict } from '@/lib/i18n';
import { LOCALES, type Locale } from '@/lib/types';

export function Header({ lang, d, langNames }: { lang: Locale; d: Dict['nav']; langNames: Dict['langName'] }) {
  const pathname = usePathname() ?? `/${lang}`;
  const rest = pathname.replace(/^\/(en|es|fr)(?=\/|$)/, '');
  const links = [
    { href: `/${lang}/destinations`, label: d.destinations, match: ['/destinations', '/city', '/sight'] },
    { href: `/${lang}/routes`, label: d.routes, match: ['/routes', '/video'] },
    { href: `/${lang}/creators`, label: d.creators, match: ['/creators', '/creator'] },
  ];
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-line">
      <div className="mx-auto max-w-[1280px] px-6 h-[72px] flex items-center gap-6">
        <Link href={`/${lang}`} className="flex items-center gap-2.5 no-underline text-ink shrink-0" aria-label="Luxian home">
          <span aria-hidden="true" className="w-9 h-9 rounded-[10px] bg-cobalt text-white flex items-center justify-center font-hanzi text-lg">路</span>
          <span className="font-serif text-2xl">Luxian</span>
        </Link>
        <nav aria-label="Main" className="hidden md:flex items-center gap-1">
          {links.map((l) => {
            const on = l.match.some((m) => rest.startsWith(m));
            return (
              <Link key={l.href} href={l.href} aria-current={on ? 'page' : undefined}
                className={`no-underline px-3.5 h-10 inline-flex items-center rounded-full text-[15px] font-semibold ${on ? 'bg-[#E8EEF7] text-ink' : 'text-muted hover:text-ink'}`}>
                {l.label}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-3 min-w-0">
          <form action={`/${lang}/search`} className="hidden sm:flex items-center gap-2 h-11 px-4 rounded-full bg-ground border border-line w-[min(320px,30vw)]">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#51607A" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
            <label className="sr-only" htmlFor="site-search">{d.searchLabel}</label>
            <input id="site-search" name="q" type="search" placeholder={d.search}
              className="bg-transparent outline-none text-[15px] w-full min-w-0 placeholder:text-muted-2" />
          </form>
          <div role="group" aria-label="Language" className="flex bg-[#E8EEF7] rounded-full p-[3px]">
            {LOCALES.map((l) => (
              <Link key={l} href={`/${l}${rest}`} hrefLang={l} lang={l} title={langNames[l]} aria-current={l === lang ? 'true' : undefined}
                className={`no-underline h-9 min-w-11 px-2.5 inline-flex items-center justify-center rounded-full text-[13px] font-semibold ${l === lang ? 'bg-white text-ink shadow-sm' : 'text-muted'}`}>
                {l.toUpperCase()}
              </Link>
            ))}
          </div>
        </div>
      </div>
      <nav aria-label="Main mobile" className="md:hidden flex gap-1 px-4 pb-2 overflow-x-auto">
        {links.map((l) => (
          <Link key={l.href} href={l.href} className="no-underline px-3 h-9 inline-flex items-center rounded-full text-sm font-semibold text-muted bg-ground border border-line shrink-0">{l.label}</Link>
        ))}
        <Link href={`/${lang}/search`} className="no-underline px-3 h-9 inline-flex items-center rounded-full text-sm font-semibold text-muted bg-ground border border-line shrink-0">{d.searchLabel}</Link>
      </nav>
    </header>
  );
}
