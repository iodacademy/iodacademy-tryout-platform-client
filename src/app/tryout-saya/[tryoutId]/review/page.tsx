'use client';

import { useEffect, useState, Suspense, useMemo } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import { getAuthClient, getFirestoreClient } from '@/lib/firebase/firebaseClient';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, getDocs, collection, query, orderBy } from 'firebase/firestore';
import { getSessionUser } from '@/lib/auth/sessionClient';
import {
  CheckCircle2, XCircle, MinusCircle, ChevronLeft, ChevronRight,
  BookOpen, FileVideo, FileText, AlertCircle, Lock
} from 'lucide-react';

// ─── Helpers ─────────────────────────────────────────────────────────────────
const OPTION_LABELS = ['A', 'B', 'C', 'D', 'E', 'F'];

type QuestionStatus = 'correct' | 'wrong' | 'unanswered';

function getCorrectIndex(question: any): number {
  const fromIsCorrect = question.options?.findIndex((o: any) => o.isCorrect === true);
  if (fromIsCorrect !== undefined && fromIsCorrect >= 0) return fromIsCorrect;
  if (question.correctIndex !== undefined && question.correctIndex !== null && question.correctIndex >= 0) {
    return question.correctIndex;
  }
  return -1;
}

function getStatus(question: any, userAnswerIdx: number | undefined, showAnswerKey: boolean): QuestionStatus {
  if (!showAnswerKey) return 'unanswered';
  if (userAnswerIdx === undefined || userAnswerIdx === null) return 'unanswered';
  const correctIdx = getCorrectIndex(question);
  if (correctIdx < 0) return 'wrong';
  return userAnswerIdx === correctIdx ? 'correct' : 'wrong';
}

const STATUS_CFG = {
  correct:    { label: 'Benar',         bg: 'bg-emerald-50 border-emerald-200', text: 'text-emerald-700', icon: CheckCircle2 },
  wrong:      { label: 'Salah',         bg: 'bg-red-50 border-red-200',         text: 'text-red-700',     icon: XCircle      },
  unanswered: { label: 'Tidak Dijawab', bg: 'bg-slate-50 border-slate-200',     text: 'text-slate-500',   icon: MinusCircle  },
};

