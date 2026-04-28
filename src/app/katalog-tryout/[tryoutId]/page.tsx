'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import AppShell from '@/components/layout/AppShell';
import PageHeader from '@/components/ui/PageHeader';
import { getAuthClient, getFirestoreClient } from '@/lib/firebase/firebaseClient';
import { getSessionUser } from '@/lib/auth/sessionClient';
import { activateTryoutForUser, getUserProfile, addMorePaketsToActiveTryout } from '@/lib/firebase/userService';
import { doc, getDoc, collection, getDocs } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { BookOpen, Gem, ShieldCheck, Zap, ArrowLeft, Clock, FileText, CheckCircle2, Target } from 'lucide-react';
import Swal from 'sweetalert2';
import Link from 'next/link';

export default function TryoutDetailPage() {
  const params = useParams<{ tryoutId: string }>();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [tryout, setTryout] = useState<any>(null);
  const [packetCount, setPacketCount] = useState(0);
  const [questionsPerPaket, setQuestionsPerPaket] = useState(0);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [uid, setUid] = useState<string | null>(null);
  const [isActive, setIsActive] = useState(false);
  const [assignedCount, setAssignedCount] = useState(0);
  useEffect(() => {
    const auth = getAuthClient();
    const db = getFirestoreClient();
    if (!db) return;

    const fetchTryoutData = async () => {
      try {
        const tryoutId = params.tryoutId as string;
        const [tryoutSnap, paketsSnap] = await Promise.all([
          getDoc(doc(db, 'tryouts', tryoutId)),
          getDocs(collection(db, 'tryouts', tryoutId, 'pakets')).catch(() => ({ size: 0, docs: [] }))
        ]);

        if (tryoutSnap.exists()) {
          const tData = tryoutSnap.data();
          const pCount = (paketsSnap as any).size || 0;
          
          // Hitung soal per paket dari sample paket pertama
          let perPaket = 0;
          if (pCount > 0) {
            try {
              const samplePaketDoc = (paketsSnap as any).docs[0];
              const sampleData = samplePaketDoc.data();
              // Prioritas: field totalQuestions di paket doc, lalu hitung manual
              if (sampleData.totalQuestions && sampleData.totalQuestions > 0) {
                perPaket = sampleData.totalQuestions;
              } else {
                const qSnap = await getDocs(collection(db, 'tryouts', tryoutId, 'pakets', samplePaketDoc.id, 'questions'));
                perPaket = qSnap.size;
              }
            } catch (e) {
              // Fallback: bagi total dengan jumlah paket
              if (tData.totalQuestions && pCount > 0) {
                perPaket = Math.round(tData.totalQuestions / pCount);
              }
            }
          }
          
          // Update totalQuestions jika belum ada
          if (!tData.totalQuestions || tData.totalQuestions === 0) {
            tData.totalQuestions = perPaket * pCount;
          }
          
          setQuestionsPerPaket(perPaket);
          setTryout({ id: tryoutSnap.id, ...tData });
          setPacketCount(pCount);
        } else {
          setPacketCount((paketsSnap as any).size || 0);
        }
      } catch (err) {
        console.error("Gagal memuat detail tryout:", err);
      }
    };

    const fetchUserData = async (currentUid: string) => {
      setUid(currentUid);
      try {
        const tryoutId = params.tryoutId as string;
        const [profile, activeSnap] = await Promise.all([
          getUserProfile(currentUid),
          getDoc(doc(db, 'users', currentUid, 'activeTryouts', tryoutId)).catch(() => ({ exists: () => false, data: () => ({}) }))
        ]);
        setUserProfile(profile);
        setIsActive(activeSnap.exists());
        if (activeSnap.exists()) {
          setAssignedCount(activeSnap.data()?.assignedPakets?.length || 0);
        }
      } catch (err) {
        console.error("Gagal memuat data user:", err);
      }
    };

    const init = async () => {
      await fetchTryoutData();
      
      if (auth) {
        onAuthStateChanged(auth, async (user) => {
          if (user) {
            await fetchUserData(user.uid);
          } else {
            const localUser = getSessionUser();
            if (localUser) await fetchUserData(localUser.uid);
          }
          setLoading(false);
        });
      } else {
        const localUser = getSessionUser();
        if (localUser) await fetchUserData(localUser.uid);
        setLoading(false);
      }
    };

    init();
  }, [params.tryoutId]);

  const handleActivate = async () => {
    if (!uid || !userProfile || !tryout) return;
    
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
          router.push('/?view=pricing');
        }
      });
      return;
    }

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
          <p class="text-sm text-slate-500 mb-6 px-4">Kategori:<br/><span class="font-bold text-slate-700">${tryout.name}</span></p>
          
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

    try {
      setLoading(true);
      const res = await activateTryoutForUser({
        uid: uid,
        tryoutId: tryout.id,
        quotaCost: quotaCost,
        maxAttempts: tryout.maxAttempts || 1
      });

      if (res.activated) {
        sessionStorage.removeItem('targetTryoutId');
        await Swal.fire({
          title: 'Berhasil diaktifkan!',
          text: `Silakan lihat Tryout Anda di halaman detail.`,
          icon: 'success',
          confirmButtonColor: '#1d4ed8',
        });
        router.push(`/tryout-saya/${tryout.id}`);
      }
    } catch (err: any) {
      Swal.fire('Gagal', err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleAddMore = async () => {
    if (!uid || !userProfile || !tryout) return;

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
          <p class="text-sm text-slate-500 mb-6 px-4">Kategori:<br/><span class="font-bold text-slate-700">${tryout.name}</span></p>
          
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
             <p class="text-xs font-semibold leading-relaxed">Penting: Diamond yang sudah ditukar tidak dapat dikembalikan ke saldo utama.</p>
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

    try {
      setLoading(true);
      const res = await addMorePaketsToActiveTryout({ uid, tryoutId: tryout.id, quotaCost });
      sessionStorage.removeItem('targetTryoutId');
      await Swal.fire({
        title: 'Berhasil!',
        text: `${res.added} Tryout baru berhasil ditambahkan!`,
        icon: 'success',
        confirmButtonColor: '#1d4ed8',
      });
      router.push(`/tryout-saya/${tryout.id}`);
    } catch (err: any) {
      Swal.fire('Gagal', err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <AppShell>
        <div className="min-h-[60vh] flex flex-col items-center justify-center">
          <div className="w-12 h-12 border-4 border-blue-700 border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-slate-500 font-medium tracking-wide">Memuat informasi Tryout...</p>
        </div>
      </AppShell>
    );
  }

  if (!tryout) {
    return (
      <AppShell>
        <div className="p-10 text-center">
          <p className="text-xl font-bold text-slate-800">Kategori Tidak Ditemukan</p>
          <Link href="/katalog-tryout" className="text-blue-600 hover:underline mt-4 inline-block">Kembali ke Katalog</Link>
        </div>
      </AppShell>
    );
  }

  // Bangun daftar subtes dari jenisTests
  const subtestList: string[] = [];
  if (tryout.jenisTests) {
    tryout.jenisTests.forEach((jt: any) => {
      if (jt.hasSubtests && jt.subtests) {
        jt.subtests.forEach((st: any) => subtestList.push(st.name));
      } else {
        subtestList.push(jt.name);
      }
    });
  }

  // Kalkulasi total durasi dari jenisTests jika scoringConfig.duration tidak diset (atau 0)
  let totalDuration = tryout.scoringConfig?.duration || 0;
  if (!totalDuration && tryout.jenisTests) {
    tryout.jenisTests.forEach((jt: any) => {
      if (jt.hasSubtests && jt.subtests) {
        jt.subtests.forEach((st: any) => {
          totalDuration += st.durationMinutes || jt.durationMinutes || st.duration || jt.duration || 30;
        });
      } else {
        totalDuration += jt.durationMinutes || jt.duration || 30;
      }
    });
  }
  // Fallback terakhir
  if (!totalDuration) totalDuration = 100;

  return (
    <AppShell>
      <div className="bg-slate-50 min-h-screen">
        {/* Header Section */}
        <div className="bg-white border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-6 pt-4 pb-6">
            <div className="flex flex-col lg:flex-row lg:items-stretch justify-between gap-6">
              <div className="flex-1">
                <Link href="/katalog-tryout" className="inline-flex items-center gap-2 text-slate-500 hover:text-blue-700 font-bold text-sm transition-colors mb-4">
                  <ArrowLeft className="w-4 h-4" /> Kembali ke Katalog
                </Link>

                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <span className="px-2.5 py-1.5 rounded-md bg-slate-100 border border-slate-200 text-slate-500 text-[10px] font-bold uppercase tracking-widest">
                    {tryout.categorySlug || 'MANDIRI'}
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-slate-900 leading-tight mb-2 sm:mb-3 tracking-tight">
                  <span className="inline">{tryout.name}</span>
                  {tryout.jenisTests && tryout.jenisTests.length > 0 && (
                    <>
                      {' '}
                      <span className="inline-block mt-1.5 sm:mt-0 sm:inline">
                        <span className="hidden sm:inline text-slate-300 font-normal mr-2 sm:mr-3">|</span>
                        <span className="text-lg sm:text-2xl font-black bg-gradient-to-r from-blue-700 to-sky-500 bg-clip-text text-transparent drop-shadow-sm">
                          {tryout.jenisTests.map((jt: any) => jt.name).join(', ')}
                        </span>
                      </span>
                    </>
                  )}
                </h2>
                <p className="text-slate-500 text-sm sm:text-base max-w-2xl leading-relaxed">
                  {tryout.description || `Persiapkan diri Anda dengan simulasi CAT berkualitas untuk kategori ${tryout.name}.`}
                </p>
              </div>

              <div className="shrink-0 flex">
                <div className="bg-white p-5 rounded-3xl border-2 border-slate-100 shadow-xl shadow-slate-200/50 min-w-[320px] w-full h-full flex flex-col">
                  <div className="flex items-center justify-between mb-4 pb-4 border-b border-slate-100">
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Status Anda</p>
                      <div className="flex items-center gap-2">
                        <div className={`w-2.5 h-2.5 rounded-full ${isActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`} />
                        <p className="text-xs sm:text-sm font-bold text-slate-800">{isActive ? 'Sudah Aktif' : 'Belum Aktif'}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Total Tryout</p>
                      <p className="text-xs sm:text-sm font-bold text-slate-800">{isActive ? `${assignedCount} / ${packetCount}` : packetCount} Tryout Dimiliki</p>
                    </div>
                  </div>

                  {isActive ? (
                    <div className="space-y-3">
                      <button
                        onClick={() => router.push(`/tryout-saya/${tryout.id}`)}
                        className="w-full py-3 rounded-2xl bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-700 transition shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2"
                      >
                        <ShieldCheck className="w-5 h-5" /> Lihat Detail
                      </button>
                      
                      {assignedCount < packetCount && (
                        <button
                          onClick={handleAddMore}
                          className="w-full py-3 rounded-2xl bg-blue-50 text-blue-700 font-bold text-sm hover:bg-blue-100 transition flex items-center justify-center gap-2 border border-blue-200"
                        >
                          <Zap className="w-5 h-5 fill-blue-700" /> Tambah Tryout Lagi
                        </button>
                      )}
                    </div>
                  ) : (
                    <button
                      onClick={handleActivate}
                      className="w-full py-3 rounded-2xl bg-blue-700 text-white font-bold text-sm hover:bg-blue-800 transition shadow-lg shadow-blue-700/20 flex items-center justify-center gap-2"
                    >
                      <Zap className="w-5 h-5 fill-white" /> Pilih & Tukar Diamond
                    </button>
                  )}
                  
                  <div className="mt-auto pt-4">
                    <p className="text-[11px] text-slate-400 text-center font-medium italic">
                      *Gunakan sisa Diamond Anda untuk membuka kategori ini.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Content Section */}
        <div className="max-w-6xl mx-auto px-6 pt-4 pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 md:gap-12">
            {/* 1. Subtests List (Left on Desktop, Top on Mobile) */}
            <div className="lg:col-span-2 order-1">
              <h2 className="text-base sm:text-lg lg:text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-700" /> Komposisi Soal & Subtes
              </h2>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {subtestList.length > 0 ? (
                  subtestList.map((st, i) => (
                    <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-white border border-slate-200 shadow-sm group hover:border-blue-300 transition-colors">
                      <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center font-bold text-xs sm:text-sm shrink-0">
                        {i + 1}
                      </div>
                      <span className="font-bold text-slate-700 text-[11px] sm:text-xs group-hover:text-blue-800 transition-colors leading-tight">{st}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-slate-500 italic">Daftar subtes tidak tersedia.</p>
                )}
              </div>
            </div>

            {/* 2. Info Cards (Right on Desktop, Middle on Mobile) */}
            <div className="space-y-6 order-2 lg:order-2 lg:row-span-2 self-start">
              <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm">
                <h4 className="font-bold text-slate-900 mb-3 sm:mb-4 text-xs sm:text-sm uppercase tracking-wider">Ringkasan Test</h4>
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase tracking-widest">Durasi</p>
                      <p className="text-xs sm:text-sm font-bold text-slate-700">{totalDuration} Menit / Tryout</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase tracking-widest">Soal</p>
                      <p className="text-xs sm:text-sm font-bold text-slate-700">{questionsPerPaket || tryout.totalQuestions || 0} Butir / Tryout</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                      <BookOpen className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase tracking-widest">Tryout Tersedia</p>
                      <p className="text-xs sm:text-sm font-bold text-slate-700">{packetCount} Tryout</p>
                    </div>
                  </div>
                  {/* Passing Grade per Jenis Tes */}
                  {tryout.passingGradeConfig && tryout.jenisTests && (() => {
                    const pgItems: { name: string; value: number }[] = [];
                    tryout.jenisTests.forEach((jt: any) => {
                      const pgConf = tryout.passingGradeConfig[jt.id];
                      if (pgConf?.enabled && pgConf?.showToParticipant) {
                        pgItems.push({ name: jt.name, value: pgConf.value || 0 });
                      }
                    });
                    if (pgItems.length === 0) return null;
                    return (
                      <div className="pt-3 mt-1 border-t border-slate-100">
                        <div className="flex items-center gap-2 mb-2">
                          <Target className="w-3.5 h-3.5 text-rose-500" />
                          <p className="text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase tracking-widest">Passing Grade</p>
                        </div>
                        <div className="space-y-1.5">
                          {pgItems.map((pg, i) => (
                            <div key={i} className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-rose-50 border border-rose-100">
                              <span className="text-[11px] font-bold text-slate-600">{pg.name}</span>
                              <span className="text-[11px] font-black text-rose-600">{pg.value}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>

              <div className="p-6 rounded-3xl bg-amber-50 border border-amber-100">
                <div className="flex gap-3">
                  <Zap className="w-5 h-5 text-amber-600 shrink-0" />
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-amber-900 mb-1">Penting!</p>
                    <p className="text-[11px] sm:text-xs text-amber-800 leading-relaxed">
                      Tryout yang akan Anda dapatkan dipilih secara acak dari bank soal kategori ini sesuai dengan jumlah Diamond yang Anda tukarkan.
                    </p>
                  </div>
                </div>
              </div>
            </div>


            {/* 3. Mengapa Memilih Tryout Ini (Left bottom on Desktop, Bottom on Mobile) */}
            <div className="lg:col-span-2 order-3 lg:order-3 mt-4 lg:mt-0">
              <div className="p-8 rounded-3xl bg-blue-700 text-white relative overflow-hidden shadow-xl shadow-blue-700/30">
                <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full translate-x-32 -translate-y-32" />
                <div className="relative">
                  <h3 className="text-lg sm:text-xl font-bold mb-2 sm:mb-3 flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 sm:w-6 sm:h-6 text-blue-200" /> Mengapa Memilih Tryout Ini?
                  </h3>
                  <p className="text-blue-100 mb-4 sm:mb-6 leading-relaxed text-xs sm:text-sm">
                    Tryout ini dirancang khusus untuk mensimulasikan kondisi tes {tryout.name} yang sesungguhnya. Soal-soal yang ada di dalam Tryout ini bersifat up-to-date dan mengikuti pola terbaru.
                  </p>
                  <ul className="space-y-2 sm:space-y-3 text-xs sm:text-sm font-medium">
                    <li className="flex items-center gap-3"><span className="w-1.5 h-1.5 rounded-full bg-blue-300 shrink-0" /> Sistem CAT Real-time sesuai standar BKN</li>
                    <li className="flex items-center gap-3"><span className="w-1.5 h-1.5 rounded-full bg-blue-300 shrink-0" /> Analisis hasil dan pembahasan lengkap</li>
                    <li className="flex items-center gap-3"><span className="w-1.5 h-1.5 rounded-full bg-blue-300 shrink-0" /> Perankingan nasional (untuk event tertentu)</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
