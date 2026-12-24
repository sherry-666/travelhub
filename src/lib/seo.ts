import 'server-only';
import type { Metadata } from 'next';
import { href } from './i18n';
import { LOCALES, type Locale } from './types';

const SITE_NAME = 'Go China';
/** Share picture for pages without a photo of their own. */
const DEFAULT_IMAGE = { url: '/share.jpg', width: 1200, height: 630, alt: SITE_NAME };
const OG_LOCALE: Record<Locale, string> = { en: 'en_US', es: 'es_ES', fr: 'fr_FR' };

type PageMeta = {
  title: string;
  description: string;
  /** A path on this site or a full URL. Leave out for the site's default share picture. */
  image?: { url: string; alt: string };
  type?: 'website' | 'profile' | 'video.other';
  robots?: Metadata['robots'];
};

/**
 * Metadata for one page: title, description, canonical address, its versions in the other
 * languages, and the preview shown when the link is shared.
 *
 * `path` is the page's own path without the language ("/city/chengdu"; "" for the home page).
 * Next merges metadata shallowly, so each page must set all of this itself: anything put in the
 * layout would point every page at the same address. Relative URLs use the layout's metadataBase.
 */
export function pageMeta(lang: Locale, path: string, { title, description, image, type = 'website', robots }: PageMeta): Metadata {
  const url = href(lang, path);
  return {
    // The home page's title already names the site.
    title: path ? title : { absolute: title },
    description,
    alternates: {
      canonical: url,
      languages: {
        ...Object.fromEntries(LOCALES.map((l) => [l, href(l, path)])),
        // "/" sends visitors to their own language; other pages have no such address.
        'x-default': path ? href('en', path) : '/',
      },
    },
    openGraph: {
      type, url, title, description, siteName: SITE_NAME, locale: OG_LOCALE[lang],
      alternateLocale: LOCALES.filter((l) => l !== lang).map((l) => OG_LOCALE[l]),
      images: [image ?? DEFAULT_IMAGE],
    },
    twitter: { card: 'summary_large_image', title, description, images: [image ?? DEFAULT_IMAGE] },
    ...(robots ? { robots } : {}),
  };
}

/** Cut a description to what search results show, at a word boundary. */
export function clip(text: string, max = 200) {
  if (text.length <= max) return text;
  return `${text.slice(0, max).replace(/\s+\S*$/, '').replace(/[\s,;:·.]+$/, '')}…`;
}
