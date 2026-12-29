'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import ExamIntro from '@/components/exam/ExamIntro';
import { useExamStore } from '@/store/examStore';
import { getAuthClient, getFirestoreClient } from '@/lib/firebase/firebaseClient';
import { getUserProfile } from '@/lib/firebase/userService';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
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
  const [paketStats, setPaketStats] = useState<{ attempts: Record<string, number>, bestSessionIds: Record<string, string> }>({ attempts: {}, bestSessionIds: {} });

  useEffect(() => {
    resetExam();
    const auth = getAuthClient();
    const db = getFirestoreClient();
    if (!db) {
      setLoading(false);
      return;
    }

    const fetchData = async (uid: string) => {
      try {
        const tryoutId = params.tryoutId;
        const [tryoutSnap, profile, activeSnap, sessionsSnap] = await Promise.all([
          getDoc(doc(db, 'tryouts', tryoutId)),
          getUserProfile(uid),
          getDoc(doc(db, 'users', uid, 'activeTryouts', tryoutId)),
          getDocs(query(collection(db, 'users', uid, 'tryoutSessions'), where('tryoutId', '==', tryoutId))),
        ]);

        if (tryoutSnap.exists()) {
          setTryout({ id: tryoutSnap.id, ...tryoutSnap.data() });
        }
        if (profile) {
          setUser({
            nama: profile.name,
            initials: (profile.name || 'P').substring(0, 2).toUpperCase(),
            photoURL: profile.photoURL,
            email: profile.email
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
            const pList = await Promise.all(pSnaps.map(async ps => {
              const data: any = ps.exists() ? ps.data() : { name: `Tryout ${ps.id}` };
              
              // Selalu hitung per-subtest question counts agar ExamIntro punya data valid
              try {
                const qSnap = await getDocs(collection(db, 'tryouts', tryoutId, 'pakets', ps.id, 'questions'));
                if (qSnap.size > 0) {
                  data.totalQuestions = qSnap.size;
                  
                  // Hitung per subtes
                  const subtestCounts: Record<string, number> = {};
                  qSnap.forEach(docSnap => {
                    const qData = docSnap.data();
                    const stId = qData.subtestId || qData.subtestTypeId || qData.jenisTestId || '';
                    if (stId) {
                      subtestCounts[stId] = (subtestCounts[stId] || 0) + 1;
                    }
                  });
                  data.subtestCounts = subtestCounts;
                  
                  // Inject ke jenisTests agar ExamIntro punya data valid
                  const sourceJenisTests = data.jenisTests || tryoutSnap.data()?.jenisTests;
                  if (sourceJenisTests) {
                    data.jenisTests = sourceJenisTests.map((jt: any) => {
                      if (jt.hasSubtests && jt.subtests) {
                        const enrichedSubtests = jt.subtests.map((st: any) => ({
                          ...st,
                          questionCount: subtestCounts[st.id] || st.questionCount || 0
                        }));
                        return { ...jt, subtests: enrichedSubtests, questionCount: enrichedSubtests.reduce((a: number, c: any) => a + c.questionCount, 0) };
                      }
                      return { ...jt, questionCount: subtestCounts[jt.id] || jt.questionCount || 0 };
                    });
                  }
                }
              } catch (e) {
                // ignore — data.totalQuestions tetap dari paket doc
              }

              return {
                id: ps.id,
                ...data
              };
            }));
            setAvailablePakets(pList);
            
            // Jika cuma ada 1 paket atau paketId sudah ada di URL, pastikan terpilih
            if (paketIdFromUrl) {
              setSelectedPaketId(paketIdFromUrl);
            } else if (pList.length === 1) {
              setSelectedPaketId(pList[0].id);
            }
          }

          const attemptsMap: Record<string, number> = {};
          const bestSessionsMap: Record<string, string> = {};
          sessionsSnap.forEach((docSnap: any) => {
            const s = docSnap.data();
            if (s.paketId) {
              const status = s.status?.toLowerCase();
              // HANYA hitung sesi yang sudah benar-benar disubmit (selesai) sebagai attempt
              if (status === 'finished' || status === 'scored') {
                attemptsMap[s.paketId] = (attemptsMap[s.paketId] || 0) + 1;
                
                // Track session ID terbaik jika diperlukan nanti
                // (Untuk sekarang kita simpan session ID yang sudah selesai)
                bestSessionsMap[s.paketId] = s.sessionId;
              }
            }
          });

          setPaketStats({
            attempts: attemptsMap,
            bestSessionIds: bestSessionsMap
          });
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
        else router.push('/login');
      });
      return () => unsubscribe();
    } else {
      router.push('/login');
    }
  }, [params.tryoutId, resetExam, router, paketIdFromUrl]);

  const attemptCount = selectedPaketId ? (paketStats.attempts[selectedPaketId] || 0) : 0;
  const maxAttempts = tryout?.maxAttempts ?? activeData?.maxAttempts ?? 1;
  const nextAttemptNumber = attemptCount + 1;
  const canStart = nextAttemptNumber <= maxAttempts;
  const bestSessionId = selectedPaketId ? paketStats.bestSessionIds[selectedPaketId] : activeData?.bestSessionId;
  const shouldRedirectToResult = !loading && Boolean(tryout) && !canStart && Boolean(bestSessionId);

  // Redirect di dalam useEffect agar tidak memicu update state saat fase render
  useEffect(() => {
    if (shouldRedirectToResult && bestSessionId) {
      router.replace(`/tryout-saya/${params.tryoutId}/result?sessionId=${bestSessionId}`);
    }
  }, [shouldRedirectToResult, bestSessionId, params.tryoutId, router]);

  if (loading || shouldRedirectToResult) {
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
        <button onClick={() => router.push('/tryout-saya')} className="px-6 py-2 bg-blue-700 text-white rounded-xl font-bold">
          Kembali ke Tryout Saya
        </button>
      </div>
    );
  }

  // UI Pemilihan Paket (Hanya jika belum dipilih)
  if (!selectedPaketId && availablePakets.length > 1) {
    return (
      <div className="min-h-screen bg-slate-50 p-6 md:p-12">
        <div className="max-w-4xl mx-auto">
          <button onClick={() => router.push(`/tryout-saya/${params.tryoutId}`)} className="text-sm text-slate-500 hover:text-slate-900 font-semibold flex items-center gap-2 mb-8">
            <ChevronLeft className="w-4 h-4" /> Kembali ke Daftar Tryout
          </button>

          <div className="mb-10">
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">{tryout.name}</h1>
            <p className="text-slate-500 mt-2 font-medium">Pilih Tryout yang ingin Anda kerjakan hari ini.</p>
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
                  <h3 className="text-lg font-extrabold text-slate-900 group-hover:text-blue-700 transition-colors">
                    {paket.name ? paket.name.replace(/Paket/gi, 'Tryout') : `Tryout ${idx + 1}`}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium mt-1">Gunakan 1 Diamond untuk mengerjakan</p>
                </div>

                <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-400 group-hover:text-blue-600 transition-colors uppercase tracking-widest">Pilih Tryout</span>
                  <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-blue-600 group-hover:translate-x-1 transition-all" />
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const activePaket = availablePakets.find(p => p.id === selectedPaketId);
  // ID singkat 6 karakter untuk referensi pelaporan ke admin
  const shortPaketId = activePaket ? activePaket.id.substring(0, 6).toUpperCase() : '';
  const displayTryout = {
    ...tryout,
    name: activePaket 
      ? `${tryout.name} — ${(activePaket.name || '').replace(/Paket/gi, 'Tryout')}` 
      : tryout.name,
    shortPaketId,
    jenisTests: activePaket?.jenisTests || tryout.jenisTests,
    scoringConfig: activePaket?.scoringConfig || tryout.scoringConfig,
    totalQuestions: activePaket?.totalQuestions || tryout.totalQuestions,
    attemptCount,
    maxAttempts,
    nextAttemptNumber,
  };

  return (
    <ExamIntro
      tryout={displayTryout}
      user={user || { nama: 'Peserta', initials: 'P' }}
      onStart={() => {
        setPhase('exam');
        router.push(`/tryout-saya/${tryout.id}/exam?paketId=${selectedPaketId}`);
      }}
      onExit={() => {
        // Kembali ke halaman detail paket saya, bukan daftar list luar
        router.push(`/tryout-saya/${params.tryoutId}`);
      }}
    />
  );
}
