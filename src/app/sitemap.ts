import type { MetadataRoute } from 'next';
import { getCities, getCreators, getPois, getVideos, loadData } from '@/lib/data';
import { href } from '@/lib/i18n';
import { siteOrigin } from '@/lib/siteOrigin';
import { LOCALES } from '@/lib/types';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await loadData();
  const paths = [
    '',
    '/destinations',
    '/creators',
    '/videos',
    '/credits',
    '/privacy',
    ...getCities().map(({ id }) => `/city/${encodeURIComponent(id)}`),
    ...getPois().map(({ id }) => `/sight/${encodeURIComponent(id)}`),
    ...getCreators().map(({ id }) => `/creator/${encodeURIComponent(id)}`),
    ...getVideos().map(({ id }) => `/video/${encodeURIComponent(id)}`),
  ];

  return LOCALES.flatMap((lang) =>
    paths.map((path) => ({ url: siteOrigin + href(lang, path) })),
  );
}
