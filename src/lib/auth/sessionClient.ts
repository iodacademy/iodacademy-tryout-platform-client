'use client';

import {
  AUTH_SESSION_COOKIE_NAME,
  AUTH_SESSION_COOKIE_VALUE,
  AUTH_SESSION_MAX_AGE_SECONDS,
} from '@/lib/auth/sessionConstants';

const normalizeCookies = () =>
  document.cookie
    .split(';')
    .map((entry) => entry.trim())
    .filter(Boolean);

export const hasClientAuthSession = () => {
  if (typeof window === 'undefined') {
    return false;
  }

  const hasCookieSession = normalizeCookies().some((entry) => entry === `${AUTH_SESSION_COOKIE_NAME}=${AUTH_SESSION_COOKIE_VALUE}`);
  const hasLocalSession = localStorage.getItem('isLoggedIn') === 'true';

  return hasCookieSession || hasLocalSession;
};

export const setClientAuthSession = (uid: string, email: string) => {
  if (typeof window === 'undefined') {
    return;
  }

  // localStorage sebagai primary store (selalu berfungsi di Safari)
  localStorage.setItem('isLoggedIn', 'true');
  localStorage.setItem('user_uid', uid);
  localStorage.setItem('user_email', email);

  // Set cookie dengan SameSite=Lax (kompatibel mayoritas browser)
  const cookieBase = `${AUTH_SESSION_COOKIE_NAME}=${AUTH_SESSION_COOKIE_VALUE}; Path=/; Max-Age=${AUTH_SESSION_MAX_AGE_SECONDS}`;
  document.cookie = `${cookieBase}; SameSite=Lax`;

  // Untuk HTTPS (production), tambahkan Secure flag agar Safari tidak drop cookie
  if (window.location.protocol === 'https:') {
    document.cookie = `${cookieBase}; SameSite=Lax; Secure`;
  }
};

export const getSessionUser = () => {
  if (typeof window === 'undefined') {
    return null;
  }

  const uid = localStorage.getItem('user_uid');
  const email = localStorage.getItem('user_email');

  if (!uid || !email) {
    return null;
  }

  return { uid, email };
};

export const clearClientAuthSession = () => {
  if (typeof window === 'undefined') {
    return;
  }

  localStorage.removeItem('isLoggedIn');
  localStorage.removeItem('user_uid');
  localStorage.removeItem('user_email');
  document.cookie = `${AUTH_SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; SameSite=Lax`;
};