import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { AUTH_SESSION_COOKIE_NAME, AUTH_SESSION_COOKIE_VALUE } from '@/lib/auth/sessionConstants';

const DASHBOARD_PATH = '/dashboard';
const DASHBOARD_AKADEMI_PATH = '/dashboard/akademi';
const LEGACY_DASHBOARD_APP_PATH = '/dashboard/app';
const LEGACY_APP_PATH = '/app';
const LOGIN_PATH = '/login';

const hasAuthSession = (request: NextRequest) => request.cookies.get(AUTH_SESSION_COOKIE_NAME)?.value === AUTH_SESSION_COOKIE_VALUE;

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

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isLoggedIn = hasAuthSession(request);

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

  const isProtectedPath = pathname.startsWith(DASHBOARD_PATH) || pathname.startsWith('/tryout-saya');

  if (isProtectedPath && !isLoggedIn) {
    return buildLoginRedirect(request, toPathWithSearch(pathname, search));
  }

  if (pathname === LOGIN_PATH && isLoggedIn) {
    const dashboardUrl = request.nextUrl.clone();
    dashboardUrl.pathname = DASHBOARD_PATH;
    dashboardUrl.search = '';
    return NextResponse.redirect(dashboardUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*', '/app/:path*', '/login', '/tryout-saya/:path*'],
};