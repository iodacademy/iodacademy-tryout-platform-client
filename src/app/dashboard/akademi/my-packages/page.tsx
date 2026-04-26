'use client';

import { useEffect, useState } from 'react';
import AppShell from '@/components/layout/AppShell';
import TryoutList from '@/components/tryout/TryoutList';
import PageHeader from '@/components/ui/PageHeader';
import { getAuthClient, getFirestoreClient } from '@/lib/firebase/firebaseClient';
import { getSessionUser } from '@/lib/auth/sessionClient';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, getDocs, doc, getDoc } from 'firebase/firestore';

export default function MyPackagesPage() {
  const [loading, setLoading] = useState(true);
  const [activeTryouts, setActiveTryouts] = useState<any[]>([]);

  useEffect(() => {
    const auth = getAuthClient();
    const db = getFirestoreClient();
    if (!db) return;

    const fetchPackages = async (uid: string) => {
      try {
        const activeRef = collection(db, 'users', uid, 'activeTryouts');
        const snap = await getDocs(activeRef);
        
        const tryoutsList = await Promise.all(snap.docs.map(async (d) => {
          const data = d.data();
          const tryoutId = data.tryoutId;
          const tryoutSnap = await getDoc(doc(db, 'tryouts', tryoutId));
          return {
            id: tryoutId,
            ...(tryoutSnap.data() || {}),
            status: data.attemptCount > 0 ? 'Lanjutkan' : 'Mulai',
            bestScore: data.bestScore
          };
        }));

        setActiveTryouts(tryoutsList);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    if (auth) {
      const unsubscribe = onAuthStateChanged(auth, (user) => {
        if (user) {
          fetchPackages(user.uid);
        } else {
          const localUser = getSessionUser();
          if (localUser) {
            fetchPackages(localUser.uid);
          } else {
            setLoading(false);
          }
        }
      });
      return () => unsubscribe();
    } else {
      const localUser = getSessionUser();
      if (localUser) fetchPackages(localUser.uid);
      else setLoading(false);
    }
  }, []);

  return (
    <AppShell>
      <div className="p-10 max-w-6xl mx-auto">
        <PageHeader
          eyebrow="Tryout Aktif"
          title="Paket Saya"
          subtitle="Kelola tryout yang sudah kamu miliki dan lanjutkan pengerjaan kapan saja."
        />

        <div className="mt-8">
          {loading ? (
            <div className="py-20 text-center text-slate-500">Memuat paket...</div>
          ) : activeTryouts.length > 0 ? (
            <TryoutList
              tryouts={activeTryouts}
              title="Daftar Tryout Saya"
              subtitle={'Klik "Mulai Kerjakan" untuk memulai tryout atau lihat hasilnya.'}
            />
          ) : (
            <div className="py-20 text-center bg-white rounded-3xl border border-dashed border-slate-200">
              <p className="text-slate-500">Kamu belum memiliki paket tryout aktif.</p>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}