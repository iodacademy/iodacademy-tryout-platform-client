import { NextResponse } from 'next/server';
import * as admin from 'firebase-admin';
import { getAdminDb } from '@/lib/firebase/firebaseAdmin';
import { requireAuthenticatedUser } from '@/lib/auth/serverAuth';
import {
  computeTryoutDurationMinutes,
  resolveQuestionDocs,
  scoreExamAttempt,
} from '@/lib/utils/scoring';

export async function POST(req: Request) {
  try {
    const authUser = await requireAuthenticatedUser(req);
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized: silakan login ulang.' }, { status: 401 });
    }

    const body = await req.json();
    const tryoutId = typeof body?.tryoutId === 'string' ? body.tryoutId.trim() : '';
    const sessionId = typeof body?.sessionId === 'string' ? body.sessionId.trim() : '';
    const rawAnswers = body?.answers && typeof body.answers === 'object' ? body.answers : {};

    if (!tryoutId || !sessionId) {
      return NextResponse.json({ error: 'Parameter tryoutId dan sessionId wajib diisi.' }, { status: 400 });
    }

    const adminDb = getAdminDb();
    const uid = authUser.uid;
    const sessionRef = adminDb.collection('users').doc(uid).collection('tryoutSessions').doc(sessionId);

    // Ambil metadata sesi awal agar tahu paketId yang sah sebelum scoring
    const initialSessionSnap = await sessionRef.get();
    if (!initialSessionSnap.exists) {
      return NextResponse.json({ error: 'Sesi ujian tidak ditemukan.' }, { status: 404 });
    }

    const initialSession = initialSessionSnap.data()!;
    if (initialSession.tryoutId !== tryoutId) {
      return NextResponse.json({ error: 'Sesi ujian tidak cocok dengan tryout ini.' }, { status: 403 });
    }

    const currentStatus = String(initialSession.status || '').toLowerCase();
    if (currentStatus === 'finished' || currentStatus === 'scored') {
      return NextResponse.json({
        sessionId,
        totalScore: initialSession.totalScore ?? 0,
        subtestScores: initialSession.subtestScores ?? {},
        timeUsedSeconds: initialSession.timeUsedSeconds ?? 0,
        alreadyFinished: true,
      });
    }

    const paketId = String(initialSession.paketId || '');
    const sourceType = initialSession.sourceType || 'mandiri';
    const sourceId = initialSession.sourceId || tryoutId;

    if (sourceType === 'mandiri') {
      const activeSnap = await adminDb
        .collection('users')
        .doc(uid)
        .collection('activeTryouts')
        .doc(sourceId)
        .get();
      if (!activeSnap.exists) {
        return NextResponse.json(
          { error: 'Anda belum membeli atau mengaktifkan Tryout ini.' },
          { status: 403 }
        );
      }
      const activeData = activeSnap.data()!;
      const assignedPakets: string[] = Array.isArray(activeData.assignedPakets)
        ? activeData.assignedPakets
        : [];
      if (assignedPakets.length === 0 || (paketId && !assignedPakets.includes(paketId))) {
        return NextResponse.json(
          { error: 'Anda tidak memiliki akses ke paket soal ini.' },
          { status: 403 }
        );
      }
    } else {
      const eventSnap = await adminDb
        .collection('users')
        .doc(uid)
        .collection('eventAccess')
        .doc(sourceId)
        .get();
      if (!eventSnap.exists) {
        return NextResponse.json(
          { error: 'Anda belum memiliki akses untuk event ini.' },
          { status: 403 }
        );
      }
    }

    const tryoutSnap = await adminDb.collection('tryouts').doc(tryoutId).get();
    if (!tryoutSnap.exists) {
      return NextResponse.json({ error: 'Data Tryout tidak ditemukan.' }, { status: 404 });
    }

    const tryoutData = tryoutSnap.data()!;
    const questionDocs = await resolveQuestionDocs(adminDb, tryoutId, paketId);
    if (questionDocs.length === 0) {
      return NextResponse.json({ error: 'Soal ujian tidak ditemukan untuk penilaian.' }, { status: 404 });
    }

    // Hitung skor di server (tidak pernah menerima totalScore / subtestScores dari browser)
    const { totalScore, subtestScores, sanitizedAnswers } = scoreExamAttempt(
      questionDocs,
      tryoutData,
      rawAnswers
    );

    const maxDurationSeconds = computeTryoutDurationMinutes(tryoutData) * 60;

    // Hitung waktu pengerjaan di server dari startedAt
    let computedTimeUsedSeconds = 0;
    const startedAtTs = initialSession.startedAt as admin.firestore.Timestamp | undefined;
    if (startedAtTs && typeof startedAtTs.toMillis === 'function') {
      const elapsedSeconds = Math.floor((Date.now() - startedAtTs.toMillis()) / 1000);
      computedTimeUsedSeconds = Math.max(0, Math.min(elapsedSeconds, maxDurationSeconds));
    }

    // Simpan hasil secara atomik di Firestore Admin transaction
    const result = await adminDb.runTransaction(async (transaction) => {
      const sessionSnapshot = await transaction.get(sessionRef);
      if (!sessionSnapshot.exists) {
        throw new Error('SESSION_NOT_FOUND');
      }

      const session = sessionSnapshot.data()!;
      const txStatus = String(session.status || '').toLowerCase();
      if (txStatus === 'finished' || txStatus === 'scored') {
        return {
          sessionId: session.sessionId,
          totalScore: session.totalScore ?? 0,
          subtestScores: session.subtestScores ?? {},
          timeUsedSeconds: session.timeUsedSeconds ?? 0,
          alreadyFinished: true,
        };
      }

      const sourceType = session.sourceType || 'mandiri';
      const sourceId = session.sourceId || tryoutId;
      const sourceRef =
        sourceType === 'mandiri'
          ? adminDb.collection('users').doc(uid).collection('activeTryouts').doc(sourceId)
          : adminDb.collection('users').doc(uid).collection('eventAccess').doc(sourceId);

      const sourceSnapshot = await transaction.get(sourceRef);
      if (!sourceSnapshot.exists) {
        throw new Error('ACTIVE_TRYOUT_NOT_FOUND');
      }
      const sourceData = sourceSnapshot.data()!;

      transaction.set(
        sessionRef,
        {
          status: 'finished',
          finishedAt: admin.firestore.FieldValue.serverTimestamp(),
          answers: sanitizedAnswers,
          subtestScores,
          subtestTimings: {},
          totalScore,
          timeUsedSeconds: computedTimeUsedSeconds,
        },
        { merge: true }
      );

      const currentBestScore = sourceData?.bestScore;
      const shouldUpdateBestScore =
        currentBestScore === null || currentBestScore === undefined || totalScore > currentBestScore;
      const attemptCount = Math.max(
        Number(sourceData?.attemptCount ?? 0),
        Number(session.attemptNumber ?? 1)
      );

      if (sourceType === 'mandiri') {
        const sourceUpdates: Record<string, any> = {
          tryoutId: session.tryoutId,
          quotaUsed: sourceData?.quotaUsed ?? 0,
          attemptCount,
          maxAttempts: sourceData?.maxAttempts ?? tryoutData.maxAttempts ?? 3,
        };

        if (shouldUpdateBestScore) {
          sourceUpdates.bestScore = totalScore;
          sourceUpdates.bestSessionId = session.sessionId;
        }

        transaction.set(sourceRef, sourceUpdates, { merge: true });
      } else {
        const sourceUpdates: Record<string, any> = {
          eventId: sourceId,
          transactionId: sourceData?.transactionId ?? '',
          isExpired: sourceData?.isExpired ?? false,
          attemptCount,
          maxAttempts: sourceData?.maxAttempts ?? tryoutData.maxAttempts ?? 1,
        };

        if (shouldUpdateBestScore) {
          sourceUpdates.bestScore = totalScore;
        }

        transaction.set(sourceRef, sourceUpdates, { merge: true });
      }

      return {
        sessionId: session.sessionId,
        totalScore,
        subtestScores,
        timeUsedSeconds: computedTimeUsedSeconds,
      };
    });

    return NextResponse.json(result);
  } catch (error: any) {
    if (error?.message === 'ACTIVE_TRYOUT_NOT_FOUND') {
      return NextResponse.json({ error: 'Anda belum membeli atau mengaktifkan Tryout ini.' }, { status: 403 });
    }
    console.error('[EXAM_SUBMIT] Error:', error);
    return NextResponse.json({ error: error.message || 'Gagal menyimpan dan menilai ujian.' }, { status: 500 });
  }
}
