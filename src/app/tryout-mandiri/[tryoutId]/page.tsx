'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import AppShell from '@/components/layout/AppShell';
import PageHeader from '@/components/ui/PageHeader';
import { getAuthClient, getFirestoreClient } from '@/lib/firebase/firebaseClient';
import { getSessionUser } from '@/lib/auth/sessionClient';
import { activateTryoutForUser, getUserProfile } from '@/lib/firebase/userService';
import { doc, getDoc, collection, getDocs } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { BookOpen, Gem, ShieldCheck, Zap, ArrowLeft, Clock, FileText, CheckCircle2 } from 'lucide-react';
import Swal from 'sweetalert2';
import Link from 'next/link';

export default function TryoutDetailPage() {
  const params = useParams<{ tryoutId: string }>();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [tryout, setTryout] = useState<any>(null);
  const [packetCount, setPacketCount] = useState(0);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [uid, setUid] = useState<string | null>(null);
  const [isActive, setIsActive] = useState(false);

  useEffect(() => {
    const auth = getAuthClient();
    const db = getFirestoreClient();
    if (!db) return;

    const fetchData = async (currentUid: string) => {
      setUid(currentUid);
      try {
        const tryoutId = params.tryoutId;
        const [tryoutSnap, paketsSnap, profile, activeSnap] = await Promise.all([
          getDoc(doc(db, 'tryouts', tryoutId)),
          getDocs(collection(db, 'tryouts', tryoutId, 'pakets')),
          getUserProfile(currentUid),
          getDoc(doc(db, 'users', currentUid, 'activeTryouts', tryoutId))
        ]);

        if (tryoutSnap.exists()) {
          setTryout({ id: tryoutSnap.id, ...tryoutSnap.data() });
        }
        setPacketCount(paketsSnap.size);
        setUserProfile(profile);
        setIsActive(activeSnap.exists());
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    if (auth) {
      onAuthStateChanged(auth, (user) => {
        if (user) fetchData(user.uid);
        else {
          const localUser = getSessionUser();
          if (localUser) fetchData(localUser.uid);
          else setLoading(false);
        }
      });
    }
  }, [params.tryoutId]);

  const handleActivate = async () => {
    if (!uid || !userProfile || !tryout) return;
    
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
          router.push('/?view=pricing');
        }
      });
      return;
    }

    const result = await Swal.fire({
      title: 'Tukar Kuota?',
      html: `<div class="text-left text-sm">
        <p class="mb-3">Kategori: <b>${tryout.name}</b></p>
        <p>Anda akan menukarkan <b>${currentQuota} kuota</b> untuk mendapatkan ${currentQuota} paket soal acak dari kategori ini.</p>
        <p class="mt-3 text-red-600 font-semibold italic">⚠️ Sekali ditukar, kuota tidak bisa dipindahkan ke jenis CAT lain.</p>
      </div>`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Ya, Konfirmasi',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#1d4ed8',
      cancelButtonColor: '#64748b',
    });

    if (!result.isConfirmed) return;

    try {
      setLoading(true);
      const res = await activateTryoutForUser({
        uid: uid,
        tryoutId: tryout.id,
        quotaCost: currentQuota
      });

      if (res.activated) {
        await Swal.fire({
          title: 'Berhasil diaktifkan!',
          text: `Silakan lihat paket-paket soal Anda di halaman detail.`,
          icon: 'success',
          confirmButtonColor: '#1d4ed8',
        });
        router.push(`/dashboard/paket-saya/${tryout.id}`);
      }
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
          <p className="text-slate-500 font-medium tracking-wide">Memuat informasi CAT...</p>
        </div>
      </AppShell>
    );
  }

  if (!tryout) {
    return (
      <AppShell>
        <div className="p-10 text-center">
          <p className="text-xl font-bold text-slate-800">Kategori Tidak Ditemukan</p>
          <Link href="/tryout-mandiri" className="text-blue-600 hover:underline mt-4 inline-block">Kembali ke Katalog</Link>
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

  return (
    <AppShell>
      <div className="bg-slate-50 min-h-screen">
        {/* Header Section */}
        <div className="bg-white border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-6 py-10">
            <Link href="/tryout-mandiri" className="inline-flex items-center gap-2 text-slate-500 hover:text-blue-700 font-bold text-sm mb-8 transition-colors">
              <ArrowLeft className="w-4 h-4" /> Kembali ke Katalog
            </Link>

            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-4">
                  <span className="px-3 py-1 rounded-lg bg-blue-700 text-white text-[10px] font-bold uppercase tracking-widest">
                    {tryout.categorySlug || 'MANDIRI'}
                  </span>
                  <span className="px-3 py-1 rounded-lg bg-slate-100 text-slate-600 text-[10px] font-bold uppercase tracking-widest border border-slate-200">
                    Sistem CAT BKN
                  </span>
                </div>
                <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 leading-tight mb-4 tracking-tight">
                  {tryout.name}
                </h1>
                <p className="text-slate-500 text-lg max-w-2xl leading-relaxed">
                  {tryout.description || `Persiapkan diri Anda dengan simulasi CAT berkualitas untuk kategori ${tryout.name}.`}
                </p>
              </div>

              <div className="shrink-0">
                <div className="bg-white p-8 rounded-3xl border-2 border-slate-100 shadow-xl shadow-slate-200/50 min-w-[320px]">
                  <div className="flex items-center justify-between mb-6 pb-6 border-b border-slate-100">
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Status Anda</p>
                      <div className="flex items-center gap-2">
                        <div className={`w-2.5 h-2.5 rounded-full ${isActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`} />
                        <p className="text-sm font-bold text-slate-800">{isActive ? 'Sudah Aktif' : 'Belum Aktif'}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Total Paket</p>
                      <p className="text-sm font-bold text-slate-800">{packetCount} Paket Soal</p>
                    </div>
                  </div>

                  {isActive ? (
                    <button
                      onClick={() => router.push(`/dashboard/paket-saya/${tryout.id}`)}
                      className="w-full py-4 rounded-2xl bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-700 transition shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2"
                    >
                      <ShieldCheck className="w-5 h-5" /> Lihat Paket Saya
                    </button>
                  ) : (
                    <button
                      onClick={handleActivate}
                      className="w-full py-4 rounded-2xl bg-blue-700 text-white font-bold text-sm hover:bg-blue-800 transition shadow-lg shadow-blue-700/20 flex items-center justify-center gap-2"
                    >
                      <Zap className="w-5 h-5 fill-white" /> Pilih & Tukar Kuota
                    </button>
                  )}
                  
                  <p className="text-[11px] text-slate-400 text-center mt-4 font-medium italic">
                    *Gunakan sisa kuota Anda untuk membuka kategori ini.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Content Section */}
        <div className="max-w-6xl mx-auto px-6 py-12">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
            {/* Left: Subtests List */}
            <div className="lg:col-span-2">
              <h2 className="text-2xl font-bold text-slate-900 mb-8 flex items-center gap-3">
                <FileText className="w-6 h-6 text-blue-700" /> Komposisi Soal & Subtes
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {subtestList.length > 0 ? (
                  subtestList.map((st, i) => (
                    <div key={i} className="flex items-center gap-4 p-5 rounded-2xl bg-white border border-slate-200 shadow-sm group hover:border-blue-300 transition-colors">
                      <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold shrink-0">
                        {i + 1}
                      </div>
                      <span className="font-bold text-slate-700 text-sm group-hover:text-blue-800 transition-colors">{st}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-slate-500 italic">Daftar subtes tidak tersedia.</p>
                )}
              </div>

              <div className="mt-12 p-8 rounded-3xl bg-blue-700 text-white relative overflow-hidden shadow-xl shadow-blue-700/30">
                <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full translate-x-32 -translate-y-32" />
                <div className="relative">
                  <h3 className="text-xl font-bold mb-3 flex items-center gap-2">
                    <CheckCircle2 className="w-6 h-6 text-blue-200" /> Mengapa Memilih Kategori Ini?
                  </h3>
                  <p className="text-blue-100 mb-6 leading-relaxed">
                    Kategori ini dirancang khusus untuk mensimulasikan kondisi tes {tryout.name} yang sesungguhnya. Soal-soal yang ada di dalam paket bersifat up-to-date dan mengikuti pola terbaru.
                  </p>
                  <ul className="space-y-3 text-sm font-medium">
                    <li className="flex items-center gap-3"><span className="w-1.5 h-1.5 rounded-full bg-blue-300" /> Sistem CAT Real-time sesuai standar BKN</li>
                    <li className="flex items-center gap-3"><span className="w-1.5 h-1.5 rounded-full bg-blue-300" /> Analisis hasil dan pembahasan lengkap</li>
                    <li className="flex items-center gap-3"><span className="w-1.5 h-1.5 rounded-full bg-blue-300" /> Perankingan nasional (untuk event tertentu)</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Right: Info Cards */}
            <div className="space-y-6">
              <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm">
                <h4 className="font-bold text-slate-900 mb-4 text-sm uppercase tracking-wider">Ringkasan Sistem</h4>
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Durasi</p>
                      <p className="text-sm font-bold text-slate-700">{tryout.scoringConfig?.duration || 100} Menit / Paket</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Soal</p>
                      <p className="text-sm font-bold text-slate-700">{tryout.totalQuestions || 110} Butir / Paket</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-6 rounded-3xl bg-amber-50 border border-amber-100">
                <div className="flex gap-3">
                  <Zap className="w-5 h-5 text-amber-600 shrink-0" />
                  <div>
                    <p className="text-sm font-bold text-amber-900 mb-1">Penting!</p>
                    <p className="text-xs text-amber-800 leading-relaxed">
                      Paket soal yang akan Anda dapatkan dipilih secara acak dari bank soal kategori ini sesuai dengan jumlah kuota yang Anda tukarkan.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
