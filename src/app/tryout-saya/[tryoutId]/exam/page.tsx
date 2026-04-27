'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import ExamEngine from '@/components/exam/ExamEngine';
import { useExamStore, type ExamQuestion, type SubtestInfo } from '@/store/examStore';
import { getAuthClient, getFirestoreClient } from '@/lib/firebase/firebaseClient';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, collection, getDocs, query, orderBy } from 'firebase/firestore';
import { startTryoutSession, finishTryoutSession } from '@/lib/firebase/userService';

import { getSessionUser } from '@/lib/auth/sessionClient';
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
  const [examData, setExamData] = useState<{ tryout: any, user: any, uid: string } | null>(null);

  useEffect(() => {
    setPhase('exam');
    
    const auth = getAuthClient();
    const db = getFirestoreClient();
    if (!db) {
      setError("Sistem database tidak tersedia.");
      setLoading(false);
      return;
    }

    const setupExam = async (uid: string, email: string, displayName: string, photoURL?: string | null) => {
      try {
        const tryoutId = params.tryoutId;
        
        // 1. Cek kepemilikan paket (ActiveTryoutDoc)
        const activeTryoutRef = doc(db, 'users', uid, 'activeTryouts', tryoutId);
        const activeSnap = await getDoc(activeTryoutRef);
        
        if (!activeSnap.exists()) {
          setError("Anda belum membeli atau mengaktifkan Tryout ini.");
          setLoading(false);
          return;
        }

        const activeData = activeSnap.data();
        if (!activeData.assignedPakets || activeData.assignedPakets.length === 0) {
          setError("Tidak ada paket soal yang ditugaskan untuk Anda.");
          setLoading(false);
          return;
        }

        const paketId = paketIdFromUrl || activeData.assignedPakets[0];
        
        // 2. Ambil Info Tryout
        const tryoutRef = doc(db, 'tryouts', tryoutId);
        const tryoutSnap = await getDoc(tryoutRef);
        if (!tryoutSnap.exists()) {
          setError("Data Tryout tidak ditemukan.");
          setLoading(false);
          return;
        }
        const tryoutInfo = { id: tryoutSnap.id, ...tryoutSnap.data() } as any;

        const subtests: SubtestInfo[] = [];
        if (tryoutInfo.jenisTests) {
          tryoutInfo.jenisTests.forEach((jt: any) => {
            if (jt.hasSubtests && jt.subtests) {
              jt.subtests.forEach((st: any) => {
                subtests.push({ id: st.id, name: st.name, duration: st.durationMinutes || jt.durationMinutes || st.duration || jt.duration || 30 });
              });
            } else {
              subtests.push({ id: jt.id, name: jt.name, duration: jt.durationMinutes || jt.duration || 30 });
            }
          });
        }
        
        if (subtests.length === 0) {
          setError("Tryout ini belum memiliki konfigurasi subtes.");
          setLoading(false);
          return;
        }

        // 3. Ambil Soal-Soal (Urutkan berdasarkan orderIndex)
        const questionsRef = collection(db, 'tryouts', tryoutId, 'pakets', paketId, 'questions');
        const qQuery = query(questionsRef, orderBy("orderIndex", "asc"));
        let qSnap = await getDocs(qQuery);
        
        // Fallback 1: Jika paket kosong, coba ambil langsung dari tryouts/{id}/questions (legacy/manual)
        if (qSnap.empty) {
          const fallbackRef = collection(db, 'tryouts', tryoutId, 'questions');
          const fallbackQuery = query(fallbackRef, orderBy("orderIndex", "asc"));
          qSnap = await getDocs(fallbackQuery);
        }
        
        // Fallback 2: Jika masih kosong, coba cari di paket lain mana pun yang ada di tryout ini
        if (qSnap.empty) {
          const allPaketsSnap = await getDocs(collection(db, 'tryouts', tryoutId, 'pakets'));
          for (const pDoc of allPaketsSnap.docs) {
            if (pDoc.id === paketId) continue;
            const altQuery = query(
              collection(db, 'tryouts', tryoutId, 'pakets', pDoc.id, 'questions'),
              orderBy("orderIndex", "asc")
            );
            const altSnap = await getDocs(altQuery);
            if (!altSnap.empty) {
              qSnap = altSnap;
              break;
            }
          }
        }

        if (qSnap.empty) {
          setError(`Tidak ada soal ditemukan di paket [${paketId}] maupun folder utama tryout [${tryoutId}].`);
          setLoading(false);
          return;
        }

        const questions: ExamQuestion[] = qSnap.docs.map((d, i) => {
          const data = d.data();
          return {
            id: d.id,
            text: data.text || data.question?.text || '',
            images: data.images || data.question?.imageUrls || [],
            hasImage: data.hasImage || (data.images && data.images.length > 0) || (data.question?.imageUrls && data.question.imageUrls.length > 0),
            options: data.options || [],
            scoringType: data.scoringType || tryoutInfo.scoringConfig?.[data.jenisTestId]?.scoringType || 'binary',
            correctIndex: data.correctIndex !== undefined ? data.correctIndex : null,
            weightedScores: data.weightedScores || null,
            // PENTING: Jika subtestId null (untuk tes tanpa subtes spt TWK), gunakan jenisTestId
            subtestId: data.subtestId || data.subtestTypeId || data.jenisTestId || '',
            jenisTestId: data.jenisTestId || '',
          };
        }) as ExamQuestion[];

        // 4. Start Session
        const attemptNumber = (activeData.attemptCount || 0) + 1;
        const sessionId = await startTryoutSession({
          uid: uid,
          tryoutId: tryoutId,
          paketId: paketId,
          sourceType: 'mandiri',
          sourceId: tryoutId,
          attemptNumber: attemptNumber,
        });

        // 5. Initialize Store
        let totalDurationMinutes = tryoutInfo.scoringConfig?.duration || 0;
        if (!totalDurationMinutes && tryoutInfo.jenisTests) {
          tryoutInfo.jenisTests.forEach((jt: any) => {
            if (jt.hasSubtests && jt.subtests) {
              jt.subtests.forEach((st: any) => {
                totalDurationMinutes += st.durationMinutes || jt.durationMinutes || st.duration || jt.duration || 30;
              });
            } else {
              totalDurationMinutes += jt.durationMinutes || jt.duration || 30;
            }
          });
        }
        if (!totalDurationMinutes) totalDurationMinutes = 100;
        const durationSeconds = totalDurationMinutes * 60;
        
        // Filter subtests: Hanya tampilkan subtes yang memiliki soal
        const activeSubtests = subtests.filter(st => 
          questions.some(q => q.subtestId === st.id)
        );

        // Gunakan subtest yang difilter (jika kosong, fallback ke semua agar tidak crash)
        const finalSubtests = activeSubtests.length > 0 ? activeSubtests : subtests;
        const startingSubtestId = finalSubtests[0]?.id;

        initializeExam(questions, finalSubtests, durationSeconds, sessionId, startingSubtestId);
        setPhase('exam');
        setLoading(false);
        
        // 6. Get User Profile for NIK/Unit info
        const userSnap = await getDoc(doc(db, 'users', uid));
        const userData = userSnap.exists() ? userSnap.data() : {};

        setExamData({
          tryout: tryoutInfo,
          uid: uid,
          user: {
            nama: userData.name || displayName,
            nik: userData.nik || '0000000000000000',
            unit: userData.institution || 'Koperasi Desa',
            email: email || userData.email || 'peserta@tryoutin.id',
            photoURL: userData.photoURL || userData.photoUrl || photoURL || null,
            initials: (userData.name || displayName || 'P').substring(0, 2).toUpperCase(),
          }
        });
        
        setLoading(false);
      } catch (err: any) {
        console.error(err);
        setError("Gagal memuat: " + err.message);
        setLoading(false);
      }
    };

    if (auth) {
      const unsubscribe = onAuthStateChanged(auth, (user) => {
        if (user) {
          setupExam(user.uid, user.email!, user.displayName || user.email!.split('@')[0], user.photoURL);
        } else {
          const localUser = getSessionUser();
          if (localUser) {
            setupExam(localUser.uid, localUser.email, localUser.email.split('@')[0], undefined);
          } else {
            router.push('/login');
          }
        }
      });
      return () => unsubscribe();
    } else {
      // Fallback for no auth client
      const localUser = getSessionUser();
      if (localUser) {
        setupExam(localUser.uid, localUser.email, localUser.email.split('@')[0], undefined);
      } else {
        router.push('/login');
      }
    }
  }, [params.tryoutId, initializeExam, setPhase, router]);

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
        const state = useExamStore.getState();
        const { questions, answers, sessionId } = state;

        if (!sessionId || !examData.uid) {
          Swal.fire('Gagal', 'Sesi tidak valid.', 'error');
          return;
        }

        let totalScore = 0;
        const subtestScores: Record<string, number> = {};

        questions.forEach(q => {
          const selectedIndex = answers[q.id];
          let score = 0;
          
          if (selectedIndex !== undefined) {
            const opt = q.options[selectedIndex];
            
            // Logika Scoring:
            // 1. Cek Weighted (Bobot)
            if (q.scoringType === 'weighted') {
              // Cek di opsi (manual) atau di array weightedScores (excel)
              score = opt.score || (q.weightedScores ? q.weightedScores[selectedIndex] : 0) || 0;
            } 
            // 2. Cek Penalty (Minus)
            else if (q.scoringType === 'penalty') {
              const isCorrect = opt.isCorrect || q.correctIndex === selectedIndex;
              score = isCorrect ? (opt.score || 5) : -1;
            } 
            // 3. Cek Binary/Fixed
            else {
              const isCorrect = opt.isCorrect || q.correctIndex === selectedIndex;
              score = isCorrect ? (opt.score || 5) : 0;
            }
          }
          
          totalScore += score;
          subtestScores[q.subtestId] = (subtestScores[q.subtestId] || 0) + score;
        });

        let totalDurationMinutes = examData.tryout.scoringConfig?.duration || 0;
        if (!totalDurationMinutes && examData.tryout.jenisTests) {
          examData.tryout.jenisTests.forEach((jt: any) => {
            if (jt.hasSubtests && jt.subtests) {
              jt.subtests.forEach((st: any) => {
                totalDurationMinutes += st.durationMinutes || jt.durationMinutes || st.duration || jt.duration || 30;
              });
            } else {
              totalDurationMinutes += jt.durationMinutes || jt.duration || 30;
            }
          });
        }
        if (!totalDurationMinutes) totalDurationMinutes = 100;
        const durationSeconds = totalDurationMinutes * 60;
        const timeUsedSeconds = durationSeconds - state.timeLeft;

        try {
          await finishTryoutSession({
            uid: examData.uid,
            sessionId: sessionId,
            status: 'finished',
            answers: answers,
            subtestScores: subtestScores,
            subtestTimings: {},
            totalScore: totalScore,
            timeUsedSeconds: timeUsedSeconds,
          });
          
          router.push(`/tryout-saya/${params.tryoutId}/result?sessionId=${sessionId}`);
        } catch (e: any) {
          console.error("DETAILED SAVE ERROR:", e);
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
