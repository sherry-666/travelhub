import { loadData } from '@/lib/data';
import { isLocale } from '@/lib/i18n';
import { buildSearchData } from '@/lib/searchData';
import { LOCALES } from '@/lib/types';

// The search page downloads this when someone opens it. It isn't part of the page itself, because
// every page on a phone links to Search and fetches that page in the background.
export const dynamic = 'force-static';
export const dynamicParams = false;
export const revalidate = 3600;

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function GET(_request: Request, { params }: RouteContext<'/[lang]/search/data.json'>) {
  const { lang } = await params;
  if (!isLocale(lang)) return new Response(null, { status: 404 });
  await loadData();
  return Response.json(buildSearchData(lang), {
    // Browsers keep it for ten minutes, so searching again doesn't download it again.
    headers: { 'Cache-Control': 'public, max-age=600', 'X-Robots-Tag': 'noindex' },
  });
}
