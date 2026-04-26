'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import AppShell from '@/components/layout/AppShell';
import PageHeader from '@/components/ui/PageHeader';
import { getAuthClient, getFirestoreClient } from '@/lib/firebase/firebaseClient';
import { getSessionUser } from '@/lib/auth/sessionClient';
import { activateTryoutForUser, getUserProfile } from '@/lib/firebase/userService';
import { collection, doc, query, where, onSnapshot } from 'firebase/firestore';
import { BookOpen, Gem, ShieldCheck, Zap, ShoppingBag, ArrowRight } from 'lucide-react';
import { onAuthStateChanged } from 'firebase/auth';

import Swal from 'sweetalert2';

export default function TryoutMandiriPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [availableTryouts, setAvailableTryouts] = useState<any[]>([]);
  const [activeTryoutIds, setActiveTryoutIds] = useState<Set<string>>(new Set());
  const [userProfile, setUserProfile] = useState<any>(null);
  const [uid, setUid] = useState<string | null>(null);

  useEffect(() => {
    const auth = getAuthClient();
    const db = getFirestoreClient();
    if (!db) return;

    let unsubTryouts: (() => void) | null = null;
    let unsubProfile: (() => void) | null = null;
    let unsubActive: (() => void) | null = null;

    const setupListeners = (currentUid?: string) => {
      // 1. Listen Tryouts (Publik)
      unsubTryouts = onSnapshot(
        query(collection(db, 'tryouts'), where('status', '==', 'online')),
        (snap) => {
          const tryouts = snap.docs.map(d => ({ id: d.id, ...d.data() }));
          setAvailableTryouts(tryouts);
          if (!currentUid) setLoading(false);
        },
        (err) => console.error("Gagal listen tryouts:", err)
      );

      if (currentUid) {
        setUid(currentUid);
        
        // 2. Listen Data User (Privat)
        unsubProfile = onSnapshot(doc(db, 'users', currentUid), (snap) => {
          if (snap.exists()) setUserProfile(snap.data());
        });

        unsubActive = onSnapshot(collection(db, 'users', currentUid, 'activeTryouts'), (snap) => {
          const activeIds = new Set(snap.docs.map(d => d.id));
          setActiveTryoutIds(activeIds);
          setLoading(false);
        });
      }
    };

    if (auth) {
      const unsubscribe = onAuthStateChanged(auth, (user) => {
        if (user?.uid) {
          setupListeners(user.uid);
        } else {
          const localUser = getSessionUser();
          if (localUser?.uid) {
            setupListeners(localUser.uid);
          } else {
            setupListeners();
          }
        }
      });
      return () => {
        unsubscribe();
        unsubTryouts?.();
        unsubProfile?.();
        unsubActive?.();
      };
    } else {
      setupListeners();
      return () => {
        unsubTryouts?.();
        unsubProfile?.();
        unsubActive?.();
      };
    }
  }, []);

  const handleActivate = async (tryoutId: string, tryoutName: string) => {
    if (!uid || !userProfile) return;
    
    const currentQuota = userProfile.tryoutQuota || 0;
    if (currentQuota <= 0) {
      Swal.fire({
        title: 'Kuota Habis',
        text: 'Kuota Anda tidak cukup. Silakan beli paket langganan terlebih dahulu.',
        icon: 'warning',
        confirmButtonText: 'Beli Kuota',
        confirmButtonColor: '#1d4ed8',
        showCancelButton: true,
        cancelButtonText: 'Batal'
      }).then((result) => {
        if (result.isConfirmed) {
          router.push('/dashboard/beli-kuota');
        }
      });
      return;
    }

    const { value: selectedQuota } = await Swal.fire({
      title: 'Tukar Kuota',
      html: `<div class="text-left text-sm mb-4">
        <p>Kategori: <b>${tryoutName}</b></p>
        <p class="mt-2">Pilih jumlah kuota yang ingin ditukar. (1 Kuota = 1 Paket Soal acak)</p>
        <p class="mt-2 text-xs text-red-600 font-semibold">⚠️ Kuota yang sudah ditukar tidak dapat dikembalikan.</p>
      </div>`,
      icon: 'question',
      input: 'range',
      inputAttributes: {
        min: '1',
        max: currentQuota.toString(),
        step: '1'
      },
      inputValue: 1,
      showCancelButton: true,
      confirmButtonText: 'Tukar Kuota',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#1d4ed8',
      cancelButtonColor: '#64748b',
    });

    if (!selectedQuota) return;
    const quotaCost = parseInt(selectedQuota);

    try {
      setLoading(true);
      const res = await activateTryoutForUser({
        uid: uid,
        tryoutId: tryoutId,
        quotaCost: quotaCost
      });

      if (res.activated) {
        await Swal.fire({
          title: 'Berhasil!',
          text: `Selamat! ${quotaCost} paket soal telah ditambahkan ke akun Anda.`,
          icon: 'success',
          confirmButtonColor: '#1d4ed8',
        });
        router.push(`/dashboard/tryout-saya/${tryoutId}`);
      } else {
        Swal.fire('Info', 'Kategori ini sudah pernah Anda aktifkan.', 'info');
      }
    } catch (err: any) {
      Swal.fire('Gagal', err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell>
      <div className="p-8 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
          <PageHeader
            eyebrow="Tryout Mandiri"
            title="Daftar Jenis CAT"
            subtitle="Pilih kategori CAT yang ingin Anda ikuti. Seluruh kuota Anda akan digunakan untuk kategori yang dipilih."
          />
          
          <div className="bg-gradient-to-br from-blue-700 to-blue-900 p-5 rounded-2xl text-white shadow-lg shadow-blue-700/20 flex items-center gap-4 border border-white/10">
            <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center">
              <Gem className="w-6 h-6 text-blue-200" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-blue-200">Kuota Tersedia</p>
              <p className="text-2xl font-bold">{userProfile?.tryoutQuota || 0} <span className="text-sm font-normal opacity-70">Paket</span></p>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="py-24 flex flex-col items-center justify-center text-slate-400">
            <div className="w-10 h-10 border-4 border-blue-700 border-t-transparent rounded-full animate-spin mb-4" />
            <p className="font-medium">Memuat kategori CAT...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {availableTryouts.map((t) => {
              const isActive = activeTryoutIds.has(t.id);
              return (
                <div key={t.id} className="bg-white rounded-3xl border border-slate-200 overflow-hidden flex flex-col group hover:shadow-2xl hover:shadow-blue-900/5 transition-all duration-500 hover:-translate-y-1">
                  {/* Card Body Clickable */}
                  <Link href={`/tryout-mandiri/${t.id}`} className="flex-1 flex flex-col cursor-pointer">
                    <div className="h-40 bg-slate-50 relative overflow-hidden flex items-center justify-center">
                      <div className="absolute inset-0 bg-gradient-to-br from-blue-600/5 to-transparent" />
                      <div className="w-16 h-16 rounded-2xl bg-white shadow-sm flex items-center justify-center group-hover:scale-110 transition-transform duration-500">
                        <BookOpen className="w-8 h-8 text-blue-600" />
                      </div>
                    </div>
                    <div className="p-7">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="text-[10px] font-bold text-blue-600 uppercase tracking-widest px-2 py-0.5 rounded bg-blue-50 border border-blue-100">
                          {t.categorySlug || 'Mandiri'}
                        </div>
                        {isActive && (
                          <div className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest px-2 py-0.5 rounded bg-emerald-50 border border-emerald-100 flex items-center gap-1">
                            <ShieldCheck className="w-3 h-3" /> Aktif
                          </div>
                        )}
                      </div>
                      <h3 className="text-xl font-bold text-slate-900 mb-3 leading-tight group-hover:text-blue-700 transition-colors">{t.name}</h3>
                      <p className="text-sm text-slate-500 mb-6 line-clamp-2 leading-relaxed italic">
                        {t.description || `Dapatkan paket soal simulasi ${t.name} secara acak.`}
                      </p>
                      
                      <div className="flex items-center gap-1.5 text-slate-400 mb-2">
                        <Zap className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                        <span className="text-[11px] font-bold uppercase tracking-tight">Tukar Sesuai Kebutuhan</span>
                      </div>
                    </div>
                  </Link>
                  
                  {/* Footer Actions */}
                  <div className="px-7 pb-7 pt-2 flex flex-col gap-3">
                    {isActive ? (
                      <Link
                        href={`/dashboard/tryout-saya/${t.id}`}
                        className="w-full py-3 rounded-2xl bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-2 hover:bg-emerald-700 transition shadow-lg shadow-emerald-600/20"
                      >
                        <ShieldCheck className="w-4 h-4" /> Buka Tryout Saya <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    ) : userProfile?.tryoutQuota > 0 ? (
                      <div className="flex gap-2">
                        <Link
                          href={`/tryout-mandiri/${t.id}`}
                          className="flex-1 py-3 rounded-2xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 transition text-center"
                        >
                          Lihat Paket
                        </Link>
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            handleActivate(t.id, t.name);
                          }}
                          className="flex-[1.5] py-3 rounded-2xl bg-blue-700 text-white text-xs font-bold hover:bg-blue-800 transition shadow-lg shadow-blue-700/20 flex items-center justify-center gap-2"
                        >
                          Pilih CAT Ini
                        </button>
                      </div>
                    ) : (
                      <Link
                        href="/dashboard/beli-kuota"
                        className="w-full py-3 rounded-2xl bg-amber-500 text-white text-xs font-bold flex items-center justify-center gap-2 hover:bg-amber-600 transition shadow-lg shadow-amber-500/20"
                      >
                        <ShoppingBag className="w-4 h-4" /> Beli Kuota Sekarang
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
