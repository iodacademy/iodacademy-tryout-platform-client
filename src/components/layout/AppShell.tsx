'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { onAuthStateChanged, signOut as firebaseSignOut } from 'firebase/auth';
import { useRouter } from 'next/navigation';
import { DUMMY_USER, type DemoUser } from '@/data/dummy';
import { clearClientAuthSession } from '@/lib/auth/sessionClient';
import { getAuthClient } from '@/lib/firebase/firebaseClient';
import { getUserProfile, ensureUserProfileFromGoogle } from '@/lib/firebase/userService';
import { showLoading, stopLoading, showConfirm } from '@/lib/swal';
import BottomNav from './BottomNav';
import Sidebar from './Sidebar';

interface AppShellProps {
  children: ReactNode;
  user?: DemoUser;
}

const SIDEBAR_USER_CACHE_KEY = 'ioda_sidebar_user';

const isDemoUser = (value: unknown): value is DemoUser => {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const candidate = value as Partial<DemoUser>;
  return (
    typeof candidate.nama === 'string' &&
    typeof candidate.nik === 'string' &&
    typeof candidate.unit === 'string' &&
    typeof candidate.initials === 'string'
  );
};

const readCachedSidebarUser = () => {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const raw = localStorage.getItem(SIDEBAR_USER_CACHE_KEY);

    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as unknown;
    return isDemoUser(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

const writeCachedSidebarUser = (value: DemoUser | null) => {
  if (typeof window === 'undefined') {
    return;
  }

  if (!value) {
    localStorage.removeItem(SIDEBAR_USER_CACHE_KEY);
    return;
  }

  localStorage.setItem(SIDEBAR_USER_CACHE_KEY, JSON.stringify(value));
};

const buildInitials = (fullName: string) => {
  const initials = fullName
    .trim()
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((segment) => segment[0].toUpperCase())
    .join('');

  return initials || 'US';
};

const resolveSubscriptionStatus = (
  institution: string,
  city: string,
  province: string,
  tryoutQuota?: number,
  packageName?: string,
) => {
  // Prioritas 1: Tampilkan nama paket jika ada
  if (packageName?.trim()) return packageName.trim();
  // Prioritas 2: Status kuota
  if (typeof tryoutQuota === 'number') {
    return tryoutQuota > 0 ? `Paket Aktif · ${tryoutQuota} kuota` : 'Tidak Aktif';
  }
  // Prioritas 3: Institusi / lokasi
  if (institution.trim()) return institution.trim();
  const location = [city.trim(), province.trim()].filter(Boolean).join(', ');
  return location || 'Tidak Aktif';
};

const mapProfileToSidebarUser = (
  profile: {
    name?: string;
    fullName?: string;
    email?: string;
    institution?: string;
    city?: string;
    province?: string;
    photoURL?: string;
    tryoutQuota?: number;
    packageName?: string;
  },
  fallback: DemoUser,
): DemoUser => {
  const name = (profile.name?.trim() || profile.fullName?.trim() || fallback.nama).trim();
  const email = profile.email?.trim() || fallback.nik;

  return {
    nama: name,
    initials: buildInitials(name),
    nik: email,
    photoURL: profile.photoURL || '',
    unit: resolveSubscriptionStatus(
      profile.institution ?? '',
      profile.city ?? '',
      profile.province ?? '',
      profile.tryoutQuota,
      profile.packageName,
    ),
  };
};

const mapAuthToSidebarUser = (
  firebaseUser: { displayName: string | null; email: string | null; photoURL?: string | null },
  fallback: DemoUser,
): DemoUser => {
  const fallbackName = firebaseUser.displayName?.trim() || firebaseUser.email?.split('@')[0] || fallback.nama;

  return {
    nama: fallbackName,
    initials: buildInitials(fallbackName),
    nik: firebaseUser.email?.trim() || fallback.nik,
    photoURL: firebaseUser.photoURL || undefined,
    unit: fallback.unit,
  };
};

import { getSessionUser } from '@/lib/auth/sessionClient';

export default function AppShell({ children, user = DUMMY_USER }: AppShellProps) {
  const router = useRouter();
  const [sidebarUser, setSidebarUser] = useState<DemoUser | null>(null);

  useEffect(() => {
    let isMounted = true;
    const auth = getAuthClient();
    const cachedUser = readCachedSidebarUser();

    if (cachedUser) {
      setSidebarUser(cachedUser);
    }

    const fetchManualProfile = async (uid: string, email: string) => {
      try {
        const profile = await getUserProfile(uid);
        if (!isMounted) return;
        
        const fallbackUser: DemoUser = {
          nama: email.split('@')[0],
          initials: email[0].toUpperCase(),
          nik: email,
          unit: 'Tidak Aktif',
        };

        if (profile) {
          const mappedProfileUser = mapProfileToSidebarUser(
            profile as any,
            fallbackUser
          );
          setSidebarUser(mappedProfileUser);
          writeCachedSidebarUser(mappedProfileUser);
        } else {
          setSidebarUser(fallbackUser);
          writeCachedSidebarUser(fallbackUser);
        }
      } catch (err) {
        console.error(err);
      }
    };

    if (!auth) {
      const localUser = getSessionUser();
      if (localUser) {
        fetchManualProfile(localUser.uid, localUser.email);
      } else {
        setSidebarUser(null);
      }
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!isMounted) return;

      if (!firebaseUser) {
        const localUser = getSessionUser();
        if (localUser) {
          fetchManualProfile(localUser.uid, localUser.email);
        } else {
          setSidebarUser(null);
          writeCachedSidebarUser(null);
        }
        return;
      }

      const fallbackUser = mapAuthToSidebarUser(firebaseUser, user);
      setSidebarUser(fallbackUser);
      writeCachedSidebarUser(fallbackUser);

      try {
        let profile = await getUserProfile(firebaseUser.uid);
        
        if (!isMounted) return;

        // Jika profile belum ada di Firestore, buatkan otomatis
        if (!profile) {
          profile = await ensureUserProfileFromGoogle({
            uid: firebaseUser.uid,
            email: firebaseUser.email || '',
            name: firebaseUser.displayName || '',
            photoURL: firebaseUser.photoURL || '',
          });
        }

        if (!profile) return;

        const mappedProfileUser = mapProfileToSidebarUser(
          profile as any,
          fallbackUser
        );

        setSidebarUser(mappedProfileUser);
        writeCachedSidebarUser(mappedProfileUser);
      } catch (err) {
        console.error("Gagal sinkronisasi profil:", err);
        if (isMounted) {
          setSidebarUser(fallbackUser);
        }
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [user]);

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <div className="hidden lg:block">
        <Sidebar
          user={sidebarUser}
          onLogout={async () => {
            const result = await showConfirm({
              title: 'Keluar Akun?',
              text: 'Anda akan keluar dari sesi belajar saat ini.',
              confirmText: 'Ya, Keluar',
            });

            if (result.isConfirmed) {
              try {
                showLoading('Keluar...', 'Sedang mengakhiri sesi Anda');
                const auth = getAuthClient();
                if (auth) await firebaseSignOut(auth);
              } catch {
              } finally {
                clearClientAuthSession();
                writeCachedSidebarUser(null);
                stopLoading();
                window.location.href = '/';
              }
            }
          }}
        />
      </div>
      <main className="flex-1 overflow-auto pb-24 lg:pb-0">{children}</main>
      <BottomNav />
    </div>
  );
}