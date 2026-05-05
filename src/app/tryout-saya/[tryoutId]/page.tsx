'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getAuthClient, getFirestoreClient } from '@/lib/firebase/firebaseClient';
import { getSessionUser } from '@/lib/auth/sessionClient';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { ArrowRight, ChevronLeft, Layers, CheckCircle2, RotateCcw, BookOpen, Target, History, Trophy, FileSearch, ChevronDown, ChevronUp, Lock } from 'lucide-react';
import AppShell from '@/components/layout/AppShell';

export default function DaftarPaketSoalPage() {
  const params = useParams<{ tryoutId: string }>();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [tryout, setTryout] = useState<any>(null);
  const [activeData, setActiveData] = useState<any>(null);
  const [pakets, setPakets] = useState<any[]>([]);
  const [paketStats, setPaketStats] = useState<{
    attempts: Record<string, number>;
    bestSessionIds: Record<string, string>;
    allSessions: Record<string, { sessionId: string; totalScore: number; attemptNumber: number; finishedAt: any }[]>;
  }>({ attempts: {}, bestSessionIds: {}, allSessions: {} });

  useEffect(() => {
    const auth = getAuthClient();
    const db = getFirestoreClient();
    if (!db) return;

    const fetchData = async (uid: string) => {
      try {
        const tryoutId = params.tryoutId;
        const [tryoutSnap, activeSnap, sessionsSnap] = await Promise.all([
          getDoc(doc(db, 'tryouts', tryoutId)),
          getDoc(doc(db, 'users', uid, 'activeTryouts', tryoutId)),
          getDocs(query(collection(db, 'users', uid, 'tryoutSessions'), where('tryoutId', '==', tryoutId))),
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
              ...(ps.exists() ? ps.data() : { name: `Tryout ${ps.id}` })
            }));
            setPakets(pList);
          }

          // Hitung statistik per paket dari tryoutSessions
          const attemptsMap: Record<string, number> = {};
          const bestSessionsMap: Record<string, string> = {};
          const bestScoresMap: Record<string, number> = {};
          const allSessionsMap: Record<string, { sessionId: string; totalScore: number; attemptNumber: number; finishedAt: any }[]> = {};

          sessionsSnap.forEach((docSnap: any) => {
            const s = docSnap.data();
            if (s.paketId) {
              const status = s.status?.toLowerCase();
              if (status === 'finished' || status === 'scored') {
                attemptsMap[s.paketId] = (attemptsMap[s.paketId] || 0) + 1;

                // Simpan semua sesi per paket
                if (!allSessionsMap[s.paketId]) allSessionsMap[s.paketId] = [];
                allSessionsMap[s.paketId].push({
                  sessionId: s.sessionId,
                  totalScore: s.totalScore || 0,
                  attemptNumber: s.attemptNumber || 1,
                  finishedAt: s.finishedAt,
                });

                const score = s.totalScore || 0;
                if (score >= (bestScoresMap[s.paketId] || -1)) {
                  bestScoresMap[s.paketId] = score;
                  bestSessionsMap[s.paketId] = s.sessionId;
                }
              }
            }
          });

          // Urutkan tiap paket: attempt terbaru di atas
          Object.keys(allSessionsMap).forEach(pid => {
            allSessionsMap[pid].sort((a, b) => b.attemptNumber - a.attemptNumber);
          });

          setPaketStats({
            attempts: attemptsMap,
            bestSessionIds: bestSessionsMap,
            allSessions: allSessionsMap,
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
          Memuat daftar Tryout...
        </div>
      </AppShell>
    );
  }

  if (!tryout || !activeData || pakets.length === 0) {
    return (
      <AppShell>
        <div className="flex flex-col items-center justify-center py-20 text-slate-500 max-w-md mx-auto text-center">
          <Layers className="w-16 h-16 text-slate-300 mb-4" />
          <h2 className="text-xl font-bold text-slate-900 mb-2">Belum Ada Tryout</h2>
          <p className="text-sm">Kamu belum mendapatkan Tryout untuk kategori ini, atau terjadi kesalahan pada data.</p>
          <button onClick={() => router.push('/tryout-saya')} className="mt-6 px-6 py-2 bg-blue-700 text-white rounded-xl font-bold">
            Kembali ke Tryout Saya
          </button>
        </div>
      </AppShell>
    );
  }

  const maxAttempts = tryout.maxAttempts ?? activeData.maxAttempts ?? 1;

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
  
  // Build passing grade list from passingGradeConfig per jenisTest
  const passingGradeItems: { name: string; value: number }[] = [];
  if (tryout.passingGradeConfig && tryout.jenisTests) {
    tryout.jenisTests.forEach((jt: any) => {
      const pgConf = tryout.passingGradeConfig[jt.id];
      if (pgConf?.enabled && pgConf?.showToParticipant) {
        passingGradeItems.push({ name: jt.name, value: pgConf.value || 0 });
      }
    });
  }

  return (
    <AppShell>
      <div className="p-6 md:p-10 max-w-6xl mx-auto">
        <button onClick={() => router.push('/tryout-saya')} className="text-sm text-slate-500 hover:text-slate-900 font-semibold flex items-center gap-2 mb-8 transition-colors">
          <ChevronLeft className="w-4 h-4" /> Kembali ke Tryout Saya
        </button>

        <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-[10px] font-bold uppercase tracking-widest rounded">Tryout</span>
              <span className="px-2 py-0.5 bg-slate-200 text-slate-600 text-[10px] font-bold uppercase tracking-widest rounded">{tryout.categoryName || tryout.category || 'Mandiri'}</span>
            </div>
            <h1 className="text-xl md:text-2xl font-extrabold text-slate-900 tracking-tight leading-snug">
              <span className="inline">{tryout.name}</span>
              {tryout.jenisTests && tryout.jenisTests.length > 0 && (
                <>
                  {' '}
                  <span className="inline-block mt-1.5 sm:mt-0 sm:inline">
                    <span className="hidden sm:inline text-slate-300 font-normal mr-2 sm:mr-3">|</span>
                    <span className="text-lg md:text-2xl font-black bg-gradient-to-r from-blue-700 to-sky-500 bg-clip-text text-transparent drop-shadow-sm">
                      {tryout.jenisTests.map((jt: any) => jt.name).join(', ')}
                    </span>
                  </span>
                </>
              )}
            </h1>
            <p className="text-sm text-slate-500 mt-1">Pilih Tryout di bawah untuk mulai mengerjakan.</p>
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
            const attemptCount = paketStats.attempts[paket.id] || 0;
            const revealedPakets: Record<string, boolean> = activeData?.revealedPakets || {};
            const isRevealedManually = revealedPakets[paket.id] === true;
            // Paket dianggap selesai jika: sudah habis attempt ATAU sudah buka kunci manual
            const isFinished = attemptCount >= maxAttempts || isRevealedManually;
            const bestSessionId = paketStats.bestSessionIds[paket.id] || activeData.bestSessionId;
            const allSessions = paketStats.allSessions[paket.id] || [];
            const shortId = paket.id.substring(0, 6).toUpperCase();

            const destUrl = isFinished
              ? `/tryout-saya/${tryout.id}/result?sessionId=${bestSessionId}`
              : `/tryout-saya/${tryout.id}/intro?paketId=${paket.id}`;

            return (
              <div
                key={paket.id}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden hover:border-blue-300 hover:shadow-md transition-all group"
              >
                {/* ── Baris utama kartu ── */}
                <div className="px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                {/* Info kiri */}
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500 shrink-0 group-hover:bg-blue-100 group-hover:text-blue-700 transition-colors">
                    <Layers className="w-6 h-6" />
                  </div>
                  <div className="min-w-0 flex flex-col justify-center">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-700 transition-colors truncate">
                        {paket.name ? paket.name.replace(/Paket/gi, 'Tryout') : `Tryout ${idx + 1}`}
                      </h3>
                      <span className="shrink-0 text-[8px] font-mono font-bold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded tracking-wider border border-slate-200">
                        #{shortId}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[9px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded uppercase tracking-wider">
                        {attemptCount}/{maxAttempts} Attempt
                      </span>
                      {isFinished && (
                        <span className="text-[9px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded uppercase tracking-wider flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Selesai
                        </span>
                      )}
                      {(() => {
                        const pTotal = paket.totalQuestions ?? totalQuestions;
                        if (pTotal > 0) {
                          return (
                            <span className="text-[9px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded uppercase tracking-wider">
                              {pTotal} Soal
                            </span>
                          );
                        }
                        return null;
                      })()}
                      {passingGradeItems.length > 0 && passingGradeItems.map((pg, i) => (
                        <span key={i} className="text-[9px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded uppercase tracking-wider inline-flex items-center gap-1">
                          <Target className="w-2.5 h-2.5" /> PG {pg.name}: {pg.value}
                        </span>
                      ))}
                    </div>

                    {(() => {
                      let pSubtestList = subtestList;
                      if (paket.subtestCounts) {
                        pSubtestList = [];
                        let colorIndex = 0;
                        tryout.jenisTests.forEach((jt: any) => {
                          if (jt.hasSubtests && jt.subtests) {
                            jt.subtests.forEach((st: any) => {
                              const count = paket.subtestCounts[st.id] || 0;
                              pSubtestList.push({ name: st.name, questionCount: count, colorClass: colorPool[colorIndex % colorPool.length] });
                              colorIndex++;
                            });
                          } else {
                            const count = paket.subtestCounts[jt.id] || 0;
                            pSubtestList.push({ name: jt.name, questionCount: count, colorClass: colorPool[colorIndex % colorPool.length] });
                            colorIndex++;
                          }
                        });
                      }
                      if (pSubtestList.length > 0) {
                        return (
                          <div className="flex flex-wrap items-center gap-1 mt-2">
                            {pSubtestList.map((st, i) => (
                              <span key={i} className={`text-[8.5px] font-bold border px-1.5 py-0.5 rounded uppercase tracking-widest ${st.colorClass}`}>
                                {st.name}: {st.questionCount}
                              </span>
                            ))}
                          </div>
                        );
                      }
                      return null;
                    })()}
                  </div>
                </div>

                {/* Tombol aksi kanan */}
                <div className="shrink-0 mt-2 md:mt-0 ml-16 md:ml-0 flex flex-col items-end gap-1.5">
                  {isFinished ? (
                    <div className="flex flex-col items-end gap-1">
                      <button
                        onClick={() => router.push(destUrl)}
                        className="px-5 py-2 bg-slate-100 group-hover:bg-blue-50 group-hover:text-blue-700 text-slate-700 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2"
                      >
                        <Trophy className="w-4 h-4" /> Hasil Terbaik
                      </button>
                      {isRevealedManually && !( attemptCount >= maxAttempts) && (
                        <span className="text-[9px] text-red-500 font-bold flex items-center gap-1">
                          <Lock className="w-2.5 h-2.5" /> Kunci dibuka — attempt hangus
                        </span>
                      )}
                    </div>
                  ) : (
                    <button
                      onClick={() => router.push(destUrl)}
                      className="px-5 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-sm shadow-blue-700/20"
                    >
                      {attemptCount > 0 ? <RotateCcw className="w-4 h-4" /> : <BookOpen className="w-4 h-4" />}
                      <span className="hidden sm:inline">{attemptCount > 0 ? 'Kerjakan Ulang' : 'Mulai Kerjakan'}</span>
                      <span className="sm:hidden">{attemptCount > 0 ? 'Ulang' : 'Mulai'}</span>
                    </button>
                  )}
                </div>
                </div>{/* end baris utama */}

                {/* ── Riwayat Attempt ── */}
                {allSessions.length > 0 && (
                  <div className="border-t border-slate-100 px-5 py-3 bg-slate-50/70">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                      <History className="w-3 h-3" /> Riwayat Pengerjaan
                    </p>
                    <div className="flex flex-col gap-1.5">
                      {allSessions.map((sess) => {
                        const isBest = sess.sessionId === bestSessionId;
                        const date = sess.finishedAt?.toDate
                          ? sess.finishedAt.toDate().toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
                          : '—';
                        return (
                          <div
                            key={sess.sessionId}
                            className={`flex items-center justify-between gap-3 px-3 py-2 rounded-xl border text-xs ${
                              isBest
                                ? 'bg-emerald-50 border-emerald-200'
                                : 'bg-white border-slate-200'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              {isBest && <Trophy className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
                              <span className={`font-bold ${isBest ? 'text-emerald-700' : 'text-slate-600'}`}>
                                Attempt {sess.attemptNumber}
                              </span>
                              <span className="text-slate-400 truncate">{date}</span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className={`font-black text-sm ${isBest ? 'text-emerald-700' : 'text-slate-700'}`}>
                                {sess.totalScore}
                              </span>
                              <button
                                onClick={() => router.push(`/tryout-saya/${tryout.id}/result?sessionId=${sess.sessionId}`)}
                                className="px-2 py-1 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-blue-700 hover:border-blue-300 transition text-[10px] font-bold flex items-center gap-1"
                              >
                                <CheckCircle2 className="w-3 h-3" /> Hasil
                              </button>
                              <button
                                onClick={() => router.push(`/tryout-saya/${tryout.id}/review?sessionId=${sess.sessionId}`)}
                                className="px-2 py-1 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-blue-700 hover:border-blue-300 transition text-[10px] font-bold flex items-center gap-1"
                              >
                                <FileSearch className="w-3 h-3" /> Bahas
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
