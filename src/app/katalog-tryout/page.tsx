'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import AppShell from '@/components/layout/AppShell';
import PageHeader from '@/components/ui/PageHeader';
import { getAuthClient, getFirestoreClient } from '@/lib/firebase/firebaseClient';
import { getSessionUser } from '@/lib/auth/sessionClient';
import { activateTryoutForUser, addMorePaketsToActiveTryout, getUserProfile } from '@/lib/firebase/userService';
import { collection, doc, query, where, onSnapshot, getDocs, getDoc } from 'firebase/firestore';
import { BookOpen, Gem, ShieldCheck, Zap, ShoppingBag, ArrowRight, Target } from 'lucide-react';
import { onAuthStateChanged } from 'firebase/auth';

import Swal from 'sweetalert2';

export default function TryoutMandiriPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [availableTryouts, setAvailableTryouts] = useState<any[]>([]);
  const [activeTryoutIds, setActiveTryoutIds] = useState<Set<string>>(new Set());
  const [userProfile, setUserProfile] = useState<any>(null);
  const [uid, setUid] = useState<string | null>(null);
  // Flag untuk track apakah kedua listener sudah pernah fire
  const loadedRef = { tryouts: false, active: false };

  useEffect(() => {
    const auth = getAuthClient();
    const db = getFirestoreClient();
    if (!db) return;

    let unsubTryouts: (() => void) | null = null;
    let unsubProfile: (() => void) | null = null;
    let unsubActive: (() => void) | null = null;

    const setupListeners = (currentUid?: string) => {
      // Fungsi helper: hentikan loading hanya setelah kedua listener siap
      const checkAllLoaded = () => {
        if (loadedRef.tryouts && (!currentUid || loadedRef.active)) {
          setLoading(false);
        }
      };

      // 1. Listen Tryouts (Publik) — filter hanya yang online
      unsubTryouts = onSnapshot(
        query(collection(db, 'tryouts'), where('status', '==', 'online')),
        (snap) => {
          const tryouts = snap.docs.map(d => ({ id: d.id, ...d.data() }));
          setAvailableTryouts(tryouts);
          loadedRef.tryouts = true;
          checkAllLoaded();
        },
        (err) => {
          console.error('Gagal listen tryouts:', err);
          loadedRef.tryouts = true;
          checkAllLoaded();
        }
      );

      if (currentUid) {
        setUid(currentUid);

        // 2. Listen Data User (Privat)
        unsubProfile = onSnapshot(
          doc(db, 'users', currentUid),
          (snap) => { if (snap.exists()) setUserProfile(snap.data()); },
          (err) => console.error('Gagal listen user profile:', err)
        );

        // 3. Listen activeTryouts — dengan error handler agar loading tidak stuck
        unsubActive = onSnapshot(
          collection(db, 'users', currentUid, 'activeTryouts'),
          (snap) => {
            const activeIds = new Set(snap.docs.map(d => d.id));
            setActiveTryoutIds(activeIds);
            loadedRef.active = true;
            checkAllLoaded();
          },
          (err) => {
            console.error('Gagal listen activeTryouts:', err);
            loadedRef.active = true;
            checkAllLoaded();
          }
        );
      }
    };

    if (auth) {
      const unsubscribe = onAuthStateChanged(auth, (user) => {
        if (user?.uid) {
          setUid(user.uid);
          setupListeners(user.uid);
        } else {
          const localUser = getSessionUser();
          if (localUser?.uid) {
            setUid(localUser.uid);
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

  const handleActivate = async (tryoutId: string, tryoutName: string, tryoutMaxAttempts?: number) => {
    if (!uid || !userProfile) return;
    
    const currentQuota = userProfile.tryoutQuota || 0;
    if (currentQuota <= 0) {
      Swal.fire({
        title: 'Diamond Habis',
        text: 'Diamond Anda tidak cukup. Silakan Top-Up terlebih dahulu.',
        icon: 'warning',
        confirmButtonText: 'Top-Up',
        confirmButtonColor: '#1d4ed8',
        showCancelButton: true,
        cancelButtonText: 'Batal'
      }).then((result) => {
        if (result.isConfirmed) {
          router.push('/dashboard/top-up-diamond');
        }
      });
      return;
    }

    try {
      const paketsSnap = await getDocs(collection(getFirestoreClient()!, 'tryouts', tryoutId, 'pakets'));
      const packetCount = paketsSnap.size;

      if (packetCount <= 0) {
        Swal.fire({
          title: 'Kategori Belum Siap',
          text: 'Maaf, belum ada Tryout yang tersedia untuk kategori ini.',
          icon: 'info',
          confirmButtonColor: '#1d4ed8'
        });
        return;
      }

      const maxExchange = Math.min(currentQuota, packetCount);

      const { value: selectedQuota } = await Swal.fire({
        html: `
          <div class="text-center pt-4 pb-2">
            <div class="mb-5 flex justify-center">
              <div class="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 shadow-inner border border-blue-100">
                <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/></svg>
              </div>
            </div>
            <h3 class="text-xl font-black text-slate-900 mb-1">Tukar Diamond</h3>
            <p class="text-sm text-slate-500 mb-6 px-4">Kategori:<br/><span class="font-bold text-slate-700">${tryoutName}</span></p>
            
            <div class="bg-slate-50 p-5 rounded-3xl border border-slate-100 mb-6 mx-2 shadow-sm">
              <label class="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Pilih Jumlah Tryout</label>
              <div class="flex items-center justify-center gap-6">
                <button type="button" onclick="document.getElementById('quota-input').stepDown(); document.getElementById('quota-val').innerText = document.getElementById('quota-input').value" class="w-12 h-12 flex items-center justify-center rounded-2xl bg-white border-2 border-slate-100 text-slate-500 hover:bg-slate-50 hover:text-blue-600 hover:border-blue-100 transition shadow-sm font-black text-2xl active:scale-95">-</button>
                
                <div class="relative flex items-center justify-center min-w-[60px]">
                  <span id="quota-val" class="text-4xl font-black text-blue-700 tracking-tighter">1</span>
                  <input type="range" id="quota-input" min="1" max="${maxExchange}" step="1" value="1" class="hidden" />
                </div>

                <button type="button" onclick="document.getElementById('quota-input').stepUp(); document.getElementById('quota-val').innerText = document.getElementById('quota-input').value" class="w-12 h-12 flex items-center justify-center rounded-2xl bg-white border-2 border-slate-100 text-slate-500 hover:bg-slate-50 hover:text-blue-600 hover:border-blue-100 transition shadow-sm font-black text-2xl active:scale-95">+</button>
              </div>
              <p class="text-xs text-slate-400 mt-4 font-medium bg-white py-1.5 px-3 rounded-full inline-block border border-slate-100">Maksimal ${maxExchange} Tryout tersedia</p>
            </div>

            <div class="flex items-start gap-3 bg-red-50 text-red-600 p-4 rounded-2xl text-left border border-red-100 mx-2">
               <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="shrink-0 mt-0.5"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>
               <p class="text-xs font-semibold leading-relaxed">Penting: Diamond yang sudah ditukar tidak dapat dikembalikan ke saldo utama.</p>
            </div>
          </div>
        `,
        showCancelButton: true,
        confirmButtonText: 'Tukar Sekarang',
        cancelButtonText: 'Batal',
        customClass: {
          popup: 'rounded-[2rem] p-1 border border-slate-100',
          confirmButton: 'bg-blue-600 hover:bg-blue-700 text-white px-8 py-3.5 rounded-2xl font-bold shadow-lg shadow-blue-600/30 transition-all text-sm w-full sm:w-auto',
          cancelButton: 'bg-slate-100 hover:bg-slate-200 text-slate-600 px-8 py-3.5 rounded-2xl font-bold transition-all text-sm w-full sm:w-auto mt-2 sm:mt-0',
          actions: 'flex-col sm:flex-row-reverse w-full sm:w-auto px-6 pb-6 gap-3',
        },
        buttonsStyling: false,
        preConfirm: () => {
          const val = (document.getElementById('quota-input') as HTMLInputElement)?.value;
          return val ? parseInt(val) : 1;
        }
      });

      if (!selectedQuota) return;
      const quotaCost = parseInt(selectedQuota);

      setLoading(true);
      const res = await activateTryoutForUser({
        uid: uid,
        tryoutId: tryoutId,
        quotaCost: quotaCost,
        maxAttempts: tryoutMaxAttempts || 1
      });

      if (res.activated) {
        await Swal.fire({
          title: 'Berhasil!',
          text: `Selamat! ${quotaCost} Tryout telah ditambahkan ke akun Anda.`,
          icon: 'success',
          confirmButtonColor: '#1d4ed8',
        });
        router.push(`/tryout-saya/${tryoutId}`);
      } else {
        Swal.fire('Info', 'Kategori ini sudah pernah Anda aktifkan.', 'info');
      }
    } catch (err: any) {
      const errMsg: Record<string, string> = {
        INSUFFICIENT_QUOTA: 'Diamond tidak cukup.',
        NO_MORE_PAKETS_AVAILABLE: 'Semua Tryout yang tersedia sudah kamu miliki.',
      };
      Swal.fire('Gagal', errMsg[err.message] || err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleAddMore = async (tryoutId: string, tryoutName: string) => {
    if (!uid || !userProfile) return;

    const currentQuota = userProfile.tryoutQuota || 0;
    if (currentQuota <= 0) {
      Swal.fire({
        title: 'Diamond Habis',
        text: 'Silakan Top-Up Diamond terlebih dahulu.',
        icon: 'warning',
        confirmButtonText: 'Top-Up',
        confirmButtonColor: '#1d4ed8',
        showCancelButton: true,
        cancelButtonText: 'Batal',
      }).then((r) => { if (r.isConfirmed) router.push('/dashboard/top-up-diamond'); });
      return;
    }

    try {
      const db = getFirestoreClient()!;
      const [paketsSnap, activeSnap] = await Promise.all([
        getDocs(collection(db, 'tryouts', tryoutId, 'pakets')),
        getDoc(doc(db, 'users', uid, 'activeTryouts', tryoutId))
      ]);
      const packetCount = paketsSnap.size;
      const assignedCount = activeSnap.exists() ? (activeSnap.data().assignedPakets?.length || 0) : 0;

      const availableToAdd = packetCount - assignedCount;

      if (availableToAdd <= 0) {
        Swal.fire({
          title: 'Semua Tryout Dimiliki',
          text: 'Anda sudah memiliki semua Tryout yang tersedia untuk kategori ini.',
          icon: 'info',
          confirmButtonColor: '#1d4ed8'
        });
        return;
      }

      const maxExchange = Math.min(currentQuota, availableToAdd);

      const { value: selectedQuota } = await Swal.fire({
        html: `
          <div class="text-center pt-4 pb-2">
            <div class="mb-5 flex justify-center">
              <div class="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 shadow-inner border border-blue-100">
                <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M8 12h8"/><path d="M12 8v8"/></svg>
              </div>
            </div>
            <h3 class="text-xl font-black text-slate-900 mb-1">Tambah Tryout</h3>
            <p class="text-sm text-slate-500 mb-6 px-4">Kategori:<br/><span class="font-bold text-slate-700">${tryoutName}</span></p>
            
            <div class="bg-slate-50 p-5 rounded-3xl border border-slate-100 mb-6 mx-2 shadow-sm">
              <label class="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Pilih Jumlah Tryout</label>
              <div class="flex items-center justify-center gap-6">
                <button type="button" onclick="document.getElementById('quota-input').stepDown(); document.getElementById('quota-val').innerText = document.getElementById('quota-input').value" class="w-12 h-12 flex items-center justify-center rounded-2xl bg-white border-2 border-slate-100 text-slate-500 hover:bg-slate-50 hover:text-blue-600 hover:border-blue-100 transition shadow-sm font-black text-2xl active:scale-95">-</button>
                
                <div class="relative flex items-center justify-center min-w-[60px]">
                  <span id="quota-val" class="text-4xl font-black text-blue-700 tracking-tighter">1</span>
                  <input type="range" id="quota-input" min="1" max="${maxExchange}" step="1" value="1" class="hidden" />
                </div>

                <button type="button" onclick="document.getElementById('quota-input').stepUp(); document.getElementById('quota-val').innerText = document.getElementById('quota-input').value" class="w-12 h-12 flex items-center justify-center rounded-2xl bg-white border-2 border-slate-100 text-slate-500 hover:bg-slate-50 hover:text-blue-600 hover:border-blue-100 transition shadow-sm font-black text-2xl active:scale-95">+</button>
              </div>
              <p class="text-xs text-slate-400 mt-4 font-medium bg-white py-1.5 px-3 rounded-full inline-block border border-slate-100">Bisa ditambah maksimal ${maxExchange} Tryout lagi</p>
            </div>

            <div class="flex items-start gap-3 bg-red-50 text-red-600 p-4 rounded-2xl text-left border border-red-100 mx-2">
               <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="shrink-0 mt-0.5"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>
               <p class="text-xs font-semibold leading-relaxed">Penting: Kuota yang sudah ditukar tidak dapat dikembalikan ke saldo utama.</p>
            </div>
          </div>
        `,
        showCancelButton: true,
        confirmButtonText: 'Tambah Sekarang',
        cancelButtonText: 'Batal',
        customClass: {
          popup: 'rounded-[2rem] p-1 border border-slate-100',
          confirmButton: 'bg-blue-600 hover:bg-blue-700 text-white px-8 py-3.5 rounded-2xl font-bold shadow-lg shadow-blue-600/30 transition-all text-sm w-full sm:w-auto',
          cancelButton: 'bg-slate-100 hover:bg-slate-200 text-slate-600 px-8 py-3.5 rounded-2xl font-bold transition-all text-sm w-full sm:w-auto mt-2 sm:mt-0',
          actions: 'flex-col sm:flex-row-reverse w-full sm:w-auto px-6 pb-6 gap-3',
        },
        buttonsStyling: false,
        preConfirm: () => {
          const val = (document.getElementById('quota-input') as HTMLInputElement)?.value;
          return val ? parseInt(val) : 1;
        }
      });

      if (!selectedQuota) return;
      const quotaCost = parseInt(selectedQuota);

      setLoading(true);
      const res = await addMorePaketsToActiveTryout({ uid, tryoutId, quotaCost });
      await Swal.fire({
        title: 'Berhasil!',
        text: `${res.added} Tryout baru berhasil ditambahkan!`,
        icon: 'success',
        confirmButtonColor: '#1d4ed8',
      });
      router.push(`/tryout-saya/${tryoutId}`);
    } catch (err: any) {
      const errMsg: Record<string, string> = {
        INSUFFICIENT_QUOTA: 'Diamond tidak cukup.',
        NO_MORE_PAKETS_AVAILABLE: 'Semua Tryout yang tersedia sudah kamu miliki.',
        TRYOUT_NOT_ACTIVATED: 'Tryout belum diaktifkan.',
      };
      Swal.fire('Gagal', errMsg[err.message] || err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell>
      <div className="p-6 md:p-10 max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
          <PageHeader
            title="Katalog Tryout"
            subtitle="Pilih tryout yang ingin kamu kerjakan. Setiap Diamond yang ditukar akan membuka 1 Tryout."
          />
          
          <div className="bg-gradient-to-br from-blue-700 to-blue-900 p-5 rounded-2xl text-white shadow-lg shadow-blue-700/20 flex items-center gap-4 border border-white/10">
            <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center">
              <Gem className="w-6 h-6 text-blue-200" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-blue-200">Diamond Tersedia</p>
              <p className="text-2xl font-bold">{userProfile?.tryoutQuota || 0} <span className="text-sm font-normal opacity-70">💎</span></p>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="py-24 flex flex-col items-center justify-center text-slate-400">
            <div className="w-10 h-10 border-4 border-blue-700 border-t-transparent rounded-full animate-spin mb-4" />
            <p className="font-medium">Memuat Tryout...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {availableTryouts.map((t) => {
              const isActive = activeTryoutIds.has(t.id);
              return (
                <div key={t.id} className="bg-white rounded-3xl border border-slate-200 overflow-hidden flex flex-col group hover:shadow-2xl hover:shadow-blue-900/5 transition-all duration-500 hover:-translate-y-1">
                  {/* Card Body Clickable */}
                  <Link href={`/katalog-tryout/${t.id}`} className="flex-1 flex flex-col cursor-pointer">
                    <div className="aspect-[92/100] bg-slate-50 relative overflow-hidden flex items-center justify-center">
                      {t.coverUrl ? (
                        <img src={t.coverUrl} alt={t.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                      ) : (
                        <>
                          <div className="absolute inset-0 bg-gradient-to-br from-blue-600/5 to-transparent" />
                          <div className="w-12 h-12 rounded-2xl bg-white shadow-sm flex items-center justify-center group-hover:scale-110 transition-transform duration-500 relative z-10">
                            <BookOpen className="w-6 h-6 text-blue-600" />
                          </div>
                        </>
                      )}
                      {/* Overlay Labels */}
                      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 z-20 max-w-[90%]">
                        <div className="text-[9px] font-bold text-slate-600 uppercase tracking-widest px-2 py-1 rounded-md bg-white/90 backdrop-blur-md shadow-sm border border-white/50">
                          {t.categorySlug || 'Mandiri'}
                        </div>
                        {isActive && (
                          <div className="text-[9px] font-black text-white uppercase tracking-widest px-2 py-1 rounded-md bg-emerald-500 shadow-md flex items-center gap-1">
                            <ShieldCheck className="w-3 h-3" /> Aktif
                          </div>
                        )}
                        {t.jenisTests && t.jenisTests.slice(0, 2).map((jt: any, i: number) => {
                          return (
                            <div key={i} className="text-[9px] font-black text-white uppercase tracking-widest px-2 py-1 rounded-md shadow-lg shadow-blue-500/30 bg-gradient-to-r from-blue-600 to-sky-500">
                              {jt.name}
                            </div>
                          );
                        })}
                        {t.jenisTests && t.jenisTests.length > 2 && (
                          <div className="text-[9px] font-black text-white uppercase tracking-widest px-2 py-1 rounded-md bg-slate-800/90 backdrop-blur-md shadow-md">
                            +{t.jenisTests.length - 2}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="p-5 flex-1 flex flex-col">
                      <h3 className="text-lg font-bold text-slate-900 mb-1 leading-tight group-hover:text-blue-700 transition-colors mt-2">{t.name}</h3>
                      <p className="text-xs text-slate-500 mb-3 line-clamp-2 leading-relaxed italic flex-1">
                        {t.description || `Dapatkan Tryout simulasi ${t.name}.`}
                      </p>
                      
                      {/* Passing Grade Badges */}
                      {t.passingGradeConfig && t.jenisTests && (() => {
                        const pgItems: { name: string; value: number }[] = [];
                        t.jenisTests.forEach((jt: any) => {
                          const pgConf = t.passingGradeConfig[jt.id];
                          if (pgConf?.enabled && pgConf?.showToParticipant) {
                            pgItems.push({ name: jt.name, value: pgConf.value || 0 });
                          }
                        });
                        if (pgItems.length === 0) return null;
                        return (
                          <div className="flex flex-wrap gap-1.5 mb-3">
                            {pgItems.map((pg, i) => (
                              <span key={i} className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-600 bg-rose-50 border border-rose-100 px-2 py-0.5 rounded-full">
                                <Target className="w-2.5 h-2.5" /> PG {pg.name}: {pg.value}
                              </span>
                            ))}
                          </div>
                        );
                      })()}

                      <div className="flex items-center gap-1.5 text-slate-400 mt-auto">
                        <Zap className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                        <span className="text-[11px] font-bold uppercase tracking-tight">Tukar Sesuai Kebutuhan</span>
                      </div>
                    </div>
                  </Link>
                  
                  {/* Footer Actions */}
                  <div className="px-5 pb-5 pt-0 flex flex-col gap-2">
                    {isActive ? (
                      <div className="flex flex-col gap-2">
                        <Link
                          href={`/tryout-saya/${t.id}`}
                          className="w-full py-2.5 rounded-2xl bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-2 hover:bg-emerald-700 transition shadow-md shadow-emerald-600/20"
                        >
                          <ShieldCheck className="w-4 h-4" /> Buka Tryout Saya <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                        {(userProfile?.tryoutQuota || 0) > 0 && (
                          <button
                            onClick={(e) => {
                              e.preventDefault();
                              handleAddMore(t.id, t.name);
                            }}
                            className="w-full py-2 rounded-2xl border-2 border-blue-200 text-blue-700 text-xs font-bold hover:bg-blue-50 transition flex items-center justify-center gap-2"
                          >
                            <span className="text-base leading-none">+</span> Tambah Tryout
                          </button>
                        )}
                      </div>
                    ) : userProfile?.tryoutQuota > 0 ? (
                      <div className="flex gap-2">
                        <Link
                          href={`/katalog-tryout/${t.id}`}
                          className="flex-1 py-2.5 rounded-2xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 transition text-center"
                        >
                          Lihat Detail
                        </Link>
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            handleActivate(t.id, t.name, t.maxAttempts);
                          }}
                          className="flex-[1.5] py-2.5 rounded-2xl bg-blue-700 text-white text-xs font-bold hover:bg-blue-800 transition shadow-md shadow-blue-700/20 flex items-center justify-center gap-2"
                        >
                          Pilih CAT Ini
                        </button>
                      </div>
                    ) : (
                      <Link
                        href="/dashboard/top-up-diamond"
                        className="w-full py-2.5 rounded-2xl bg-amber-500 text-white text-xs font-bold flex items-center justify-center gap-2 hover:bg-amber-600 transition shadow-md shadow-amber-500/20"
                      >
                        <ShoppingBag className="w-4 h-4" /> Top-Up Sekarang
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
