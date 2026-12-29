'use client';

import { useEffect, useState, Suspense, useMemo } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import { getAuthClient } from '@/lib/firebase/firebaseClient';
import { onAuthStateChanged } from 'firebase/auth';
import {
  CheckCircle2, XCircle, MinusCircle, ChevronLeft, ChevronRight,
  BookOpen, FileVideo, FileText, AlertCircle, Lock, Unlock, AlertTriangle
} from 'lucide-react';
import Swal from 'sweetalert2';
import { isSafeHttpsUrl } from '@/lib/payment/mayarRedirect';

const OPTION_LABELS = ['A', 'B', 'C', 'D', 'E', 'F'];
type QuestionStatus = 'correct' | 'wrong' | 'unanswered';

function getCorrectIndex(q: any): number {
  const i = q.options?.findIndex((o: any) => o.isCorrect === true);
  if (i !== undefined && i >= 0) return i;
  if (q.correctIndex !== undefined && q.correctIndex !== null && q.correctIndex >= 0) return q.correctIndex;
  return -1;
}

function getStatus(q: any, userIdx: number | undefined, showKey: boolean): QuestionStatus {
  if (!showKey || userIdx === undefined || userIdx === null) return 'unanswered';
  const ci = getCorrectIndex(q);
  if (ci < 0) return 'wrong';
  return userIdx === ci ? 'correct' : 'wrong';
}

const SCFG = {
  correct:    { label: 'Benar',         bg: 'bg-emerald-50 border-emerald-200', text: 'text-emerald-700', icon: CheckCircle2 },
  wrong:      { label: 'Salah',         bg: 'bg-red-50 border-red-200',         text: 'text-red-700',     icon: XCircle      },
  unanswered: { label: 'Tidak Dijawab', bg: 'bg-slate-50 border-slate-200',     text: 'text-slate-500',   icon: MinusCircle  },
};

