'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getAuthClient, getFirestoreClient } from '@/lib/firebase/firebaseClient';
import { getSessionUser } from '@/lib/auth/sessionClient';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { ArrowRight, ChevronLeft, Layers, CheckCircle2, RotateCcw, BookOpen } from 'lucide-react';
import AppShell from '@/components/layout/AppShell';

export default function DaftarPaketSoalPage() {
  const params = useParams<{ tryoutId: string }>();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [tryout, setTryout] = useState<any>(null);
  const [activeData, setActiveData] = useState<any>(null);
  const [pakets, setPakets] = useState<any[]>([]);

  useEffect(() => {
    const auth = getAuthClient();
    const db = getFirestoreClient();
    if (!db) return;

    const fetchData = async (uid: string) => {
      try {
        const tryoutId = params.tryoutId;
        const [tryoutSnap, activeSnap] = await Promise.all([
          getDoc(doc(db, 'tryouts', tryoutId)),
          getDoc(doc(db, 'users', uid, 'activeTryouts', tryoutId)),
        ]);

        if (tryoutSnap.exists()) {
          setTryout({ id: tryoutSnap.id, ...tryoutSnap.data() });
        }
        
        if (activeSnap.exists()) {
          const aData = activeSnap.data();
          setActiveData(aData);
          
          if (aData.assignedPakets && aData.assignedPakets.length > 0) {
            const pRefs = aData.assignedPakets.map((pId: string) => 
              getDoc(doc(db, 'tryouts', tryoutId, 'pakets', pId))
            );
            const pSnaps = await Promise.all(pRefs);
            const pList = pSnaps.map(ps => ({
              id: ps.id,
              ...(ps.exists() ? ps.data() : { name: `Paket ${ps.id}` })
            }));
            setPakets(pList);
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
  }, [params.tryoutId, router]);

  if (loading) {
    return (
      <AppShell>
        <div className="flex flex-col items-center justify-center py-20 text-slate-500">
          <div className="w-10 h-10 border-4 border-blue-700 border-t-transparent rounded-full animate-spin mb-4" />
          Memuat daftar paket...
        </div>
      </AppShell>
    );
  }

  if (!tryout || !activeData || pakets.length === 0) {
    return (
      <AppShell>
        <div className="flex flex-col items-center justify-center py-20 text-slate-500 max-w-md mx-auto text-center">
          <Layers className="w-16 h-16 text-slate-300 mb-4" />
          <h2 className="text-xl font-bold text-slate-900 mb-2">Belum Ada Paket</h2>
          <p className="text-sm">Kamu belum mendapatkan paket soal untuk Tryout ini, atau terjadi kesalahan pada data.</p>
          <button onClick={() => router.push('/dashboard/tryout-saya')} className="mt-6 px-6 py-2 bg-blue-700 text-white rounded-xl font-bold">
            Kembali ke Tryout Saya
          </button>
        </div>
      </AppShell>
    );
  }

  const attemptCount = activeData.attemptCount || 0;
  const maxAttempts = activeData.maxAttempts || 3;
  const isFinished = attemptCount >= maxAttempts;

  // Parsing Subtests & Total Questions
  const colorPool = [
    'bg-purple-50 text-purple-700 border-purple-200',
    'bg-rose-50 text-rose-700 border-rose-200',
    'bg-indigo-50 text-indigo-700 border-indigo-200',
    'bg-teal-50 text-teal-700 border-teal-200',
    'bg-orange-50 text-orange-700 border-orange-200',
  ];

  const subtestList: { name: string; questionCount: number; colorClass: string }[] = [];
  if (tryout.jenisTests) {
    let colorIndex = 0;
    tryout.jenisTests.forEach((jt: any) => {
      if (jt.hasSubtests && jt.subtests) {
        jt.subtests.forEach((st: any) => {
          subtestList.push({
            name: st.name,
            questionCount: st.questionCount || 0,
            colorClass: colorPool[colorIndex % colorPool.length],
          });
          colorIndex++;
        });
      } else {
        subtestList.push({
          name: jt.name,
          questionCount: jt.questionCount || 0,
          colorClass: colorPool[colorIndex % colorPool.length],
        });
        colorIndex++;
      }
    });
  }
  const totalQuestions = subtestList.reduce((a, s) => a + s.questionCount, 0) || tryout.totalQuestions || 0;
  const passingGrade = tryout.passingGrade || tryout.passingGradeConfig?.enabled ? tryout.passingGradeConfig?.score : null;

  return (
    <AppShell>
      <div className="p-6 md:p-10 max-w-5xl mx-auto">
        <button onClick={() => router.push('/dashboard/tryout-saya')} className="text-sm text-slate-500 hover:text-slate-900 font-semibold flex items-center gap-2 mb-8 transition-colors">
          <ChevronLeft className="w-4 h-4" /> Kembali ke Tryout Saya
        </button>

        <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-[10px] font-bold uppercase tracking-widest rounded">Tryout</span>
              <span className="px-2 py-0.5 bg-slate-200 text-slate-600 text-[10px] font-bold uppercase tracking-widest rounded">{tryout.categoryName || tryout.category || 'Mandiri'}</span>
            </div>
            <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight leading-snug">{tryout.name}</h1>
            <p className="text-sm text-slate-500 mt-1">Pilih paket soal di bawah untuk mulai mengerjakan.</p>
          </div>
          
          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-3 px-4 py-2 bg-emerald-50 rounded-xl border border-emerald-100">
              <div className="text-right">
                <p className="text-[10px] font-bold uppercase text-emerald-600">Skor Terbaik</p>
                <p className="text-lg font-black text-emerald-700 leading-none mt-0.5">{activeData.bestScore ?? '-'}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          {pakets.map((paket, idx) => {
            const destUrl = isFinished 
              ? `/dashboard/tryout-saya/${tryout.id}/result?sessionId=${activeData.bestSessionId}` 
              : `/dashboard/tryout-saya/${tryout.id}/intro?paketId=${paket.id}`;

            return (
              <div
                key={paket.id}
                onClick={() => router.push(destUrl)}
                className="group bg-white px-5 py-4 rounded-2xl border border-slate-200 hover:border-blue-400 hover:shadow-md transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500 shrink-0 group-hover:bg-blue-100 group-hover:text-blue-700 transition-colors">
                    <Layers className="w-6 h-6" />
                  </div>
                  <div className="min-w-0 flex flex-col justify-center">
                    <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-700 transition-colors truncate mb-1.5">
                      {paket.name || `Paket Soal ${idx + 1}`}
                    </h3>
                    
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[9px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded uppercase tracking-wider">
                        {attemptCount}/{maxAttempts} Attempt
                      </span>
                      {isFinished && (
                         <span className="text-[9px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded uppercase tracking-wider flex items-center gap-1">
                           <CheckCircle2 className="w-3 h-3" /> Selesai
                         </span>
                      )}
                      
                      {totalQuestions > 0 && (
                        <span className="text-[9px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded uppercase tracking-wider">
                          {totalQuestions} Soal
                        </span>
                      )}
                      {passingGrade && (
                        <span className="text-[9px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded uppercase tracking-wider">
                          PG: {passingGrade}
                        </span>
                      )}
                    </div>

                    {subtestList.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1 mt-2">
                        {subtestList.map((st, i) => (
                          <span key={i} className={`text-[8.5px] font-bold border px-1.5 py-0.5 rounded uppercase tracking-widest ${st.colorClass}`}>
                            {st.name}: {st.questionCount}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="shrink-0 mt-2 md:mt-0 ml-16 md:ml-0 flex justify-end">
                  {isFinished ? (
                    <button 
                      onClick={(e) => { e.stopPropagation(); router.push(destUrl); }}
                      className="px-5 py-2 bg-slate-100 group-hover:bg-blue-50 group-hover:text-blue-700 text-slate-700 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Hasil
                    </button>
                  ) : (
                    <button 
                      onClick={(e) => { e.stopPropagation(); router.push(destUrl); }}
                      className="px-5 py-2 bg-slate-100 group-hover:bg-blue-700 text-slate-700 group-hover:text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2"
                    >
                      {attemptCount > 0 ? <RotateCcw className="w-4 h-4" /> : <BookOpen className="w-4 h-4" />}
                      <span className="hidden sm:inline">{attemptCount > 0 ? 'Kerjakan Ulang' : 'Mulai Kerjakan'}</span>
                      <span className="sm:hidden">{attemptCount > 0 ? 'Ulang' : 'Mulai'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
