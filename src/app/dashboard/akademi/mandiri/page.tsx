'use client';

import { useEffect, useState } from 'react';
import AppShell from '@/components/layout/AppShell';
import PageHeader from '@/components/ui/PageHeader';
import { getAuthClient, getFirestoreClient } from '@/lib/firebase/firebaseClient';
import { getSessionUser } from '@/lib/auth/sessionClient';
import { activateTryoutForUser, getUserProfile } from '@/lib/firebase/userService';
import { collection, getDocs, doc, getDoc } from 'firebase/firestore';
import { BookOpen, Gem, ShieldCheck, Zap, AlertCircle } from 'lucide-react';
import { onAuthStateChanged } from 'firebase/auth';
import Swal from 'sweetalert2';

export default function TryoutMandiriPage() {
  const [loading, setLoading] = useState(true);
  const [availableTryouts, setAvailableTryouts] = useState<any[]>([]);
  const [activeTryoutIds, setActiveTryoutIds] = useState<Set<string>>(new Set());
  const [userProfile, setUserProfile] = useState<any>(null);
  const [uid, setUid] = useState<string | null>(null);

  useEffect(() => {
    const auth = getAuthClient();
    const db = getFirestoreClient();
    if (!db) return;

    const fetchData = async (currentUid: string) => {
      setUid(currentUid);
      try {
        // 1. Get user profile for quota
        const profile = await getUserProfile(currentUid);
        setUserProfile(profile);

        // 2. Get already active tryouts
        const activeSnap = await getDocs(collection(db, 'users', currentUid, 'activeTryouts'));
        const activeIds = new Set(activeSnap.docs.map(d => d.id));
        setActiveTryoutIds(activeIds);

        // 3. Get all available tryouts
        const tryoutsSnap = await getDocs(collection(db, 'tryouts'));
        const tryouts = tryoutsSnap.docs.map(d => ({ id: d.id, ...d.data() }));
        setAvailableTryouts(tryouts);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    if (auth) {
      const unsubscribe = onAuthStateChanged(auth, (user) => {
        if (user) fetchData(user.uid);
        else {
          const localUser = getSessionUser();
          if (localUser) fetchData(localUser.uid);
          else setLoading(false);
        }
      });
      return () => unsubscribe();
    } else {
      const localUser = getSessionUser();
      if (localUser) fetchData(localUser.uid);
      else setLoading(false);
    }
  }, []);

  const handleActivate = async (tryoutId: string) => {
    if (!uid || !userProfile) return;
    
    if ((userProfile.tryoutQuota || 0) <= 0) {
      Swal.fire('Kuota Habis', 'Kuota Anda tidak cukup. Silakan beli paket langganan.', 'warning');
      return;
    }

    const confirmRes = await Swal.fire({
      title: 'Konfirmasi',
      text: 'Gunakan 1 kuota untuk membuka paket ini? Paket yang sudah dibuka tidak bisa dikembalikan.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Ya, Buka',
      cancelButtonText: 'Batal'
    });

    if (!confirmRes.isConfirmed) return;

    try {
      setLoading(true);
      const result = await activateTryoutForUser({
        uid: uid,
        tryoutId: tryoutId,
        quotaCost: 1
      });

      if (result.activated) {
        Swal.fire('Berhasil', 'Berhasil membuka paket! Paket sekarang tersedia di Dashboard tab "Paket Saya".', 'success');
        setActiveTryoutIds(prev => new Set([...prev, tryoutId]));
        setUserProfile((prev: any) => ({ ...prev, tryoutQuota: (prev.tryoutQuota || 1) - 1 }));
      } else {
        Swal.fire('Info', 'Paket ini sudah aktif.', 'info');
      }
    } catch (err: any) {
      Swal.fire('Gagal', 'Gagal mengaktifkan: ' + err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell>
      <div className="p-10 max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
          <PageHeader
            eyebrow="Katalog Tryout"
            title="Tryout Mandiri"
            subtitle="Gunakan kuota kamu untuk membuka paket soal pilihan secara mandiri."
          />
          
          <div className="bg-gradient-to-br from-blue-700 to-blue-900 p-5 rounded-2xl text-white shadow-lg shadow-blue-700/20 flex items-center gap-4 border border-white/10">
            <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center">
              <Gem className="w-6 h-6 text-blue-200" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-blue-200">Sisa Kuota Kamu</p>
              <p className="text-2xl font-bold">{userProfile?.tryoutQuota || 0} <span className="text-sm font-normal opacity-70">Paket</span></p>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="py-20 text-center text-slate-500">Memuat katalog...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {availableTryouts.map((t) => {
              const isActive = activeTryoutIds.has(t.id);
              return (
                <div key={t.id} className="bg-white rounded-3xl border border-slate-200 overflow-hidden flex flex-col group hover:shadow-xl hover:shadow-slate-200/50 transition-all duration-300">
                  <div className="h-32 bg-slate-100 relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-600/10 to-transparent" />
                    <div className="absolute top-4 left-4 px-3 py-1 rounded-full bg-white/90 backdrop-blur-sm text-[10px] font-bold text-blue-700 uppercase tracking-tight shadow-sm border border-blue-100">
                      {t.category || 'Mandiri'}
                    </div>
                  </div>
                  <div className="p-6 flex-1 flex flex-col">
                    <h3 className="text-lg font-bold text-slate-900 mb-2 leading-tight">{t.name}</h3>
                    <p className="text-sm text-slate-500 mb-6 line-clamp-2">
                      {t.description || 'Persiapkan diri kamu dengan simulasi ujian sesuai kisi-kisi terbaru.'}
                    </p>
                    
                    <div className="mt-auto pt-6 border-t border-slate-100 flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-slate-400">
                        <Zap className="w-4 h-4" />
                        <span className="text-xs font-semibold">1 Kuota</span>
                      </div>
                      
                      {isActive ? (
                        <div className="px-4 py-2 rounded-xl bg-emerald-50 text-emerald-600 text-xs font-bold flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4" /> Terbuka
                        </div>
                      ) : (
                        <button
                          onClick={() => handleActivate(t.id)}
                          disabled={userProfile?.tryoutQuota <= 0}
                          className="px-6 py-2.5 rounded-xl bg-blue-700 text-white text-xs font-bold hover:bg-blue-800 disabled:bg-slate-200 disabled:text-slate-400 transition shadow-md shadow-blue-700/20"
                        >
                          Buka Paket
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        
        {!loading && availableTryouts.length === 0 && (
          <div className="py-20 text-center bg-white rounded-3xl border border-dashed border-slate-200">
            <AlertCircle className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-slate-900">Katalog Kosong</h3>
            <p className="text-slate-500 text-sm mt-2">Belum ada paket tryout mandiri yang tersedia saat ini.</p>
          </div>
        )}
      </div>
    </AppShell>
  );
}
