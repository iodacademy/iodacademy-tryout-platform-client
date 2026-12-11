import type * as admin from 'firebase-admin';

export interface RawQuestionOption {
  text?: string;
  imageUrl?: string;
  image?: string;
  url?: string;
  externalUrl?: string;
  score?: number;
  isCorrect?: boolean;
}

export interface RawQuestionDoc {
  id: string;
  text?: string;
  question?: {
    text?: string;
    imageUrls?: string[];
  };
  images?: string[];
  hasImage?: boolean;
  options?: RawQuestionOption[];
  scoringType?: string;
  correctIndex?: number | null;
  weightedScores?: number[] | null;
  subtestId?: string;
  subtestTypeId?: string;
  jenisTestId?: string;
  explanation?: string;
  explanationMedia?: {
    image?: string;
    video?: string;
    document?: string;
  };
  orderIndex?: number;
}

export interface SanitizedExamOption {
  text: string;
  imageUrl?: string;
  image?: string;
  url?: string;
  externalUrl?: string;
}

export interface SanitizedExamQuestion {
  id: string;
  text: string;
  images: string[];
  hasImage: boolean;
  options: SanitizedExamOption[];
  scoringType: string;
  subtestId: string;
  jenisTestId: string;
}

export interface ExamSubtestDefinition {
  id: string;
  name: string;
  duration: number;
}

export interface ServerScoreSummary {
  totalScore: number;
  subtestScores: Record<string, number>;
  sanitizedAnswers: Record<string, number>;
}

function assertServerContext() {
  if (typeof window !== 'undefined') {
    throw new Error('Server-only exam scoring module cannot run in the browser.');
  }
}

export function extractSubtests(tryoutInfo: any): ExamSubtestDefinition[] {
  const subtests: ExamSubtestDefinition[] = [];
  if (Array.isArray(tryoutInfo?.jenisTests)) {
    for (const jt of tryoutInfo.jenisTests) {
      if (jt?.hasSubtests && Array.isArray(jt.subtests)) {
        for (const st of jt.subtests) {
          subtests.push({
            id: st.id,
            name: st.name,
            duration: st.durationMinutes || jt.durationMinutes || st.duration || jt.duration || 30,
          });
        }
      } else if (jt?.id) {
        subtests.push({
          id: jt.id,
          name: jt.name,
          duration: jt.durationMinutes || jt.duration || 30,
        });
      }
    }
  }
  return subtests;
}

export function computeTryoutDurationMinutes(tryoutInfo: any): number {
  let totalDurationMinutes = Number(tryoutInfo?.scoringConfig?.duration) || 0;
  if (!totalDurationMinutes && Array.isArray(tryoutInfo?.jenisTests)) {
    for (const jt of tryoutInfo.jenisTests) {
      if (jt?.hasSubtests && Array.isArray(jt.subtests)) {
        for (const st of jt.subtests) {
          totalDurationMinutes += Number(st.durationMinutes || jt.durationMinutes || st.duration || jt.duration || 30);
        }
      } else {
        totalDurationMinutes += Number(jt?.durationMinutes || jt?.duration || 30);
      }
    }
  }
  return totalDurationMinutes > 0 ? totalDurationMinutes : 100;
}

export async function resolveQuestionDocs(
  adminDb: admin.firestore.Firestore,
  tryoutId: string,
  paketId: string
): Promise<RawQuestionDoc[]> {
  assertServerContext();

  let qSnap = await adminDb
    .collection('tryouts')
    .doc(tryoutId)
    .collection('pakets')
    .doc(paketId)
    .collection('questions')
    .orderBy('orderIndex', 'asc')
    .get();

  if (qSnap.empty) {
    qSnap = await adminDb
      .collection('tryouts')
      .doc(tryoutId)
      .collection('questions')
      .orderBy('orderIndex', 'asc')
      .get();
  }

  if (qSnap.empty) {
    const allPaketsSnap = await adminDb
      .collection('tryouts')
      .doc(tryoutId)
      .collection('pakets')
      .get();

    for (const pDoc of allPaketsSnap.docs) {
      if (pDoc.id === paketId) continue;
      const altSnap = await adminDb
        .collection('tryouts')
        .doc(tryoutId)
        .collection('pakets')
        .doc(pDoc.id)
        .collection('questions')
        .orderBy('orderIndex', 'asc')
        .get();

      if (!altSnap.empty) {
        qSnap = altSnap;
        break;
      }
    }
  }

  return qSnap.docs.map((doc) => ({
    id: doc.id,
    ...(doc.data() as Omit<RawQuestionDoc, 'id'>),
  }));
}