// ─── Komponen Soal ────────────────────────────────────────────────────────────
function QuestionCard({
  question,
  userAnswerIdx,
  index,
  showAnswerKey,
  attemptNumber,
  maxAttempts,
}: {
  question: any;
  userAnswerIdx: number | undefined;
  index: number;
  showAnswerKey: boolean;
  attemptNumber: number;
  maxAttempts: number;
}) {
  const [showExplanation, setShowExplanation] = useState(false);
  const correctIdx = getCorrectIndex(question);
  const status = getStatus(question, userAnswerIdx, showAnswerKey);
  const cfg = STATUS_CFG[showAnswerKey ? status : 'unanswered'];
  const StatusIcon = cfg.icon;
  const hasExplanation = question.explanation || question.explanationMedia?.image ||
    question.explanationMedia?.video || question.explanationMedia?.document;
  const remainingAttempts = maxAttempts - attemptNumber;

  return (
    <div
      id={`q-${question.id}`}
      className={`rounded-2xl border-2 overflow-hidden ${showAnswerKey ? cfg.bg : 'bg-white border-slate-200'}`}
    >
      {/* Header kartu */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-black text-slate-500">Soal {index + 1}</span>
          {showAnswerKey ? (
            <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${cfg.bg} ${cfg.text} border`}>
              <StatusIcon className="w-3 h-3" />
              {cfg.label}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-600 border border-amber-200">
              <Lock className="w-3 h-3" /> Kunci Tersembunyi
            </span>
          )}
        </div>
        {showAnswerKey && userAnswerIdx !== undefined && question.options?.[userAnswerIdx]?.score !== undefined && (
          <span className={`text-xs font-black ${cfg.text}`}>
            +{question.options[userAnswerIdx].score} poin
          </span>
        )}
      </div>

      <div className="p-5 space-y-4">
        {/* Teks Soal */}
        <p className="text-sm font-normal text-slate-800 leading-relaxed whitespace-pre-wrap">
          {question.text}
        </p>

        {/* Gambar Soal */}
        {question.images?.filter(Boolean).map((img: string, i: number) => (
          <img key={i} src={img} alt={`Gambar soal ${index + 1}`} className="max-w-full rounded-xl border border-slate-200 max-h-64 object-contain" />
        ))}

        {/* Pilihan Jawaban */}
        <div className="space-y-2">
          {question.options?.map((opt: any, i: number) => {
            const isUserPick = userAnswerIdx === i;
            const isCorrectOpt = showAnswerKey && i === correctIdx;

            let optStyle = 'bg-white border-slate-200 text-slate-700';
            let labelStyle = 'bg-slate-100 text-slate-500';

            if (showAnswerKey) {
              if (isCorrectOpt && isUserPick) {
                optStyle = 'bg-emerald-50 border-emerald-400 text-emerald-800';
                labelStyle = 'bg-emerald-500 text-white';
              } else if (isCorrectOpt && !isUserPick) {
                optStyle = 'bg-emerald-50/60 border-emerald-300 text-emerald-700';
                labelStyle = 'bg-emerald-400 text-white';
              } else if (isUserPick && !isCorrectOpt) {
                optStyle = 'bg-red-50 border-red-400 text-red-800';
                labelStyle = 'bg-red-500 text-white';
              }
            } else if (isUserPick) {
              // Tanpa kunci: hanya tandai pilihan user dengan biru netral
              optStyle = 'bg-blue-50 border-blue-300 text-blue-800';
              labelStyle = 'bg-blue-500 text-white';
            }

            return (
              <div key={i} className={`flex items-start gap-3 px-3 py-2.5 rounded-xl border-2 transition-all ${optStyle}`}>
                <span className={`w-6 h-6 rounded-lg text-xs font-black flex items-center justify-center shrink-0 mt-0.5 ${labelStyle}`}>
                  {OPTION_LABELS[i]}
                </span>
                <div className="flex-1 min-w-0">
                  {opt.text && <p className="text-sm font-normal leading-relaxed">{opt.text}</p>}
                  {(opt.imageUrl || opt.image) && (
                    <img src={opt.imageUrl || opt.image} alt={`Opsi ${OPTION_LABELS[i]}`} className="mt-1.5 max-h-32 object-contain rounded-lg border border-slate-200" />
                  )}
                </div>
                <div className="shrink-0 flex items-center gap-1">
                  {isUserPick && (
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-black/10 text-current">Pilihan kamu</span>
                  )}
                  {showAnswerKey && isCorrectOpt && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                  {showAnswerKey && isUserPick && !isCorrectOpt && <XCircle className="w-4 h-4 text-red-500" />}
                </div>
              </div>
            );
          })}
        </div>

        {/* Ringkasan jawaban ATAU banner kunci tersembunyi */}
        {showAnswerKey ? (
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pt-1 border-t border-slate-200/60">
            <span>
              Jawaban kamu:{' '}
              <strong className={status === 'correct' ? 'text-emerald-600' : status === 'wrong' ? 'text-red-600' : 'text-slate-400'}>
                {userAnswerIdx !== undefined ? OPTION_LABELS[userAnswerIdx] : '—'}
              </strong>
            </span>
            <span>
              Jawaban benar:{' '}
              <strong className="text-emerald-600">
                {correctIdx >= 0 ? OPTION_LABELS[correctIdx] : '—'}
              </strong>
            </span>
          </div>
        ) : (
          <div className="flex items-start gap-2.5 p-3 bg-amber-50 border border-amber-200 rounded-xl">
            <Lock className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-800 leading-relaxed">
              <strong>Kunci jawaban tersembunyi.</strong>{' '}
              {remainingAttempts > 0
                ? `Kamu masih punya ${remainingAttempts} percobaan lagi. Pelajari pembahasannya, lalu coba kerjakan ulang!`
                : 'Kunci jawaban akan tampil setelah percobaan terakhir kamu.'}
            </div>
          </div>
        )}

        {/* Tombol Pembahasan — selalu tampil di semua attempt */}
        {hasExplanation && (
          <button
            onClick={() => setShowExplanation(v => !v)}
            className="flex items-center gap-2 text-xs font-bold text-blue-700 hover:text-blue-900 transition-colors"
          >
            <BookOpen className="w-4 h-4" />
            {showExplanation ? 'Sembunyikan Pembahasan' : 'Lihat Pembahasan'}
            <ChevronRight className={`w-3.5 h-3.5 transition-transform ${showExplanation ? 'rotate-90' : ''}`} />
          </button>
        )}

        {showExplanation && hasExplanation && (
          <div className="mt-2 p-4 bg-blue-50 border border-blue-200 rounded-xl space-y-3">
            <p className="text-[10px] font-black text-blue-500 uppercase tracking-widest">📖 Pembahasan</p>
            {question.explanation && (
              <p className="text-sm text-blue-900 leading-relaxed whitespace-pre-wrap">{question.explanation}</p>
            )}
            {question.explanationMedia?.image && (
              <img src={question.explanationMedia.image} alt="Gambar pembahasan" className="max-w-full rounded-xl border border-blue-200 max-h-64 object-contain" />
            )}
            {question.explanationMedia?.video && (
              <div className="flex items-center gap-2">
                <FileVideo className="w-4 h-4 text-blue-500 shrink-0" />
                <a href={question.explanationMedia.video} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-700 font-semibold underline">
                  Tonton Video Pembahasan
                </a>
              </div>
            )}
            {question.explanationMedia?.document && (
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-blue-500 shrink-0" />
                <a href={question.explanationMedia.document} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-700 font-semibold underline">
                  Buka Dokumen Pembahasan
                </a>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Konten Utama ─────────────────────────────────────────────────────────────
function ReviewContent() {
  const params = useParams<{ tryoutId: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const sessionId = searchParams.get('sessionId');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sessionData, setSessionData] = useState<any>(null);
  const [tryoutData, setTryoutData] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [activeSubtestId, setActiveSubtestId] = useState<string>('all');

  useEffect(() => {
    const db = getFirestoreClient();
    const auth = getAuthClient();
    if (!db) { setError('Sistem bermasalah.'); setLoading(false); return; }
    if (!sessionId) { setError('Session ID tidak ditemukan.'); setLoading(false); return; }

    const fetchAll = async (uid: string) => {
      try {
        const sessionSnap = await getDoc(doc(db, 'users', uid, 'tryoutSessions', sessionId));
        if (!sessionSnap.exists()) { setError('Data sesi ujian tidak ditemukan.'); setLoading(false); return; }
        const session = sessionSnap.data();
        setSessionData(session);

        const tryoutId = params.tryoutId;
        const paketId = session.paketId;

        const [tryoutSnap, questionsSnap] = await Promise.all([
          getDoc(doc(db, 'tryouts', tryoutId)),
          getDocs(query(
            collection(db, 'tryouts', tryoutId, 'pakets', paketId, 'questions'),
            orderBy('orderIndex', 'asc')
          )),
        ]);

        if (tryoutSnap.exists()) setTryoutData({ id: tryoutSnap.id, ...tryoutSnap.data() });

        const qList = questionsSnap.docs.map(d => ({ id: d.id, ...d.data() }));
        setQuestions(qList);
      } catch (err: any) {
        setError('Gagal memuat pembahasan: ' + err.message);
      } finally {
        setLoading(false);
      }
    };

    if (auth) {
      const unsub = onAuthStateChanged(auth, user => {
        if (user) fetchAll(user.uid);
        else { const local = getSessionUser(); if (local) fetchAll(local.uid); else router.push('/login'); }
      });
      return () => unsub();
    } else {
      const local = getSessionUser();
      if (local) fetchAll(local.uid);
      else router.push('/login');
    }
  }, [params.tryoutId, sessionId, router]);

  // Kunci jawaban hanya tampil di attempt terakhir
  const attemptNumber: number = sessionData?.attemptNumber ?? 1;
  const maxAttempts: number = tryoutData?.maxAttempts ?? sessionData?.maxAttempts ?? 1;
  const isLastAttempt = attemptNumber >= maxAttempts;

  // Subtes dari jenisTests
  const subtestList = useMemo(() => {
    const list: { id: string; name: string }[] = [];
    if (!tryoutData?.jenisTests) return list;
    tryoutData.jenisTests.forEach((jt: any) => {
      if (jt.hasSubtests && jt.subtests) {
        jt.subtests.forEach((st: any) => list.push({ id: st.id, name: st.name }));
      } else {
        list.push({ id: jt.id, name: jt.name });
      }
    });
    return list;
  }, [tryoutData]);

  // Filter soal
  const filteredQuestions = useMemo(() => {
    if (activeSubtestId === 'all') return questions;
    return questions.filter(q => q.subtestId === activeSubtestId || q.jenisTestId === activeSubtestId);
  }, [questions, activeSubtestId]);

  // Statistik — hanya valid jika kunci tampil (last attempt)
  const stats = useMemo(() => {
    if (!sessionData?.answers || !isLastAttempt) {
      return { correct: 0, wrong: 0, unanswered: questions.length };
    }
    let correct = 0, wrong = 0, unanswered = 0;
    questions.forEach(q => {
      const answerIdx = sessionData.answers[q.id];
      const s = getStatus(q, answerIdx, true);
      if (s === 'correct') correct++;
      else if (s === 'wrong') wrong++;
      else unanswered++;
    });
    return { correct, wrong, unanswered };
  }, [questions, sessionData, isLastAttempt]);

  if (loading) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50">
      <div className="w-12 h-12 border-4 border-blue-700 border-t-transparent rounded-full animate-spin mb-4" />
      <p className="text-slate-600 font-medium">Memuat Pembahasan...</p>
    </div>
  );

  if (error) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-6">
      <div className="bg-red-50 text-red-600 p-6 rounded-2xl max-w-md text-center border border-red-100">
        <AlertCircle className="w-10 h-10 mx-auto mb-3" />
        <h2 className="text-lg font-bold mb-2">Gagal Memuat</h2>
        <p className="text-sm">{error}</p>
        <button onClick={() => router.back()} className="mt-5 px-6 py-2 bg-red-600 text-white rounded-xl font-bold text-sm">Kembali</button>
      </div>
    </div>
  );

  const tryoutName = tryoutData?.name || 'Tryout';

  return (
    <div className="min-h-screen bg-slate-50">
      {/* ── Sticky Header ── */}
      <div className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <button
            onClick={() => router.push(`/tryout-saya/${params.tryoutId}/result?sessionId=${sessionId}`)}
            className="flex items-center gap-1.5 text-slate-500 hover:text-slate-900 font-semibold text-sm transition-colors shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Kembali ke Hasil</span>
          </button>

          <div className="text-center min-w-0">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest truncate">Pembahasan Soal</p>
            <p className="text-sm font-extrabold text-slate-900 truncate">{tryoutName}</p>
          </div>

          {/* Badge attempt */}
          <div className="shrink-0">
            <span className={`text-[10px] font-black px-2.5 py-1 rounded-full border ${
              isLastAttempt
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-amber-50 border-amber-200 text-amber-700'
            }`}>
              Attempt {attemptNumber}/{maxAttempts}
            </span>
          </div>
        </div>

        {/* Subtes tabs */}
        {subtestList.length > 1 && (
          <div className="max-w-4xl mx-auto px-4 pb-2 flex gap-2 overflow-x-auto no-scrollbar">
            <button
              onClick={() => setActiveSubtestId('all')}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold transition-all ${activeSubtestId === 'all' ? 'bg-blue-700 text-white shadow-sm' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
            >
              Semua ({questions.length})
            </button>
            {subtestList.map(st => {
              const count = questions.filter(q => q.subtestId === st.id || q.jenisTestId === st.id).length;
              return (
                <button
                  key={st.id}
                  onClick={() => setActiveSubtestId(st.id)}
                  className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold transition-all ${activeSubtestId === st.id ? 'bg-blue-700 text-white shadow-sm' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
                >
                  {st.name} ({count})
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Banner info kunci tersembunyi (jika bukan last attempt) ── */}
      {!isLastAttempt && (
        <div className="max-w-4xl mx-auto px-4 pt-4">
          <div className="flex items-center gap-3 p-4 bg-amber-50 border border-amber-200 rounded-2xl">
            <Lock className="w-5 h-5 text-amber-500 shrink-0" />
            <div>
              <p className="text-sm font-bold text-amber-800">Ini bukan percobaan terakhir kamu</p>
              <p className="text-xs text-amber-700 mt-0.5">
                Kunci jawaban dikunci agar kamu bisa belajar lebih dulu. Kunci akan terbuka di percobaan ke-{maxAttempts}.
                Kamu masih punya <strong>{maxAttempts - attemptNumber} percobaan</strong> tersisa — manfaatkan pembahasannya!
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── Ringkasan Statistik (hanya jika kunci tampil) ── */}
      {isLastAttempt && (
        <div className="max-w-4xl mx-auto px-4 pt-5 pb-2">
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Benar',         value: stats.correct,    bg: 'bg-emerald-50 border-emerald-200', text: 'text-emerald-700', icon: <CheckCircle2 className="w-4 h-4" /> },
              { label: 'Salah',         value: stats.wrong,      bg: 'bg-red-50 border-red-200',         text: 'text-red-700',     icon: <XCircle className="w-4 h-4" /> },
              { label: 'Tidak Dijawab', value: stats.unanswered, bg: 'bg-slate-50 border-slate-200',     text: 'text-slate-500',   icon: <MinusCircle className="w-4 h-4" /> },
            ].map(s => (
              <div key={s.label} className={`border rounded-2xl p-4 text-center ${s.bg}`}>
                <div className={`flex justify-center mb-1 ${s.text}`}>{s.icon}</div>
                <p className={`text-2xl font-black leading-none ${s.text}`}>{s.value}</p>
                <p className={`text-[10px] font-bold uppercase tracking-widest mt-1 ${s.text} opacity-70`}>{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Daftar Soal ── */}
      <div className="max-w-4xl mx-auto px-4 py-4 space-y-4 pb-20">
        {filteredQuestions.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            <BookOpen className="w-12 h-12 mx-auto mb-3 text-slate-300" />
            <p className="font-semibold">Tidak ada soal untuk subtes ini.</p>
          </div>
        ) : filteredQuestions.map((q, idx) => (
          <QuestionCard
            key={q.id}
            question={q}
            userAnswerIdx={sessionData?.answers?.[q.id]}
            index={activeSubtestId === 'all' ? questions.indexOf(q) : idx}
            showAnswerKey={isLastAttempt}
            attemptNumber={attemptNumber}
            maxAttempts={maxAttempts}
          />
        ))}
      </div>

      {/* ── Footer ── */}
      <div className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-sm border-t border-slate-200 px-4 py-3 flex items-center justify-between max-w-4xl mx-auto gap-3">
        <button
          onClick={() => router.push(`/tryout-saya/${params.tryoutId}/result?sessionId=${sessionId}`)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-sm hover:bg-slate-50 transition"
        >
          <ChevronLeft className="w-4 h-4" />
          Kembali
        </button>
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 text-white font-bold text-sm hover:bg-blue-800 transition shadow-sm shadow-blue-700/20"
        >
          Ke Atas
          <ChevronRight className="w-4 h-4 -rotate-90" />
        </button>
      </div>
    </div>
  );
}

export default function ReviewPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-12 h-12 border-4 border-blue-700 border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <ReviewContent />
    </Suspense>
  );
}
