import { NextResponse, type NextRequest } from 'next/server';

const LOCALES = ['en', 'es', 'fr'];

// Send paths without a language prefix to the visitor's preferred language.
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (LOCALES.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`))) return;
  const accept = request.headers.get('accept-language') ?? '';
  const preferred = accept
    .split(',')
    .map((part) => part.trim().slice(0, 2).toLowerCase())
    .find((code) => LOCALES.includes(code));
  request.nextUrl.pathname = `/${preferred ?? 'en'}${pathname === '/' ? '' : pathname}`;
  return NextResponse.redirect(request.nextUrl);
}

export const config = {
  // Skip Next internals, API routes and static files.
  matcher: ['/((?!_next|api|geo|favicon.ico|.*\\..*).*)'],
};
