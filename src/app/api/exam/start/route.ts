import { NextResponse } from 'next/server';
import * as admin from 'firebase-admin';
import { getAdminDb } from '@/lib/firebase/firebaseAdmin';
import { requireAuthenticatedUser } from '@/lib/auth/serverAuth';
import {
  computeTryoutDurationMinutes,
  extractSubtests,
  resolveQuestionDocs,
  sanitizeQuestionForExam,
} from '@/lib/utils/scoring';

export async function POST(req: Request) {
  try {
    const authUser = await requireAuthenticatedUser(req);
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized: silakan login ulang.' }, { status: 401 });
    }

    const body = await req.json();
    const tryoutId = typeof body?.tryoutId === 'string' ? body.tryoutId.trim() : '';
    const requestedPaketId = typeof body?.paketId === 'string' ? body.paketId.trim() : '';

    if (!tryoutId) {
      return NextResponse.json({ error: 'Parameter tryoutId wajib diisi.' }, { status: 400 });
    }

    const adminDb = getAdminDb();
    const uid = authUser.uid;

    // 1. Verifikasi kepemilikan tryout aktif
    const activeRef = adminDb.collection('users').doc(uid).collection('activeTryouts').doc(tryoutId);
    const activeSnap = await activeRef.get();

    if (!activeSnap.exists) {
      return NextResponse.json({ error: 'Anda belum membeli atau mengaktifkan Tryout ini.' }, { status: 403 });
    }

    const activeData = activeSnap.data()!;
    const assignedPakets: string[] = Array.isArray(activeData.assignedPakets) ? activeData.assignedPakets : [];
    if (assignedPakets.length === 0) {
      return NextResponse.json({ error: 'Tidak ada paket soal yang ditugaskan untuk Anda.' }, { status: 403 });
    }

    const paketId = requestedPaketId || assignedPakets[0];
    if (!assignedPakets.includes(paketId)) {
      return NextResponse.json({ error: 'Anda tidak memiliki akses ke paket soal ini.' }, { status: 403 });
    }

    if (activeData.revealedPakets?.[paketId] === true) {
      return NextResponse.json(
        { error: 'Kunci jawaban paket ini sudah dibuka sehingga percobaan tersisa hangus.' },
        { status: 403 }
      );
    }

    // 2. Ambil metadata tryout & profil user
    const [tryoutSnap, userSnap, existingSessionsSnap] = await Promise.all([
      adminDb.collection('tryouts').doc(tryoutId).get(),
      adminDb.collection('users').doc(uid).get(),
      adminDb
        .collection('users')
        .doc(uid)
        .collection('tryoutSessions')
        .where('tryoutId', '==', tryoutId)
        .get(),
    ]);

    if (!tryoutSnap.exists) {
      return NextResponse.json({ error: 'Data Tryout tidak ditemukan.' }, { status: 404 });
    }

    const tryoutData = tryoutSnap.data()!;
    const maxAttempts = Number(tryoutData.maxAttempts ?? activeData.maxAttempts ?? 1);

    let finishedPaketAttempts = 0;
    existingSessionsSnap.forEach((docSnap) => {
      const s = docSnap.data();
      const status = String(s.status || '').toLowerCase();
      if (s.paketId === paketId && (status === 'finished' || status === 'scored')) {
        finishedPaketAttempts += 1;
      }
    });

    const attemptNumber = finishedPaketAttempts + 1;
    if (attemptNumber > maxAttempts) {
      return NextResponse.json({ error: 'Batas percobaan untuk paket ini sudah habis.' }, { status: 403 });
    }

    // 3. Ambil soal dari Firestore & sanitasi (tanpa kunci jawaban!)
    const rawQuestions = await resolveQuestionDocs(adminDb, tryoutId, paketId);
    if (rawQuestions.length === 0) {
      return NextResponse.json(
        { error: `Tidak ada soal ditemukan di paket [${paketId}] maupun folder utama tryout [${tryoutId}].` },
        { status: 404 }
      );
    }

    const sanitizedQuestions = rawQuestions.map((q) => sanitizeQuestionForExam(q, tryoutData));
    const allSubtests = extractSubtests(tryoutData);

    if (allSubtests.length === 0) {
      return NextResponse.json({ error: 'Tryout ini belum memiliki konfigurasi subtes.' }, { status: 400 });
    }

    const activeSubtests = allSubtests.filter((st) =>
      sanitizedQuestions.some((q) => q.subtestId === st.id)
    );
    const finalSubtests = activeSubtests.length > 0 ? activeSubtests : allSubtests;

    const totalDurationMinutes = computeTryoutDurationMinutes(tryoutData);
    const durationSeconds = totalDurationMinutes * 60;

    // 4. Buat dokumen sesi ujian di server
    const sessionsRef = adminDb.collection('users').doc(uid).collection('tryoutSessions');
    const sessionRef = sessionsRef.doc();

    await sessionRef.set({
      sessionId: sessionRef.id,
      tryoutId,
      paketId,
      sourceType: 'mandiri',
      sourceId: tryoutId,
      attemptNumber,
      startedAt: admin.firestore.FieldValue.serverTimestamp(),
      finishedAt: null,
      status: 'in_progress',
      answers: {},
      subtestScores: {},
      subtestTimings: {},
      totalScore: 0,
      timeUsedSeconds: 0,
      province: '',
    });

    const userData = userSnap.exists ? userSnap.data()! : {};
    const displayName = userData.name || authUser.email.split('@')[0] || 'Peserta';

    return NextResponse.json({
      sessionId: sessionRef.id,
      uid,
      paketId,
      durationSeconds,
      subtests: finalSubtests,
      questions: sanitizedQuestions,
      tryout: {
        id: tryoutSnap.id,
        name: tryoutData.name || 'Tryout',
        jenisTests: tryoutData.jenisTests || [],
        scoringConfig: tryoutData.scoringConfig || {},
        maxAttempts,
        durationMinutes: totalDurationMinutes,
      },
      user: {
        nama: displayName,
        nik: userData.nik || '0000000000000000',
        unit: userData.institution || 'Peserta',
        email: authUser.email || userData.email || 'peserta@tryoutin.id',
        photoURL: userData.photoURL || userData.photoUrl || null,
        initials: displayName.substring(0, 2).toUpperCase(),
      },
    });
  } catch (error: any) {
    console.error('[EXAM_START] Error:', error);
    return NextResponse.json({ error: error.message || 'Gagal memulai ujian.' }, { status: 500 });
  }
}
