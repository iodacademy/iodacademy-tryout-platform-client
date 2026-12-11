'use client';

import { onAuthStateChanged, type User } from 'firebase/auth';
import { getAuthClient } from '@/lib/firebase/firebaseClient';
import { AUTH_SESSION_COOKIE_NAME } from '@/lib/auth/sessionConstants';

const LEGACY_LOCAL_STORAGE_KEYS = ['isLoggedIn', 'user_uid', 'user_email'] as const;

export function clearLegacyLocalSession() {
  if (typeof window === 'undefined') {
    return;
  }

  for (const key of LEGACY_LOCAL_STORAGE_KEYS) {
    localStorage.removeItem(key);
  }
}

/**
 * Waits briefly for Firebase Auth to restore its current user on client load.
 */
export async function waitForFirebaseUser(): Promise<User | null> {
  const auth = getAuthClient();
  if (!auth) return null;

  if (auth.currentUser) {
    return auth.currentUser;
  }

  return new Promise((resolve) => {
    let settled = false;
    const timeout = setTimeout(() => {
      if (!settled) {
        settled = true;
        unsubscribe();
        resolve(auth.currentUser ?? null);
      }
    }, 3000);

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!settled) {
        settled = true;
        clearTimeout(timeout);
        unsubscribe();
        resolve(user);
      }
    });
  });
}

/**
 * Retrieves a verified Firebase ID token from the active Firebase Auth user.
 */
export async function getClientIdToken(): Promise<string | null> {
  const user = await waitForFirebaseUser();
  if (!user) return null;
  return user.getIdToken();
}

/**
 * Exchanges the current Firebase ID token for a signed, HttpOnly server session cookie.
 */
export async function createServerAuthSession(explicitIdToken?: string): Promise<void> {
  if (typeof window === 'undefined') return;

  clearLegacyLocalSession();

  const idToken = explicitIdToken || (await getClientIdToken());
  if (!idToken) {
    throw new Error('Pengguna belum terautentikasi di Firebase Auth.');
  }

  const res = await fetch('/api/auth/session', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${idToken}`,
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify({ idToken }),
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Gagal membuat sesi login terverifikasi.');
  }
}

/**
 * Checks whether the server holds a valid signed HttpOnly session cookie.
 */
export async function checkServerAuthSession(): Promise<{
  authenticated: boolean;
  uid?: string;
  email?: string;
}> {
  if (typeof window === 'undefined') {
    return { authenticated: false };
  }

  try {
    const res = await fetch('/api/auth/session', {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
    });

    if (!res.ok) {
      return { authenticated: false };
    }

    return await res.json();
  } catch {
    return { authenticated: false };
  }
}

/**
 * Clears both the server HttpOnly session cookie and any legacy localStorage/client cookie remnants.
 */
export async function clearServerAuthSession(): Promise<void> {
  if (typeof window === 'undefined') {
    return;
  }

  clearLegacyLocalSession();
  document.cookie = `${AUTH_SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; SameSite=Lax`;

  try {
    await fetch('/api/auth/session', {
      method: 'DELETE',
      credentials: 'include',
    });
  } catch {
    // Best-effort clear on server
  }
}
