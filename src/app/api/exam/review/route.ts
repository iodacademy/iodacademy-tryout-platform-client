import { NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase/firebaseAdmin';
import { requireAuthenticatedUser } from '@/lib/auth/serverAuth';
import { resolveQuestionDocs, sanitizeQuestionForReview } from '@/lib/utils/scoring';

export async function POST(req: Request) {
  try {
    const authUser = await requireAuthenticatedUser(req);
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized: silakan login ulang.' }, { status: 401 });
    }

    const body = await req.json();
    const tryoutId = typeof body?.tryoutId === 'string' ? body.tryoutId.trim() : '';
    const sessionId = typeof body?.sessionId === 'string' ? body.sessionId.trim() : '';
    const action = body?.action === 'unlock' ? 'unlock' : 'get';

    if (!tryoutId || !sessionId) {
      return NextResponse.json({ error: 'Parameter tryoutId dan sessionId wajib diisi.' }, { status: 400 });
    }

    const adminDb = getAdminDb();
    const uid = authUser.uid;
    const sessionRef = adminDb.collection('users').doc(uid).collection('tryoutSessions').doc(sessionId);
    const activeRef = adminDb.collection('users').doc(uid).collection('activeTryouts').doc(tryoutId);
    const tryoutRef = adminDb.collection('tryouts').doc(tryoutId);

    const [sessionSnap, tryoutSnap, activeSnap] = await Promise.all([
      sessionRef.get(),
      tryoutRef.get(),
      activeRef.get(),
    ]);

    if (!sessionSnap.exists) {
      return NextResponse.json({ error: 'Data sesi tidak ditemukan.' }, { status: 404 });
    }

    const sessionData = sessionSnap.data()!;
    if (sessionData.tryoutId !== tryoutId) {
      return NextResponse.json({ error: 'Sesi tidak cocok dengan tryout ini.' }, { status: 403 });
    }

    const status = String(sessionData.status || '').toLowerCase();
    if (status !== 'finished' && status !== 'scored') {
      return NextResponse.json({ error: 'Sesi ujian belum diselesaikan.' }, { status: 403 });
    }

    const paketId = String(sessionData.paketId || '');
    const tryoutData = tryoutSnap.exists ? { id: tryoutSnap.id, ...tryoutSnap.data() } : null;
    const revealedPakets: Record<string, boolean> = activeSnap.exists
      ? { ...(activeSnap.data()?.revealedPakets || {}) }
      : {};

    if (action === 'unlock' && paketId) {
      if (!activeSnap.exists) {
        return NextResponse.json({ error: 'Data tryout aktif tidak ditemukan.' }, { status: 404 });
      }
      await activeRef.update({
        [`revealedPakets.${paketId}`]: true,
      });
      revealedPakets[paketId] = true;
    }

    const attemptNumber = Number(sessionData.attemptNumber ?? 1);
    const maxAttempts = Number((tryoutData as any)?.maxAttempts ?? sessionData.maxAttempts ?? 1);
    const showAnswerKey = attemptNumber >= maxAttempts || revealedPakets[paketId] === true;

    const rawQuestions = await resolveQuestionDocs(adminDb, tryoutId, paketId);
    const questions = rawQuestions.map((q) => sanitizeQuestionForReview(q, showAnswerKey));

    return NextResponse.json({
      sessionData: {
        sessionId: sessionData.sessionId,
        paketId,
        attemptNumber,
        maxAttempts: sessionData.maxAttempts,
        answers: sessionData.answers || {},
      },
      tryoutData: tryoutData
        ? {
            id: (tryoutData as any).id,
            name: (tryoutData as any).name,
            jenisTests: (tryoutData as any).jenisTests || [],
            maxAttempts: (tryoutData as any).maxAttempts,
          }
        : null,
      revealedPakets,
      showAnswerKey,
      questions,
    });
  } catch (error: any) {
    console.error('[EXAM_REVIEW] Error:', error);
    return NextResponse.json({ error: error.message || 'Gagal memuat pembahasan.' }, { status: 500 });
  }
}