function QuestionCard({ question, userAnswerIdx, index, showAnswerKey, attemptNumber, maxAttempts }: {
  question: any; userAnswerIdx: number | undefined; index: number;
  showAnswerKey: boolean; attemptNumber: number; maxAttempts: number;
}) {
  const [showExp, setShowExp] = useState(false);
  const ci = getCorrectIndex(question);
  const status = getStatus(question, userAnswerIdx, showAnswerKey);
  const cfg = SCFG[showAnswerKey ? status : 'unanswered'];
  const StatusIcon = cfg.icon;
  const safeVideoUrl = isSafeHttpsUrl(question.explanationMedia?.video)
    ? question.explanationMedia.video
    : null;
  const safeDocumentUrl = isSafeHttpsUrl(question.explanationMedia?.document)
    ? question.explanationMedia.document
    : null;
  const hasExp = Boolean(
    question.explanation ||
    question.explanationMedia?.image ||
    safeVideoUrl ||
    safeDocumentUrl
  );
  const remaining = maxAttempts - attemptNumber;

  return (
    <div id={`q-${question.id}`} className={`rounded-2xl border-2 overflow-hidden ${showAnswerKey ? cfg.bg : 'bg-white border-slate-200'}`}>
      <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-black text-slate-500">Soal {index + 1}</span>
          {showAnswerKey ? (
            <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${cfg.bg} ${cfg.text} border`}>
              <StatusIcon className="w-3 h-3" />{cfg.label}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-600 border border-amber-200">
              <Lock className="w-3 h-3" /> Kunci Tersembunyi
            </span>
          )}
        </div>
        {showAnswerKey && userAnswerIdx !== undefined && question.options?.[userAnswerIdx]?.score !== undefined && (
          <span className={`text-xs font-black ${cfg.text}`}>+{question.options[userAnswerIdx].score} poin</span>
        )}
      </div>

      <div className="p-5 space-y-4">
        <p className="text-sm font-normal text-slate-800 leading-relaxed whitespace-pre-wrap">{question.text}</p>
        {question.images?.filter(Boolean).map((img: string, i: number) => (
          <img key={i} src={img} alt="" className="max-w-full rounded-xl border border-slate-200 max-h-64 object-contain" />
        ))}

        <div className="space-y-2">
          {question.options?.map((opt: any, i: number) => {
            const isUserPick = userAnswerIdx === i;
            const isCorrectOpt = showAnswerKey && i === ci;
            let optStyle = 'bg-white border-slate-200 text-slate-700';
            let lblStyle = 'bg-slate-100 text-slate-500';
            if (showAnswerKey) {
              if (isCorrectOpt && isUserPick) { optStyle = 'bg-emerald-50 border-emerald-400 text-emerald-800'; lblStyle = 'bg-emerald-500 text-white'; }
              else if (isCorrectOpt) { optStyle = 'bg-emerald-50/60 border-emerald-300 text-emerald-700'; lblStyle = 'bg-emerald-400 text-white'; }
              else if (isUserPick) { optStyle = 'bg-red-50 border-red-400 text-red-800'; lblStyle = 'bg-red-500 text-white'; }
            } else if (isUserPick) { optStyle = 'bg-blue-50 border-blue-300 text-blue-800'; lblStyle = 'bg-blue-500 text-white'; }
            return (
              <div key={i} className={`flex items-start gap-3 px-3 py-2.5 rounded-xl border-2 ${optStyle}`}>
                <span className={`w-6 h-6 rounded-lg text-xs font-black flex items-center justify-center shrink-0 mt-0.5 ${lblStyle}`}>{OPTION_LABELS[i]}</span>
                <div className="flex-1 min-w-0">
                  {opt.text && <p className="text-sm">{opt.text}</p>}
                  {(opt.imageUrl || opt.image) && <img src={opt.imageUrl || opt.image} alt="" className="mt-1.5 max-h-32 object-contain rounded-lg" />}
                </div>
                <div className="shrink-0 flex items-center gap-1">
                  {isUserPick && <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-black/10">Pilihan kamu</span>}
                  {showAnswerKey && isCorrectOpt && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                  {showAnswerKey && isUserPick && !isCorrectOpt && <XCircle className="w-4 h-4 text-red-500" />}
                </div>
              </div>
            );
          })}
        </div>

        {showAnswerKey ? (
          <div className="flex flex-wrap gap-3 text-xs text-slate-500 pt-1 border-t border-slate-200/60">
            <span>Jawaban kamu: <strong className={status === 'correct' ? 'text-emerald-600' : 'text-red-600'}>{userAnswerIdx !== undefined ? OPTION_LABELS[userAnswerIdx] : '—'}</strong></span>
            <span>Jawaban benar: <strong className="text-emerald-600">{ci >= 0 ? OPTION_LABELS[ci] : '—'}</strong></span>
          </div>
        ) : (
          <div className="flex items-start gap-2.5 p-3 bg-amber-50 border border-amber-200 rounded-xl">
            <Lock className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <p className="text-xs text-amber-800">
              <strong>Kunci jawaban tersembunyi.</strong>{' '}
              {remaining > 0 ? `Masih ada ${remaining} percobaan lagi — selesaikan percobaan tersisa atau buka kunci untuk melihat jawaban & pembahasan.` : 'Kunci jawaban dan pembahasan tampil setelah percobaan terakhir.'}
            </p>
          </div>
        )}

        {hasExp && (
          <button onClick={() => setShowExp(v => !v)} className="flex items-center gap-2 text-xs font-bold text-blue-700 hover:text-blue-900 transition">
            <BookOpen className="w-4 h-4" />
            {showExp ? 'Sembunyikan Pembahasan' : 'Lihat Pembahasan'}
            <ChevronRight className={`w-3.5 h-3.5 transition-transform ${showExp ? 'rotate-90' : ''}`} />
          </button>
        )}
        {showExp && hasExp && (
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl space-y-3">
            <p className="text-[10px] font-black text-blue-500 uppercase tracking-widest">📖 Pembahasan</p>
            {question.explanation && <p className="text-sm text-blue-900 leading-relaxed whitespace-pre-wrap">{question.explanation}</p>}
            {question.explanationMedia?.image && <img src={question.explanationMedia.image} alt="" className="max-w-full rounded-xl max-h-64 object-contain" />}
            {safeVideoUrl && <a href={safeVideoUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-blue-700 underline"><FileVideo className="w-4 h-4 shrink-0" />Tonton Video Pembahasan</a>}
            {safeDocumentUrl && <a href={safeDocumentUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-blue-700 underline"><FileText className="w-4 h-4 shrink-0" />Buka Dokumen Pembahasan</a>}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Modal Konfirmasi Unlock ───────────────────────────────────────────────────
function UnlockConfirmModal({ remainingAttempts, onConfirm, onCancel, loading }: {
  remainingAttempts: number; onConfirm: () => void; onCancel: () => void; loading: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full p-6 animate-in zoom-in-95 duration-200">
        <div className="w-14 h-14 bg-red-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <AlertTriangle className="w-7 h-7 text-red-600" />
        </div>
        <h2 className="text-lg font-black text-slate-900 text-center mb-2">Buka Kunci Jawaban?</h2>
        <p className="text-sm text-slate-600 text-center leading-relaxed mb-6">
          Jika kamu membuka kunci jawaban sekarang,{' '}
          <strong className="text-red-600">{remainingAttempts} percobaan tersisa</strong>{' '}
          untuk paket ini akan <strong className="text-red-600">hangus</strong> dan tidak bisa digunakan lagi.
        </p>
        <div className="flex gap-3">
          <button onClick={onCancel} disabled={loading} className="flex-1 py-3 rounded-2xl border border-slate-200 text-slate-700 font-bold text-sm hover:bg-slate-50 transition disabled:opacity-50">
            Batal
          </button>
          <button onClick={onConfirm} disabled={loading} className="flex-[2] py-3 rounded-2xl bg-red-600 text-white font-black text-sm hover:bg-red-700 transition disabled:opacity-50 flex items-center justify-center gap-2">
            {loading ? <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" /> : <Unlock className="w-4 h-4" />}
            Ya, Buka Sekarang
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Konten Utama ─────────────────────────────────────────────────────────────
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
  const [revealedPakets, setRevealedPakets] = useState<Record<string, boolean>>({});
  const [showModal, setShowModal] = useState(false);
  const [unlocking, setUnlocking] = useState(false);

  useEffect(() => {
    const auth = getAuthClient();
    if (!auth) { router.push('/login'); return; }
    if (!sessionId) { setError('Session ID tidak ditemukan.'); setLoading(false); return; }

    let isCancelled = false;

    const fetchAll = async () => {
      try {
        const firebaseUser = auth.currentUser;
        if (!firebaseUser) {
          router.push('/login');
          return;
        }
        const idToken = await firebaseUser.getIdToken();
        const res = await fetch('/api/exam/review', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          credentials: 'include',
          body: JSON.stringify({
            tryoutId: params.tryoutId,
            sessionId,
            action: 'get',
          }),
        });
        const payload = await res.json();
        if (isCancelled) return;

        if (!res.ok) {
          setError(payload?.error || 'Gagal memuat pembahasan.');
          return;
        }

        setSessionData(payload.sessionData);
        setTryoutData(payload.tryoutData);
        setRevealedPakets(payload.revealedPakets || {});
        setQuestions(payload.questions || []);
      } catch (err: any) {
        if (!isCancelled) {
          setError('Gagal memuat: ' + err.message);
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    const unsub = onAuthStateChanged(auth, user => {
      if (user) fetchAll();
      else router.push('/login');
    });

    return () => {
      isCancelled = true;
      unsub();
    };
  }, [params.tryoutId, sessionId, router]);

  const attemptNumber: number = sessionData?.attemptNumber ?? 1;
  const maxAttempts: number = tryoutData?.maxAttempts ?? sessionData?.maxAttempts ?? 1;
  const paketId: string = sessionData?.paketId ?? '';
  const isLastAttempt = attemptNumber >= maxAttempts;
  const isRevealedManually = revealedPakets[paketId] === true;
  const showAnswerKey = isLastAttempt || isRevealedManually;
  const remainingAttempts = maxAttempts - attemptNumber;

  const handleUnlock = async () => {
    if (!paketId || !sessionId) return;
    setUnlocking(true);
    try {
      const auth = getAuthClient();
      const firebaseUser = auth?.currentUser;
      if (!firebaseUser) {
        router.push('/login');
        return;
      }

      const idToken = await firebaseUser.getIdToken();
      const res = await fetch('/api/exam/review', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        credentials: 'include',
        body: JSON.stringify({
          tryoutId: params.tryoutId,
          sessionId,
          action: 'unlock',
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error || 'Gagal membuka kunci.');
      }

      setRevealedPakets(payload.revealedPakets || { ...revealedPakets, [paketId]: true });
      setQuestions(payload.questions || []);
      setShowModal(false);
    } catch (err: any) {
      await Swal.fire({
        icon: 'error',
        title: 'Gagal Membuka Kunci',
        text: err?.message || 'Terjadi kesalahan saat membuka kunci jawaban.',
        confirmButtonColor: '#1d4ed8',
      });
    } finally {
      setUnlocking(false);
    }
  };

  const subtestList = useMemo(() => {
    const list: { id: string; name: string }[] = [];
    if (!tryoutData?.jenisTests) return list;
    tryoutData.jenisTests.forEach((jt: any) => {
      if (jt.hasSubtests && jt.subtests) jt.subtests.forEach((st: any) => list.push({ id: st.id, name: st.name }));
      else list.push({ id: jt.id, name: jt.name });
    });
    return list;
  }, [tryoutData]);

  const filteredQuestions = useMemo(() =>
    activeSubtestId === 'all' ? questions : questions.filter(q => q.subtestId === activeSubtestId || q.jenisTestId === activeSubtestId),
  [questions, activeSubtestId]);

  const stats = useMemo(() => {
    if (!sessionData?.answers || !showAnswerKey) return { correct: 0, wrong: 0, unanswered: questions.length };
    let correct = 0, wrong = 0, unanswered = 0;
    questions.forEach(q => {
      const s = getStatus(q, sessionData.answers[q.id], true);
      if (s === 'correct') correct++;
      else if (s === 'wrong') wrong++;
      else unanswered++;
    });
    return { correct, wrong, unanswered };
  }, [questions, sessionData, showAnswerKey]);

  if (loading) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50">
      <div className="w-12 h-12 border-4 border-blue-700 border-t-transparent rounded-full animate-spin mb-4" />
      <p className="text-slate-600 font-medium">Memuat Pembahasan...</p>
    </div>
  );

  if (error) return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
      <div className="bg-red-50 text-red-600 p-6 rounded-2xl max-w-md text-center border border-red-100">
        <AlertCircle className="w-10 h-10 mx-auto mb-3" />
        <h2 className="text-lg font-bold mb-2">Gagal Memuat</h2>
        <p className="text-sm">{error}</p>
        <button onClick={() => router.back()} className="mt-5 px-6 py-2 bg-red-600 text-white rounded-xl font-bold text-sm">Kembali</button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      {showModal && (
        <UnlockConfirmModal
          remainingAttempts={remainingAttempts}
          onConfirm={handleUnlock}
          onCancel={() => setShowModal(false)}
          loading={unlocking}
        />
      )}

      {/* Header */}
      <div className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <button onClick={() => router.push(`/tryout-saya/${params.tryoutId}/result?sessionId=${sessionId}`)}
            className="flex items-center gap-1.5 text-slate-500 hover:text-slate-900 font-semibold text-sm shrink-0">
            <ChevronLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Kembali ke Hasil</span>
          </button>
          <div className="text-center min-w-0">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest truncate">Pembahasan Soal</p>
            <p className="text-sm font-extrabold text-slate-900 truncate">{tryoutData?.name || 'Tryout'}</p>
          </div>
          <span className={`shrink-0 text-[10px] font-black px-2.5 py-1 rounded-full border ${
            showAnswerKey ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-amber-50 border-amber-200 text-amber-700'
          }`}>
            Attempt {attemptNumber}/{maxAttempts}
          </span>
        </div>

        {subtestList.length > 1 && (
          <div className="max-w-4xl mx-auto px-4 pb-2 flex gap-2 overflow-x-auto no-scrollbar">
            <button onClick={() => setActiveSubtestId('all')}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold ${activeSubtestId === 'all' ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-500'}`}>
              Semua ({questions.length})
            </button>
            {subtestList.map(st => (
              <button key={st.id} onClick={() => setActiveSubtestId(st.id)}
                className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold ${activeSubtestId === st.id ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-500'}`}>
                {st.name} ({questions.filter(q => q.subtestId === st.id || q.jenisTestId === st.id).length})
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Banner info */}
      {!showAnswerKey && (
        <div className="max-w-4xl mx-auto px-4 pt-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 p-4 bg-amber-50 border border-amber-200 rounded-2xl">
            <div className="flex items-start gap-3 min-w-0">
              <Lock className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-amber-800">Kunci jawaban &amp; pembahasan dikunci</p>
                <p className="text-xs text-amber-700 mt-0.5">
                  Kamu masih punya <strong>{remainingAttempts} percobaan</strong> tersisa. Selesaikan percobaan tersisa atau buka kunci untuk melihat jawaban &amp; pembahasan.
                  Kunci akan otomatis terbuka di percobaan ke-{maxAttempts}.
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowModal(true)}
              className="w-full sm:w-auto shrink-0 flex items-center justify-center gap-1.5 px-3 py-2 bg-white border border-amber-300 text-amber-700 hover:bg-amber-100 rounded-xl text-xs font-bold transition"
            >
              <Unlock className="w-3.5 h-3.5" /> Buka Sekarang
            </button>
          </div>
        </div>
      )}

      {/* Statistik (hanya jika kunci tampil) */}
      {showAnswerKey && (
        <div className="max-w-4xl mx-auto px-4 pt-5 pb-2">
          {isRevealedManually && !isLastAttempt && (
            <div className="mb-3 flex items-center gap-2 p-3 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-600">
              <Unlock className="w-4 h-4 shrink-0" />
              Kunci jawaban dibuka manual — percobaan tersisa telah hangus.
            </div>
          )}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Benar', value: stats.correct, bg: 'bg-emerald-50 border-emerald-200', text: 'text-emerald-700', icon: <CheckCircle2 className="w-4 h-4" /> },
              { label: 'Salah', value: stats.wrong, bg: 'bg-red-50 border-red-200', text: 'text-red-700', icon: <XCircle className="w-4 h-4" /> },
              { label: 'Tidak Dijawab', value: stats.unanswered, bg: 'bg-slate-50 border-slate-200', text: 'text-slate-500', icon: <MinusCircle className="w-4 h-4" /> },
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

      {/* Daftar Soal */}
      <div className="max-w-4xl mx-auto px-4 py-4 space-y-4 pb-20">
        {filteredQuestions.map((q, idx) => (
          <QuestionCard
            key={q.id}
            question={q}
            userAnswerIdx={sessionData?.answers?.[q.id]}
            index={activeSubtestId === 'all' ? questions.indexOf(q) : idx}
            showAnswerKey={showAnswerKey}
            attemptNumber={attemptNumber}
            maxAttempts={maxAttempts}
          />
        ))}
      </div>

      {/* Footer */}
      <div className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-sm border-t border-slate-200 px-4 py-3 flex justify-between max-w-4xl mx-auto gap-3">
        <button onClick={() => router.push(`/tryout-saya/${params.tryoutId}/result?sessionId=${sessionId}`)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-sm hover:bg-slate-50 transition">
          <ChevronLeft className="w-4 h-4" /> Kembali
        </button>
        <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 text-white font-bold text-sm hover:bg-blue-800 transition shadow-sm">
          Ke Atas <ChevronRight className="w-4 h-4 -rotate-90" />
        </button>
      </div>
    </div>
  );
}

export default function ReviewPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-slate-50"><div className="w-12 h-12 border-4 border-blue-700 border-t-transparent rounded-full animate-spin" /></div>}>
      <ReviewContent />
    </Suspense>
  );
}