function sanitizeOptionWithoutKey(opt: RawQuestionOption): SanitizedExamOption {
  const sanitized: SanitizedExamOption = {
    text: opt?.text || '',
  };
  if (opt?.imageUrl) sanitized.imageUrl = opt.imageUrl;
  if (opt?.image) sanitized.image = opt.image;
  if (opt?.url) sanitized.url = opt.url;
  if (opt?.externalUrl) sanitized.externalUrl = opt.externalUrl;
  return sanitized;
}

/**
 * Strips answer keys (isCorrect, score, correctIndex, weightedScores) and explanations
 * before sending questions to the browser during an active exam.
 */
export function sanitizeQuestionForExam(q: RawQuestionDoc, tryoutInfo: any): SanitizedExamQuestion {
  const images = q.images || q.question?.imageUrls || [];
  const jenisTestId = q.jenisTestId || '';
  const subtestId = q.subtestId || q.subtestTypeId || jenisTestId;

  return {
    id: q.id,
    text: q.text || q.question?.text || '',
    images,
    hasImage: Boolean(q.hasImage || images.length > 0),
    options: Array.isArray(q.options) ? q.options.map(sanitizeOptionWithoutKey) : [],
    scoringType: q.scoringType || tryoutInfo?.scoringConfig?.[jenisTestId]?.scoringType || 'binary',
    subtestId,
    jenisTestId,
  };
}

/**
 * Sanitizes questions for the review page: hides answer keys unless showAnswerKey is true.
 */
export function sanitizeQuestionForReview(q: RawQuestionDoc, showAnswerKey: boolean) {
  const images = q.images || q.question?.imageUrls || [];
  const jenisTestId = q.jenisTestId || '';
  const subtestId = q.subtestId || q.subtestTypeId || jenisTestId;

  const base = {
    id: q.id,
    text: q.text || q.question?.text || '',
    images,
    subtestId,
    jenisTestId,
    explanation: q.explanation,
    explanationMedia: q.explanationMedia,
  };

  if (showAnswerKey) {
    return {
      ...base,
      correctIndex: q.correctIndex ?? null,
      weightedScores: q.weightedScores ?? null,
      options: Array.isArray(q.options) ? q.options : [],
    };
  }

  return {
    ...base,
    options: Array.isArray(q.options) ? q.options.map(sanitizeOptionWithoutKey) : [],
  };
}

/**
 * Computes authoritative exam scores on the server from Firestore question data.
 */
export function scoreExamAttempt(
  questionDocs: RawQuestionDoc[],
  tryoutInfo: any,
  rawAnswers: Record<string, unknown>
): ServerScoreSummary {
  assertServerContext();

  let totalScore = 0;
  const subtestScores: Record<string, number> = {};
  const sanitizedAnswers: Record<string, number> = {};

  for (const q of questionDocs) {
    const jenisTestId = q.jenisTestId || '';
    const subtestId = q.subtestId || q.subtestTypeId || jenisTestId;
    const scoringType = q.scoringType || tryoutInfo?.scoringConfig?.[jenisTestId]?.scoringType || 'binary';
    const options = Array.isArray(q.options) ? q.options : [];

    const rawSelection = rawAnswers?.[q.id];
    const selectedIndex =
      typeof rawSelection === 'number' &&
      Number.isInteger(rawSelection) &&
      rawSelection >= 0 &&
      rawSelection < options.length
        ? rawSelection
        : undefined;

    let score = 0;

    if (selectedIndex !== undefined) {
      sanitizedAnswers[q.id] = selectedIndex;
      const opt = options[selectedIndex];

      if (scoringType === 'weighted') {
        score = Number(opt?.score ?? (Array.isArray(q.weightedScores) ? q.weightedScores[selectedIndex] : 0) ?? 0);
      } else if (scoringType === 'penalty') {
        const isCorrect = Boolean(opt?.isCorrect) || q.correctIndex === selectedIndex;
        score = isCorrect ? Number(opt?.score || 5) : -1;
      } else {
        const isCorrect = Boolean(opt?.isCorrect) || q.correctIndex === selectedIndex;
        score = isCorrect ? Number(opt?.score || 5) : 0;
      }
    }

    totalScore += score;
    if (subtestId) {
      subtestScores[subtestId] = (subtestScores[subtestId] || 0) + score;
    }
  }

  return {
    totalScore: Math.max(0, Math.trunc(totalScore)),
    subtestScores,
    sanitizedAnswers,
  };
}
