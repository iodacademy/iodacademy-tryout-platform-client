import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { AUTH_SESSION_COOKIE_NAME } from '@/lib/auth/sessionConstants';
import { verifySessionToken } from '@/lib/auth/sessionToken';

const LOGIN_PATH = '/login';
const DASHBOARD_PATH = '/dashboard';
const DASHBOARD_AKADEMI_PATH = '/dashboard/akademi';
const LEGACY_DASHBOARD_APP_PATH = '/dashboard/app';
const LEGACY_APP_PATH = '/app';

// Halaman yang BOLEH diakses TANPA login
const PUBLIC_PATHS = [
  '/',              // Landing page / Beranda
  '/login',         // Halaman login
  '/katalog-tryout', // Halaman katalog (bisa lihat produk tanpa login)
];

// Prefix yang BOLEH diakses TANPA login
const PUBLIC_PREFIXES = [
  '/api/',       // API routes (webhook, snap, dll)
  '/promo/',     // Halaman promo publik
  '/_next/',     // Next.js internal assets
];

const hasAuthSession = async (request: NextRequest) => {
  const rawCookie = request.cookies.get(AUTH_SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(rawCookie);
  return session !== null;
};

const toPathWithSearch = (pathname: string, search: string) => `${pathname}${search}`;

const mapLegacyPathToAkademi = (pathname: string) => {
  if (pathname === LEGACY_DASHBOARD_APP_PATH) {
    return DASHBOARD_AKADEMI_PATH;
  }

  if (pathname.startsWith(`${LEGACY_DASHBOARD_APP_PATH}/`)) {
    return pathname.replace(LEGACY_DASHBOARD_APP_PATH, DASHBOARD_AKADEMI_PATH);
  }

  if (pathname === LEGACY_APP_PATH) {
    return DASHBOARD_AKADEMI_PATH;
  }

  if (pathname.startsWith(`${LEGACY_APP_PATH}/`)) {
    return `${DASHBOARD_AKADEMI_PATH}${pathname.slice(LEGACY_APP_PATH.length)}`;
  }

  return pathname;
};

const buildLoginRedirect = (request: NextRequest, nextPath: string) => {
  const loginUrl = request.nextUrl.clone();
  loginUrl.pathname = LOGIN_PATH;
  loginUrl.search = '';
  loginUrl.searchParams.set('next', nextPath);
  return NextResponse.redirect(loginUrl);
};

const isPublicPath = (pathname: string) => {
  // Cek exact match
  if (PUBLIC_PATHS.includes(pathname)) return true;

  // Cek prefix match
  if (PUBLIC_PREFIXES.some(prefix => pathname.startsWith(prefix))) return true;

  return false;
};

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isLoggedIn = await hasAuthSession(request);

  // 1. Handle legacy path redirects
  const isLegacyDashboardAppPath = pathname === LEGACY_DASHBOARD_APP_PATH || pathname.startsWith(`${LEGACY_DASHBOARD_APP_PATH}/`);
  const isLegacyAppPath = pathname === LEGACY_APP_PATH || pathname.startsWith(`${LEGACY_APP_PATH}/`);

  if (isLegacyDashboardAppPath || isLegacyAppPath) {
    const mappedPath = mapLegacyPathToAkademi(pathname);
    const targetPathWithSearch = toPathWithSearch(mappedPath, search);

    if (!isLoggedIn) {
      return buildLoginRedirect(request, targetPathWithSearch);
    }

    const mappedUrl = request.nextUrl.clone();
    mappedUrl.pathname = mappedPath;
    mappedUrl.search = search;
    return NextResponse.redirect(mappedUrl);
  }

  // 2. Jika sudah login dan akses /login → redirect ke dashboard
  if (pathname === LOGIN_PATH && isLoggedIn) {
    const dashboardUrl = request.nextUrl.clone();
    dashboardUrl.pathname = DASHBOARD_PATH;
    dashboardUrl.search = '';
    return NextResponse.redirect(dashboardUrl);
  }

  // 3. Jika halaman publik → lewatkan
  if (isPublicPath(pathname)) {
    return NextResponse.next();
  }

  // 4. Semua halaman lain WAJIB LOGIN
  if (!isLoggedIn) {
    return buildLoginRedirect(request, toPathWithSearch(pathname, search));
  }

  return NextResponse.next();
}

export const config = {
  // Tangkap SEMUA route kecuali static files (_next/static, favicon, images, dll)
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|images/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
};
