'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import ExamIntro from '@/components/exam/ExamIntro';
import { useExamStore } from '@/store/examStore';
import { getAuthClient, getFirestoreClient } from '@/lib/firebase/firebaseClient';
import { getSessionUser } from '@/lib/auth/sessionClient';
import { getUserProfile } from '@/lib/firebase/userService';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { ArrowRight, ChevronLeft, Layers } from 'lucide-react';

export default function TryoutIntroPage() {
  const params = useParams<{ tryoutId: string }>();
  const searchParams = useSearchParams();
  const paketIdFromUrl = searchParams.get('paketId');
  
  const router = useRouter();
  const resetExam = useExamStore((state) => state.resetExam);
  const setPhase = useExamStore((state) => state.setPhase);

  const [loading, setLoading] = useState(true);
  const [tryout, setTryout] = useState<any>(null);
  const [user, setUser] = useState<any>(null);
  const [activeData, setActiveData] = useState<any>(null);
  const [selectedPaketId, setSelectedPaketId] = useState<string | null>(paketIdFromUrl);
  const [availablePakets, setAvailablePakets] = useState<any[]>([]);

  useEffect(() => {
    resetExam();
    const auth = getAuthClient();
    const db = getFirestoreClient();
    if (!db) return;

    const fetchData = async (uid: string) => {
      try {
        const tryoutId = params.tryoutId;
        const [tryoutSnap, profile, activeSnap] = await Promise.all([
          getDoc(doc(db, 'tryouts', tryoutId)),
          getUserProfile(uid),
          getDoc(doc(db, 'users', uid, 'activeTryouts', tryoutId)),
        ]);

        if (tryoutSnap.exists()) {
          setTryout({ id: tryoutSnap.id, ...tryoutSnap.data() });
        }
        if (profile) {
          setUser({
            nama: profile.name,
            initials: (profile.name || 'P').substring(0, 2).toUpperCase(),
          });
        }
        
        if (activeSnap.exists()) {
          const activeData = activeSnap.data();
          setActiveData(activeData);
          
          if (activeData.assignedPakets && activeData.assignedPakets.length > 0) {
            const pRefs = activeData.assignedPakets.map((pId: string) => 
              getDoc(doc(db, 'tryouts', tryoutId, 'pakets', pId))
            );
            const pSnaps = await Promise.all(pRefs);
            const pList = pSnaps.map(ps => ({
              id: ps.id,
              ...(ps.exists() ? ps.data() : { name: `Paket ${ps.id}` })
            }));
            setAvailablePakets(pList);
            
            // Jika cuma ada 1 paket atau paketId sudah ada di URL, pastikan terpilih
            if (paketIdFromUrl) {
              setSelectedPaketId(paketIdFromUrl);
            } else if (pList.length === 1) {
              setSelectedPaketId(pList[0].id);
            }
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    if (auth) {
      const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
        if (firebaseUser) fetchData(firebaseUser.uid);
        else {
          const localUser = getSessionUser();
          if (localUser) fetchData(localUser.uid);
          else router.push('/login');
        }
      });
      return () => unsubscribe();
    } else {
      const localUser = getSessionUser();
      if (localUser) fetchData(localUser.uid);
      else router.push('/login');
    }
  }, [params.tryoutId, resetExam, router, paketIdFromUrl]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-10 h-10 border-4 border-blue-700 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!tryout) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-slate-700 p-6 text-center">
        <p className="font-bold text-xl mb-4">Tryout Tidak Ditemukan</p>
        <button onClick={() => router.push('/dashboard/tryout-saya')} className="px-6 py-2 bg-blue-700 text-white rounded-xl font-bold">
          Kembali ke Tryout Saya
        </button>
      </div>
    );
  }

  const attemptCount = activeData?.attemptCount ?? 0;
  const maxAttempts = activeData?.maxAttempts ?? 3;
  const nextAttemptNumber = attemptCount + 1;
  const canStart = nextAttemptNumber <= maxAttempts;

  // Jika sudah habis attempt, redirect ke hasil
  if (!canStart && activeData?.bestSessionId) {
    router.push(`/dashboard/tryout-saya/${params.tryoutId}/result?sessionId=${activeData.bestSessionId}`);
    return null;
  }

  // UI Pemilihan Paket (Hanya jika belum dipilih)
  if (!selectedPaketId && availablePakets.length > 1) {
    return (
      <div className="min-h-screen bg-slate-50 p-6 md:p-12">
        <div className="max-w-4xl mx-auto">
          <button onClick={() => router.push(`/dashboard/tryout-saya/${params.tryoutId}`)} className="text-sm text-slate-500 hover:text-slate-900 font-semibold flex items-center gap-2 mb-8">
            <ChevronLeft className="w-4 h-4" /> Kembali ke Daftar Paket
          </button>

          <div className="mb-10">
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">{tryout.name}</h1>
            <p className="text-slate-500 mt-2 font-medium">Pilih paket soal yang ingin Anda kerjakan hari ini.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {availablePakets.map((paket, idx) => (
              <button
                key={paket.id}
                onClick={() => setSelectedPaketId(paket.id)}
                className="group bg-white p-6 rounded-3xl border-2 border-slate-200 hover:border-blue-600 hover:shadow-xl hover:shadow-blue-600/10 transition-all text-left flex flex-col gap-4 relative overflow-hidden"
              >
                <div className="absolute top-0 right-0 w-24 h-24 bg-slate-50 rounded-full translate-x-12 -translate-y-12 group-hover:bg-blue-50 transition-colors" />
                
                <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center group-hover:bg-blue-700 group-hover:text-white transition-all">
                  <Layers className="w-7 h-7" />
                </div>

                <div>
                  <h3 className="text-lg font-extrabold text-slate-900 group-hover:text-blue-700 transition-colors">{paket.name || `Paket ${idx + 1}`}</h3>
                  <p className="text-xs text-slate-500 font-medium mt-1">Gunakan 1 kuota untuk mengerjakan</p>
                </div>

                <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-400 group-hover:text-blue-600 transition-colors uppercase tracking-widest">Pilih Paket</span>
                  <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-blue-600 group-hover:translate-x-1 transition-all" />
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <ExamIntro
      tryout={{
        ...tryout,
        attemptCount,
        maxAttempts,
        nextAttemptNumber,
      }}
      user={user || { nama: 'Peserta', initials: 'P' }}
      onStart={() => {
        setPhase('exam');
        router.push(`/dashboard/tryout-saya/${tryout.id}/exam?paketId=${selectedPaketId}`);
      }}
      onExit={() => {
        // Kembali ke halaman detail paket saya, bukan daftar list luar
        router.push(`/dashboard/tryout-saya/${params.tryoutId}`);
      }}
    />
  );
}