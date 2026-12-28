'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import ExamEngine from '@/components/exam/ExamEngine';
import { useExamStore } from '@/store/examStore';
import { getAuthClient } from '@/lib/firebase/firebaseClient';
import { onAuthStateChanged } from 'firebase/auth';
import Swal from 'sweetalert2';

export default function TryoutExamPage() {
  const params = useParams<{ tryoutId: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const paketIdFromUrl = searchParams.get('paketId');
  const setPhase = useExamStore((state) => state.setPhase);
  const initializeExam = useExamStore((state) => state.initializeExam);
  const resetExam = useExamStore((state) => state.resetExam);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [examData, setExamData] = useState<{ tryout: any; user: any; uid: string } | null>(null);
  const submittingRef = useRef(false);

  useEffect(() => {
    setPhase('exam');

    const auth = getAuthClient();
    if (!auth) {
      router.push('/login');
      return;
    }

    let isCancelled = false;
    let hasInitialized = false;

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (isCancelled) return;

      if (!firebaseUser) {
        router.push('/login');
        return;
      }

      if (hasInitialized) return;
      hasInitialized = true;

      try {
        const idToken = await firebaseUser.getIdToken();
        const res = await fetch('/api/exam/start', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          credentials: 'include',
          body: JSON.stringify({
            tryoutId: params.tryoutId,
            paketId: paketIdFromUrl || undefined,
          }),
        });

        const payload = await res.json();
        if (isCancelled) return;

        if (!res.ok) {
          setError(payload?.error || 'Gagal memulai ujian.');
          setLoading(false);
          return;
        }

        const startingSubtestId = payload.subtests?.[0]?.id;
        initializeExam(
          payload.questions || [],
          payload.subtests || [],
          payload.durationSeconds || 6000,
          payload.sessionId,
          startingSubtestId
        );
        setPhase('exam');
        setExamData({
          tryout: payload.tryout,
          uid: payload.uid,
          user: payload.user,
        });
        setLoading(false);
      } catch (err: any) {
        if (isCancelled) return;
        console.error(err);
        setError('Gagal memuat: ' + (err?.message || 'Koneksi bermasalah'));
        setLoading(false);
      }
    });

    return () => {
      isCancelled = true;
      unsubscribe();
    };
  }, [params.tryoutId, paketIdFromUrl, initializeExam, setPhase, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-slate-600 font-medium">Menyiapkan Ujian...</p>
      </div>
    );
  }

  if (error || !examData) {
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

  return (
    <ExamEngine
      uid={examData.uid}
      tryout={examData.tryout}
      user={examData.user}
      onSubmit={async () => {
        if (submittingRef.current) return;

        const state = useExamStore.getState();
        const { answers, sessionId } = state;

        if (!sessionId || !examData.uid) {
          Swal.fire('Gagal', 'Sesi tidak valid.', 'error');
          return;
        }

        const auth = getAuthClient();
        const firebaseUser = auth?.currentUser;
        if (!firebaseUser) {
          Swal.fire('Sesi Berakhir', 'Silakan login kembali.', 'error');
          router.push('/login');
          return;
        }

        submittingRef.current = true;
        try {
          const idToken = await firebaseUser.getIdToken();
          const res = await fetch('/api/exam/submit', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${idToken}`,
            },
            credentials: 'include',
            body: JSON.stringify({
              tryoutId: params.tryoutId,
              sessionId,
              answers,
            }),
          });

          const data = await res.json();
          if (!res.ok) {
            throw new Error(data?.error || 'Gagal menyimpan dan menilai jawaban.');
          }

          router.push(`/tryout-saya/${params.tryoutId}/result?sessionId=${sessionId}`);
        } catch (e: any) {
          submittingRef.current = false;
          console.error('DETAILED SAVE ERROR:', e);
          Swal.fire('Error', `Gagal menyimpan jawaban: ${e.message || 'Koneksi bermasalah'}.`, 'error');
        }
      }}
      onExit={() => {
        resetExam();
        router.push(`/tryout-saya/${params.tryoutId}`);
      }}
    />
  );
}
