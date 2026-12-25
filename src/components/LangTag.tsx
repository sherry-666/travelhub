import type { Dict } from '@/lib/i18n';
import { fmt } from '@/lib/i18n';
import type { VideoLang } from '@/lib/types';

/** Small tag with the language a video is spoken in, named in the site's language. */
export function LangTag({ lang, d, className = '' }: { lang: VideoLang; d: Dict; className?: string }) {
  const name = d.videoLang[lang] ?? lang.toUpperCase();
  const label = fmt(d.videoLangLabel, { lang: name });
  return (
    <span title={label} aria-label={label}
      className={`inline-flex items-center gap-1 h-6 px-2 rounded-md text-xs font-semibold whitespace-nowrap ${className}`}>
      <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
        <path d="M2.5 3.5h11v7h-6l-3 2.5v-2.5h-2z" />
      </svg>
      {name}
    </span>
  );
}
