'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import { AlertCircle, ArrowUpRight, CheckCircle2, Clock, RotateCcw, Trophy, Target, BookOpen, FileSearch } from 'lucide-react';
import { getAuthClient, getFirestoreClient } from '@/lib/firebase/firebaseClient';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { useExamStore } from '@/store/examStore';
import { getSessionUser } from '@/lib/auth/sessionClient';
import Link from 'next/link';

function formatTime(totalSeconds: number) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m} menit ${s} detik`;
}

function ResultContent() {
  const params = useParams<{ tryoutId: string }>();
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('sessionId');
  const router = useRouter();
  const resetExam = useExamStore((state) => state.resetExam);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sessionData, setSessionData] = useState<any>(null);
  const [tryoutData, setTryoutData] = useState<any>(null);
  const [activeData, setActiveData] = useState<any>(null);
  const [uid, setUid] = useState<string | null>(null);

  useEffect(() => {
    const auth = getAuthClient();
    const db = getFirestoreClient();
    if (!db) { setError("Sistem bermasalah."); setLoading(false); return; }
    if (!sessionId) { setError("Session ID tidak ditemukan."); setLoading(false); return; }

    const fetchResult = async (currentUid: string) => {
      setUid(currentUid);
      try {
        const [sessionSnap, tryoutSnap, activeSnap] = await Promise.all([
          getDoc(doc(db, 'users', currentUid, 'tryoutSessions', sessionId)),
          getDoc(doc(db, 'tryouts', params.tryoutId)),
          getDoc(doc(db, 'users', currentUid, 'activeTryouts', params.tryoutId)),
        ]);

        if (!sessionSnap.exists()) { setError("Data sesi ujian tidak ditemukan."); setLoading(false); return; }
        setSessionData(sessionSnap.data());
        if (tryoutSnap.exists()) setTryoutData({ id: tryoutSnap.id, ...tryoutSnap.data() });
        if (activeSnap.exists()) setActiveData(activeSnap.data());
        setLoading(false);
      } catch (err: any) {
        setError("Gagal memuat hasil: " + err.message);
        setLoading(false);
      }
    };

    if (auth) {
      const unsub = onAuthStateChanged(auth, (user) => {
        if (user) fetchResult(user.uid);
        else {
          const local = getSessionUser();
          if (local) fetchResult(local.uid);
          else router.push('/login');
        }
      });
      return () => unsub();
    } else {
      const local = getSessionUser();
      if (local) fetchResult(local.uid);
      else router.push('/login');
    }
  }, [params.tryoutId, sessionId, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50">
        <div className="w-12 h-12 border-4 border-blue-700 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-slate-600 font-medium">Memuat Hasil Ujian...</p>
      </div>
    );
  }

  if (error || !sessionData) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-6">
        <div className="bg-red-50 text-red-600 p-6 rounded-2xl max-w-md text-center border border-red-100 shadow-sm">
          <h2 className="text-lg font-bold mb-2">Gagal Memuat</h2>
          <p className="text-sm">{error}</p>
          <button onClick={() => router.push('/tryout-saya')} className="mt-6 px-6 py-2 bg-red-600 text-white rounded-lg font-semibold text-sm">
            Kembali
          </button>
        </div>
      </div>
    );
  }

  const { totalScore, subtestScores, subtestTimings, timeUsedSeconds, attemptNumber } = sessionData;
  const tryoutName = tryoutData?.name || "Latihan Ujian";
  const kkmEnabled = tryoutData?.scoringConfig?.kkmEnabled ?? false;

  // Build subtest stats dari jenisTests (format admin)
  const subtestStats: any[] = [];
  let allPassed = true;

  if (tryoutData?.jenisTests) {
    tryoutData.jenisTests.forEach((jt: any) => {
      if (jt.hasSubtests && jt.subtests) {
        jt.subtests.forEach((st: any) => {
          const raw = subtestScores?.[st.id] ?? 0;
          const kkm = st.passingScore || 0;
          const passed = !kkmEnabled || raw >= kkm;
          if (!passed) allPassed = false;
          subtestStats.push({ id: st.id, name: st.name, raw, kkm, passed, timing: subtestTimings?.[st.id] || 0 });
        });
      } else {
        const raw = subtestScores?.[jt.id] ?? 0;
        const kkm = jt.passingScore || 0;
        const passed = !kkmEnabled || raw >= kkm;
        if (!passed) allPassed = false;
        subtestStats.push({ id: jt.id, name: jt.name, raw, kkm, passed, timing: subtestTimings?.[jt.id] || 0 });
      }
    });
  } else if (subtestScores) {
    Object.keys(subtestScores).forEach(key => {
      subtestStats.push({ id: key, name: key, raw: subtestScores[key], kkm: 0, passed: true, timing: 0 });
    });
  }

  const attemptCount = activeData?.attemptCount ?? 0;
  const maxAttempts = tryoutData?.maxAttempts ?? activeData?.maxAttempts ?? 1;
  const canRetake = attemptCount < maxAttempts;
  const bestScore = activeData?.bestScore ?? null;

  const headerGradient = allPassed || !kkmEnabled
    ? 'bg-gradient-to-br from-blue-700 via-blue-600 to-blue-800'
    : 'bg-gradient-to-br from-amber-600 via-amber-500 to-orange-600';

  return (
    <div className="h-[100dvh] bg-slate-50 flex flex-col overflow-hidden">
      <div className="flex-1 flex flex-col max-w-5xl mx-auto w-full p-2 sm:p-6 overflow-hidden">
        
        {/* Main Card */}
        <div className="flex-1 bg-white rounded-[2.5rem] overflow-hidden border border-slate-200 shadow-2xl flex flex-col min-h-0">
          
          {/* Header */}
          <div className={`shrink-0 p-4 sm:p-6 text-white relative overflow-hidden ${headerGradient}`}>
            <div className="absolute -top-10 -right-10 w-48 h-48 sm:w-64 sm:h-64 bg-white/10 rounded-full" />
            <div className="absolute top-1/2 -left-10 w-24 h-24 sm:w-32 sm:h-32 bg-white/5 rounded-full" />
            <div className="relative flex items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-[9px] sm:text-[10px] md:text-xs font-bold uppercase tracking-[0.2em] mb-1 opacity-80 truncate">
                  {kkmEnabled ? (allPassed ? '🎉 Lulus' : '📝 Perlu Perbaikan') : '📝 Hasil Tryout'}
                </p>
                <h1 className="text-base sm:text-xl md:text-2xl lg:text-3xl font-black leading-tight truncate">{tryoutName}</h1>
                <div className="flex items-center gap-2 sm:gap-3 mt-1 opacity-80">
                  <p className="text-[9px] sm:text-[10px] md:text-xs font-bold">Attempt {attemptNumber}/{maxAttempts}</p>
                  <div className="w-1 h-1 bg-white/40 rounded-full" />
                  <p className="text-[9px] sm:text-[10px] md:text-xs font-bold">Terbaik: <span className="text-white font-black">{bestScore ?? totalScore}</span></p>
                </div>
              </div>
              <div className="text-center bg-white/20 backdrop-blur-xl rounded-xl sm:rounded-3xl p-2.5 sm:p-4 border border-white/30 shrink-0 shadow-xl min-w-[70px] sm:min-w-[100px] md:min-w-[120px]">
                <p className="text-[8px] sm:text-[9px] md:text-[10px] font-bold uppercase tracking-widest opacity-90 mb-0.5">Skor</p>
                <p className="text-2xl sm:text-4xl md:text-5xl font-black leading-none tracking-tighter">{totalScore}</p>
              </div>
            </div>
          </div>

          {/* Subtest Area — fills remaining space, NO scroll */}
          <div className="flex-1 min-h-0 flex flex-col p-3 sm:p-4 md:p-6">
            <p className="shrink-0 text-[9px] sm:text-[10px] md:text-xs font-black text-slate-400 uppercase tracking-[0.25em] mb-2 sm:mb-3 flex items-center gap-2">
              <span className="w-4 sm:w-6 h-[2px] bg-blue-600 rounded-full inline-block"></span>
              Rincian Per Subtes
            </p>

            {/* Cards List */}
            <div className={`flex-1 min-h-0 grid grid-cols-1 ${subtestStats.length > 3 ? 'md:grid-cols-2' : ''} gap-2 sm:gap-3 overflow-y-auto content-start pr-1 custom-scrollbar`}>
              {subtestStats.map((st) => (
                <div key={st.id} className="flex items-center px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl sm:rounded-2xl border border-slate-200 bg-white hover:shadow-md hover:border-blue-200 transition-all group">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs sm:text-sm md:text-base font-bold text-slate-700 truncate group-hover:text-blue-600 transition-colors">{st.name}</p>
                    {st.timing > 0 && (
                      <p className="text-[9px] sm:text-[10px] text-slate-400 mt-0.5 flex items-center gap-1 font-medium">
                        <Clock className="w-2.5 h-2.5 sm:w-3 sm:h-3" /> {formatTime(st.timing)}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 sm:gap-3 shrink-0 ml-2">
                    <p className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 leading-none">{st.raw}</p>
                    {kkmEnabled && (
                      st.passed
                        ? <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-500 shrink-0" />
                        : <div className="px-1.5 py-0.5 sm:px-2 sm:py-1 rounded-full bg-red-100 text-red-700 text-[8px] sm:text-[9px] md:text-[10px] font-black uppercase whitespace-nowrap">KKM {st.kkm}</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Footer */}
          <div className="shrink-0 p-3 sm:p-4 border-t border-slate-100 bg-white">
            <div className="flex items-center gap-2 sm:gap-3 mb-2 sm:mb-3">
              <div className="flex-1 p-2 sm:p-3 rounded-xl sm:rounded-2xl bg-slate-50 border border-slate-200 flex items-center gap-2 sm:gap-3">
                <div className="w-7 h-7 sm:w-9 sm:h-9 md:w-11 md:h-11 rounded-lg sm:rounded-xl bg-blue-100 flex items-center justify-center shrink-0">
                  <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5 text-blue-600" />
                </div>
                <div className="min-w-0">
                  <p className="text-[9px] sm:text-[10px] md:text-xs font-bold text-slate-400 uppercase tracking-tight">Waktu Total</p>
                  <p className="text-xs sm:text-sm md:text-base font-black text-slate-900 truncate">{formatTime(timeUsedSeconds || 0)}</p>
                </div>
              </div>
              <div className="flex-1 p-2 sm:p-3 rounded-xl sm:rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center gap-2 sm:gap-3">
                <div className="w-7 h-7 sm:w-9 sm:h-9 md:w-11 md:h-11 rounded-lg sm:rounded-xl bg-emerald-100 flex items-center justify-center shrink-0">
                  <Trophy className="w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5 text-emerald-600" />
                </div>
                <div className="min-w-0">
                  <p className="text-[9px] sm:text-[10px] md:text-xs font-bold text-emerald-400 uppercase tracking-tight">Skor Terbaik</p>
                  <p className="text-xs sm:text-sm md:text-base font-black text-emerald-700 truncate">{bestScore ?? totalScore}</p>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:gap-3">
              {/* Tombol Lihat Pembahasan */}
              <Link
                href={`/tryout-saya/${params.tryoutId}/review?sessionId=${sessionId}`}
                className="w-full py-2.5 sm:py-3 rounded-xl sm:rounded-2xl border-2 border-blue-200 bg-blue-50 text-blue-700 font-black text-[10px] sm:text-xs md:text-sm uppercase tracking-widest hover:bg-blue-100 transition flex items-center justify-center gap-1.5 sm:gap-2 active:scale-95"
              >
                <FileSearch className="w-3 h-3 sm:w-3.5 sm:h-3.5 md:w-4 md:h-4" />
                Lihat Pembahasan
              </Link>

              <div className="flex gap-2 sm:gap-3">
                <button
                  onClick={() => { resetExam(); router.push(`/tryout-saya/${params.tryoutId}`); }}
                  className="flex-1 py-2.5 sm:py-3 md:py-4 rounded-xl sm:rounded-2xl border border-slate-200 text-slate-600 font-bold text-[10px] sm:text-xs md:text-sm uppercase tracking-widest hover:bg-slate-50 transition active:scale-95"
                >
                  Kembali
                </button>
                {canRetake ? (
                  <Link
                    href={`/tryout-saya/${params.tryoutId}/intro${sessionData?.paketId ? `?paketId=${sessionData.paketId}` : ''}`}
                    className="flex-[2] py-2.5 sm:py-3 md:py-4 rounded-xl sm:rounded-2xl bg-blue-700 text-white font-black text-[10px] sm:text-xs md:text-sm uppercase tracking-widest hover:bg-blue-800 transition shadow-lg shadow-blue-700/20 flex items-center justify-center gap-1.5 sm:gap-2 active:scale-95"
                  >
                    <RotateCcw className="w-3 h-3 sm:w-3.5 sm:h-3.5 md:w-4 md:h-4" /> Kerjakan Ulang
                  </Link>
                ) : (
                  <Link
                    href="/katalog-tryout"
                    className="flex-[2] py-2.5 sm:py-3 md:py-4 rounded-xl sm:rounded-2xl bg-slate-900 text-white font-black text-[10px] sm:text-xs md:text-sm uppercase tracking-widest hover:bg-slate-800 transition flex items-center justify-center gap-1.5 sm:gap-2 active:scale-95"
                  >
                    <BookOpen className="w-3 h-3 sm:w-3.5 sm:h-3.5 md:w-4 md:h-4" /> Tryout Lainnya
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


export default function TryoutResultPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-12 h-12 border-4 border-blue-700 border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <ResultContent />
    </Suspense>
  );
}
