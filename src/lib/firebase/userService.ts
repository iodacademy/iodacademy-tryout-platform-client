'use client';

import {
  query,
  where,
  limit,
  collection,
  doc,
  getDoc,
  getDocs,
  runTransaction,
  serverTimestamp,
  setDoc,
  arrayUnion,
  Timestamp,
  type DocumentData,
  type Firestore,
  type FirestoreDataConverter,
  type PartialWithFieldValue,
  type QueryDocumentSnapshot,
  type SnapshotOptions,
  type WithFieldValue,
} from 'firebase/firestore';
import { getFirestoreClient } from '@/lib/firebase/firebaseClient';
import type {
  ActivateTryoutInput,
  ActivateTryoutResult,
  ActiveTryoutDoc,
  EventAccessDoc,
  FinishTryoutSessionInput,
  GoogleUserSeed,
  GrantEventAccessInput,
  QuotaMutationInput,
  QuotaMutationResult,
  QuotaTransactionDoc,
  StartTryoutSessionInput,
  TryoutSessionDoc,
  TryoutSourceType,
  UserProfileDoc,
  UserProfileUpdateInput,
} from '@/lib/firebase/userModels';

const USERS_COLLECTION = 'users';
const ACTIVE_TRYOUTS_SUBCOLLECTION = 'activeTryouts';
const EVENT_ACCESS_SUBCOLLECTION = 'eventAccess';
const TRYOUT_SESSIONS_SUBCOLLECTION = 'tryoutSessions';
const QUOTA_TRANSACTIONS_SUBCOLLECTION = 'quotaTransactions';

const typedConverter = <T extends DocumentData>(): FirestoreDataConverter<T> => ({
  toFirestore: (modelObject: WithFieldValue<T>) => modelObject,
  fromFirestore: (snapshot: QueryDocumentSnapshot<DocumentData>, options?: SnapshotOptions) => snapshot.data(options) as T,
});

const userProfileConverter = typedConverter<UserProfileDoc>();
const activeTryoutConverter = typedConverter<ActiveTryoutDoc>();
const eventAccessConverter = typedConverter<EventAccessDoc>();
const tryoutSessionConverter = typedConverter<TryoutSessionDoc>();
const quotaTransactionConverter = typedConverter<QuotaTransactionDoc>();

const getDbOrThrow = () => {
  const db = getFirestoreClient();

  if (!db) {
    throw new Error('FIREBASE_NOT_CONFIGURED');
  }

  return db;
};

const requireText = (value: string, code: string) => {
  const normalizedValue = value.trim();

  if (!normalizedValue) {
    throw new Error(code);
  }

  return normalizedValue;
};

const normalizeOptionalText = (value: string | undefined) => value?.trim() ?? '';

const toNonNegativeInteger = (value: number) => {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.max(0, Math.trunc(value));
};

const toPositiveInteger = (value: number) => {
  if (!Number.isFinite(value)) {
    return null;
  }

  const parsedValue = Math.trunc(value);
  return parsedValue > 0 ? parsedValue : null;
};

const toTimestampOrNull = (value: Timestamp | Date | null | undefined) => {
  if (value === undefined) {
    return undefined;
  }

  if (value === null) {
    return null;
  }

  return value instanceof Timestamp ? value : Timestamp.fromDate(value);
};

const userDocRef = (db: Firestore, uid: string) => doc(db, USERS_COLLECTION, uid).withConverter(userProfileConverter);

const activeTryoutsCollectionRef = (db: Firestore, uid: string) =>
  collection(db, USERS_COLLECTION, uid, ACTIVE_TRYOUTS_SUBCOLLECTION).withConverter(activeTryoutConverter);

const activeTryoutDocRef = (db: Firestore, uid: string, tryoutId: string) => doc(activeTryoutsCollectionRef(db, uid), tryoutId);

const eventAccessCollectionRef = (db: Firestore, uid: string) =>
  collection(db, USERS_COLLECTION, uid, EVENT_ACCESS_SUBCOLLECTION).withConverter(eventAccessConverter);

const eventAccessDocRef = (db: Firestore, uid: string, eventId: string) => doc(eventAccessCollectionRef(db, uid), eventId);

const tryoutSessionsCollectionRef = (db: Firestore, uid: string) =>
  collection(db, USERS_COLLECTION, uid, TRYOUT_SESSIONS_SUBCOLLECTION).withConverter(tryoutSessionConverter);

const tryoutSessionDocRef = (db: Firestore, uid: string, sessionId: string) => doc(tryoutSessionsCollectionRef(db, uid), sessionId);

const quotaTransactionsCollectionRef = (db: Firestore, uid: string) =>
  collection(db, USERS_COLLECTION, uid, QUOTA_TRANSACTIONS_SUBCOLLECTION).withConverter(quotaTransactionConverter);

export const getUserProfile = async (uid: string) => {
  const normalizedUid = requireText(uid, 'INVALID_UID');
  const db = getDbOrThrow();
  const snapshot = await getDoc(userDocRef(db, normalizedUid));

  if (!snapshot.exists()) {
    return null;
  }

  const profile = snapshot.data();

  // Lazy Evaluation: Deteksi Kedaluwarsa Kuota
  if (profile.tryoutQuota > 0 && profile.quotaExpiryDate) {
    const now = new Date();
    const expiryDate = profile.quotaExpiryDate.toDate();
    
    if (now > expiryDate) {
      // Kuota sudah kedaluwarsa! Lakukan transaksi untuk menghanguskan kuota
      try {
        const expiredProfile = await runTransaction(db, async (transaction) => {
          const freshSnap = await transaction.get(userDocRef(db, normalizedUid));
          if (!freshSnap.exists()) return null;
          
          const freshProfile = freshSnap.data();
          if (freshProfile.tryoutQuota > 0 && freshProfile.quotaExpiryDate && new Date() > freshProfile.quotaExpiryDate.toDate()) {
            const expiredAmount = freshProfile.tryoutQuota;
            
            // 1. Nol-kan kuota dan bersihkan expiry date
            transaction.set(userDocRef(db, normalizedUid), { 
              tryoutQuota: 0, 
              quotaExpiryDate: null 
            }, { merge: true });
            
            // 2. Catat transaksi debit sebagai "expiration"
            const txRef = doc(quotaTransactionsCollectionRef(db, normalizedUid));
            transaction.set(txRef, {
              type: 'debit',
              amount: expiredAmount,
              balanceBefore: expiredAmount,
              balanceAfter: 0,
              refType: 'expiration',
              refId: 'system_auto_expire',
              note: 'Masa berlaku kuota telah habis',
              createdAt: serverTimestamp(),
            });
            
            return { ...freshProfile, tryoutQuota: 0, quotaExpiryDate: null };
          }
          return freshProfile;
        });
        
        if (expiredProfile) return expiredProfile;
      } catch (err) {
        console.error("Gagal mengeksekusi kedaluwarsa kuota:", err);
      }
    }
  }

  return profile;
};

export const ensureUserProfileFromGoogle = async (input: GoogleUserSeed) => {
  const normalizedUid = requireText(input.uid, 'INVALID_UID');
  const normalizedEmail = requireText(input.email, 'INVALID_EMAIL').toLowerCase();
  const normalizedName = normalizeOptionalText(input.name) || normalizedEmail.split('@')[0] || 'Peserta Tryout';
  const normalizedPhotoURL = normalizeOptionalText(input.photoURL);
  const db = getDbOrThrow();

  // 1. Cari apakah sudah ada user dengan email ini (mungkin didaftarkan manual oleh admin dengan Human-Readable ID)
  const q = query(collection(db, USERS_COLLECTION), where('email', '==', normalizedEmail), limit(1));
  const snap = await getDocs(q);
  
  let profileRef;

  if (!snap.empty) {
    // Gunakan dokumen yang sudah ada (ID-nya mungkin USR-NAMA-XXX)
    profileRef = doc(db, USERS_COLLECTION, snap.docs[0].id).withConverter(userProfileConverter);
  } else {
    // Buat dokumen baru dengan Google UID sebagai ID-nya (Default behavior)
    profileRef = userDocRef(db, normalizedUid);
  }

  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(profileRef);

    if (!snapshot.exists()) {
      transaction.set(profileRef, {
        uid: normalizedUid,
        name: normalizedName,
        email: normalizedEmail,
        photoURL: normalizedPhotoURL,
        role: 'user',
        city: '',
        province: '',
        institution: '',
        tryoutQuota: 0,
        totalQuotaEarned: 0,
        diamondBalance: 0,
        isActive: true,
        createdAt: serverTimestamp(),
        quotaExpiryDate: null,
      });
      return;
    }

    const currentProfile = snapshot.data();
    const updates: PartialWithFieldValue<UserProfileDoc> = {};

    // Selalu pastikan UID di dalam dokumen sinkron dengan Google UID jika login via Google
    if (currentProfile.uid !== normalizedUid) {
      updates.uid = normalizedUid;
    }

    if (currentProfile.name !== normalizedName && !currentProfile.name) {
      updates.name = normalizedName;
    }

    if (currentProfile.photoURL !== normalizedPhotoURL) {
      updates.photoURL = normalizedPhotoURL;
    }

    if (Object.keys(updates).length > 0) {
      transaction.set(profileRef, updates, { merge: true });
    }
  });

  // Ambil data terbaru setelah transaksi
  const finalSnap = await getDoc(profileRef);
  return finalSnap.data() || null;
};

export const updateUserProfile = async (uid: string, updates: UserProfileUpdateInput) => {
  const normalizedUid = requireText(uid, 'INVALID_UID');
  const db = getDbOrThrow();
  const profileRef = userDocRef(db, normalizedUid);
  const payload: PartialWithFieldValue<UserProfileDoc> = {};

  // Tambah dukungan update nama
  if (updates.name !== undefined) {
    payload.name = updates.name.trim();
  }

  if (updates.city !== undefined) {
    payload.city = updates.city.trim();
  }

  if (updates.province !== undefined) {
    payload.province = updates.province.trim();
  }

  if (updates.institution !== undefined) {
    payload.institution = updates.institution.trim();
  }

  if (updates.isActive !== undefined) {
    payload.isActive = updates.isActive;
  }

  if (Object.keys(payload).length === 0) {
    return;
  }

  await setDoc(profileRef, payload, { merge: true });
};

export const applyQuotaMutation = async (input: QuotaMutationInput): Promise<QuotaMutationResult> => {
  const normalizedUid = requireText(input.uid, 'INVALID_UID');
  const normalizedRefId = requireText(input.refId, 'INVALID_REF_ID');
  const amount = toPositiveInteger(input.amount);

  if (amount === null) {
    throw new Error('INVALID_AMOUNT');
  }

  const db = getDbOrThrow();
  const profileRef = userDocRef(db, normalizedUid);
  const transactionsRef = quotaTransactionsCollectionRef(db, normalizedUid);
  const txRef = input.transactionId ? doc(transactionsRef, requireText(input.transactionId, 'INVALID_TX_ID')) : doc(transactionsRef);

  return runTransaction(db, async (transaction) => {
    const userSnapshot = await transaction.get(profileRef);

    if (!userSnapshot.exists()) {
      throw new Error('USER_NOT_FOUND');
    }

    const userProfile = userSnapshot.data();

    if (!userProfile.isActive) {
      throw new Error('USER_SUSPENDED');
    }

    const balanceBefore = toNonNegativeInteger(userProfile.tryoutQuota);
    const totalQuotaEarned = toNonNegativeInteger(userProfile.totalQuotaEarned);
    const isCredit = input.type === 'credit';
    const balanceAfter = isCredit ? balanceBefore + amount : balanceBefore - amount;

    if (balanceAfter < 0) {
      throw new Error('INSUFFICIENT_QUOTA');
    }

    const userUpdates: PartialWithFieldValue<UserProfileDoc> = {
      tryoutQuota: balanceAfter,
    };

    if (isCredit) {
      userUpdates.totalQuotaEarned = totalQuotaEarned + amount;
    }

    transaction.set(profileRef, userUpdates, { merge: true });
    transaction.set(txRef, {
      type: input.type,
      amount,
      balanceBefore,
      balanceAfter,
      refType: input.refType,
      refId: normalizedRefId,
      note: normalizeOptionalText(input.note),
      createdAt: serverTimestamp(),
    });

    return {
      transactionId: txRef.id,
      balanceBefore,
      balanceAfter,
    };
  });
};

export const activateTryoutForUser = async (input: ActivateTryoutInput): Promise<ActivateTryoutResult> => {
  const normalizedUid = requireText(input.uid, 'INVALID_UID');
  const normalizedTryoutId = requireText(input.tryoutId, 'INVALID_TRYOUT_ID');
  const quotaCost = toPositiveInteger(input.quotaCost ?? 1) ?? 1;
  const maxAttempts = toPositiveInteger(input.maxAttempts ?? 3) ?? 3;
  const db = getDbOrThrow();
  const profileRef = userDocRef(db, normalizedUid);
  const activeRef = activeTryoutDocRef(db, normalizedUid, normalizedTryoutId);
  const transactionsRef = quotaTransactionsCollectionRef(db, normalizedUid);
  const txRef = doc(transactionsRef);

  // Tarik daftar paket soal yang tersedia untuk Tryout ini
  const paketsRef = collection(db, 'tryouts', normalizedTryoutId, 'pakets');
  const paketsSnap = await getDocs(paketsRef);
  const availablePakets = paketsSnap.docs.map(d => d.id);
  
  // Acak urutan dan ambil sejumlah quotaCost
  const assignedPakets = [...availablePakets]
    .sort(() => 0.5 - Math.random())
    .slice(0, quotaCost);

  return runTransaction(db, async (transaction) => {
    const userSnapshot = await transaction.get(profileRef);

    if (!userSnapshot.exists()) {
      throw new Error('USER_NOT_FOUND');
    }

    const userProfile = userSnapshot.data();

    if (!userProfile.isActive) {
      throw new Error('USER_SUSPENDED');
    }

    const quotaBefore = toNonNegativeInteger(userProfile.tryoutQuota);
    const activeTryoutSnapshot = await transaction.get(activeRef);

    if (activeTryoutSnapshot.exists()) {
      return {
        activated: false,
        transactionId: null,
        quotaBefore,
        quotaAfter: quotaBefore,
      };
    }

    if (quotaBefore < quotaCost) {
      throw new Error('INSUFFICIENT_QUOTA');
    }

    const quotaAfter = quotaBefore - quotaCost;

    transaction.set(profileRef, { tryoutQuota: quotaAfter }, { merge: true });
    transaction.set(activeRef, {
      tryoutId: normalizedTryoutId,
      activatedAt: serverTimestamp(),
      quotaUsed: quotaCost,
      attemptCount: 0,
      maxAttempts,
      bestScore: null,
      bestSessionId: null,
      assignedPakets,
    });
    transaction.set(txRef, {
      type: 'debit',
      amount: quotaCost,
      balanceBefore: quotaBefore,
      balanceAfter: quotaAfter,
      refType: 'activation',
      refId: normalizedTryoutId,
      note: normalizeOptionalText(input.note) || 'Aktivasi tryout mandiri',
      createdAt: serverTimestamp(),
    });

    return {
      activated: true,
      transactionId: txRef.id,
      quotaBefore,
      quotaAfter,
    };
  });
};

/**
 * Menambah paket soal baru ke tryout yang SUDAH AKTIF.
 * Berbeda dengan activateTryoutForUser yang membuat dokumen baru,
 * fungsi ini menambahkan ke assignedPakets yang sudah ada.
 * Siswa boleh menukar semua sisa kuotanya sekaligus (tidak ada batas atas).
 */
export const addMorePaketsToActiveTryout = async (input: {
  uid: string;
  tryoutId: string;
  quotaCost: number;
}): Promise<{ added: number; quotaBefore: number; quotaAfter: number; newPakets: string[] }> => {
  const normalizedUid = requireText(input.uid, 'INVALID_UID');
  const normalizedTryoutId = requireText(input.tryoutId, 'INVALID_TRYOUT_ID');
  const quotaCost = toPositiveInteger(input.quotaCost ?? 1) ?? 1;
  const db = getDbOrThrow();

  const profileRef = userDocRef(db, normalizedUid);
  const activeRef = activeTryoutDocRef(db, normalizedUid, normalizedTryoutId);
  const transactionsRef = quotaTransactionsCollectionRef(db, normalizedUid);
  const txRef = doc(transactionsRef);

  // Tarik semua paket dari pool tryout ini
  const paketsRef = collection(db, 'tryouts', normalizedTryoutId, 'pakets');
  const paketsSnap = await getDocs(paketsRef);
  const allPaketIds = paketsSnap.docs.map(d => d.id);

  return runTransaction(db, async (transaction) => {
    const [userSnap, activeSnap] = await Promise.all([
      transaction.get(profileRef),
      transaction.get(activeRef),
    ]);

    if (!userSnap.exists()) throw new Error('USER_NOT_FOUND');
    if (!activeSnap.exists()) throw new Error('TRYOUT_NOT_ACTIVATED');

    const userProfile = userSnap.data();
    if (!userProfile.isActive) throw new Error('USER_SUSPENDED');

    const quotaBefore = toNonNegativeInteger(userProfile.tryoutQuota);
    if (quotaBefore < quotaCost) throw new Error('INSUFFICIENT_QUOTA');

    // Filter paket yang sudah dimiliki agar tidak duplikat
    const alreadyAssigned: string[] = activeSnap.data().assignedPakets || [];
    const available = allPaketIds.filter(id => !alreadyAssigned.includes(id));

    if (available.length === 0) {
      throw new Error('NO_MORE_PAKETS_AVAILABLE');
    }

    // Pilih secara acak sejumlah quotaCost (atau maksimal yang tersedia)
    const toAdd = Math.min(quotaCost, available.length);
    const newPakets = [...available].sort(() => 0.5 - Math.random()).slice(0, toAdd);
    const quotaAfter = quotaBefore - toAdd;

    // 1. Update assignedPakets di activeTryout (arrayUnion menambah tanpa duplikat)
    transaction.set(activeRef, { assignedPakets: arrayUnion(...newPakets) }, { merge: true });

    // 2. Potong kuota user
    transaction.set(profileRef, { tryoutQuota: quotaAfter }, { merge: true });

    // 3. Catat di quotaTransactions
    transaction.set(txRef, {
      type: 'debit',
      amount: toAdd,
      balanceBefore: quotaBefore,
      balanceAfter: quotaAfter,
      refType: 'activation',
      refId: normalizedTryoutId,
      note: `Tambah ${toAdd} paket soal ke tryout ${normalizedTryoutId}`,
      createdAt: serverTimestamp(),
    });

    return { added: toAdd, quotaBefore, quotaAfter, newPakets };
  });
};

export const grantEventAccess = async (input: GrantEventAccessInput) => {
  const normalizedUid = requireText(input.uid, 'INVALID_UID');
  const normalizedEventId = requireText(input.eventId, 'INVALID_EVENT_ID');
  const normalizedTransactionId = requireText(input.transactionId, 'INVALID_TX_ID');
  const maxAttempts = toPositiveInteger(input.maxAttempts ?? 1) ?? 1;
  const expiresAt = toTimestampOrNull(input.expiresAt) ?? null;
  const db = getDbOrThrow();
  const accessRef = eventAccessDocRef(db, normalizedUid, normalizedEventId);

  await setDoc(
    accessRef,
    {
      eventId: normalizedEventId,
      transactionId: normalizedTransactionId,
      activatedAt: serverTimestamp(),
      expiresAt,
      isExpired: false,
      attemptCount: 0,
      maxAttempts,
      bestScore: null,
    },
    { merge: true },
  );
};

export const getNextAttemptNumber = async (uid: string, sourceType: TryoutSourceType, sourceId: string) => {
  const normalizedUid = requireText(uid, 'INVALID_UID');
  const normalizedSourceId = requireText(sourceId, 'INVALID_SOURCE_ID');
  const db = getDbOrThrow();

  if (sourceType === 'mandiri') {
    const snapshot = await getDoc(activeTryoutDocRef(db, normalizedUid, normalizedSourceId));
    return snapshot.exists() ? toNonNegativeInteger(snapshot.data().attemptCount) + 1 : 1;
  }

  const snapshot = await getDoc(eventAccessDocRef(db, normalizedUid, normalizedSourceId));
  return snapshot.exists() ? toNonNegativeInteger(snapshot.data().attemptCount) + 1 : 1;
};

export const startTryoutSession = async (input: StartTryoutSessionInput) => {
  const normalizedUid = requireText(input.uid, 'INVALID_UID');
  const normalizedTryoutId = requireText(input.tryoutId, 'INVALID_TRYOUT_ID');
  const normalizedSourceId = requireText(input.sourceId, 'INVALID_SOURCE_ID');
  const attemptNumber = toPositiveInteger(input.attemptNumber);

  if (attemptNumber === null) {
    throw new Error('INVALID_ATTEMPT_NUMBER');
  }

  const db = getDbOrThrow();
  const sessionsRef = tryoutSessionsCollectionRef(db, normalizedUid);
  const sessionRef = input.sessionId ? doc(sessionsRef, requireText(input.sessionId, 'INVALID_SESSION_ID')) : doc(sessionsRef);

  await setDoc(sessionRef, {
    sessionId: sessionRef.id,
    tryoutId: normalizedTryoutId,
    paketId: input.paketId,
    sourceType: input.sourceType,
    sourceId: normalizedSourceId,
    attemptNumber,
    startedAt: serverTimestamp(),
    finishedAt: null,
    status: 'in_progress',
    answers: {},
    subtestScores: {},
    subtestTimings: {},
    totalScore: 0,
    timeUsedSeconds: 0,
    province: normalizeOptionalText(input.province),
  });

  return sessionRef.id;
};

export const finishTryoutSession = async (input: FinishTryoutSessionInput) => {
  const normalizedUid = requireText(input.uid, 'INVALID_UID');
  const normalizedSessionId = requireText(input.sessionId, 'INVALID_SESSION_ID');
  const db = getDbOrThrow();
  const sessionRef = tryoutSessionDocRef(db, normalizedUid, normalizedSessionId);

  return runTransaction(db, async (transaction) => {
    const sessionSnapshot = await transaction.get(sessionRef);
    if (!sessionSnapshot.exists()) {
      throw new Error('SESSION_NOT_FOUND');
    }
    const session = sessionSnapshot.data();

    // LAKUKAN SEMUA READ DI SINI (SEBELUM SET APAPUN)
    let sourceSnapshot = null;
    let sourceRef = null;
    if (session.sourceType === 'mandiri') {
      sourceRef = activeTryoutDocRef(db, normalizedUid, session.sourceId);
      sourceSnapshot = await transaction.get(sourceRef);
    } else {
      sourceRef = eventAccessDocRef(db, normalizedUid, session.sourceId);
      sourceSnapshot = await transaction.get(sourceRef);
    }

    const totalScore = toNonNegativeInteger(input.totalScore);
    const timeUsedSeconds = toNonNegativeInteger(input.timeUsedSeconds);
    const normalizedProvince = input.province !== undefined ? input.province.trim() : session.province;

    // 1. Write Session
    transaction.set(
      sessionRef,
      {
        status: input.status,
        finishedAt: serverTimestamp(),
        answers: input.answers,
        subtestScores: input.subtestScores,
        subtestTimings: input.subtestTimings,
        totalScore,
        timeUsedSeconds,
        province: normalizedProvince,
      },
      { merge: true },
    );

    // 2. Write Source (Update bestScore/attemptCount)
    const sourceData = sourceSnapshot.exists() ? sourceSnapshot.data() : null;
    const currentBestScore = sourceData?.bestScore;
    const shouldUpdateBestScore = currentBestScore === null || currentBestScore === undefined || totalScore > currentBestScore;

    if (session.sourceType === 'mandiri') {
      const activeSourceRef = sourceRef as ReturnType<typeof activeTryoutDocRef>;
      const activeSourceData = sourceData as ActiveTryoutDoc | null;
      const sourceUpdates: PartialWithFieldValue<ActiveTryoutDoc> = {
        tryoutId: session.tryoutId,
        quotaUsed: activeSourceData?.quotaUsed ?? 0,
        attemptCount: Math.max(toNonNegativeInteger(activeSourceData?.attemptCount ?? 0), toNonNegativeInteger(session.attemptNumber)),
        maxAttempts: activeSourceData?.maxAttempts ?? 3,
      };

      if (!sourceSnapshot.exists()) {
        sourceUpdates.activatedAt = serverTimestamp();
        sourceUpdates.bestScore = null;
        sourceUpdates.bestSessionId = null;
      }

      if (shouldUpdateBestScore) {
        sourceUpdates.bestScore = totalScore;
        sourceUpdates.bestSessionId = session.sessionId;
      }

      transaction.set(activeSourceRef, sourceUpdates, { merge: true });
    } else {
      const eventSourceRef = sourceRef as ReturnType<typeof eventAccessDocRef>;
      const eventSourceData = sourceData as EventAccessDoc | null;
      const sourceUpdates: PartialWithFieldValue<EventAccessDoc> = {
        eventId: session.sourceId,
        transactionId: eventSourceData?.transactionId ?? '',
        isExpired: eventSourceData?.isExpired ?? false,
        attemptCount: Math.max(toNonNegativeInteger(eventSourceData?.attemptCount ?? 0), toNonNegativeInteger(session.attemptNumber)),
        maxAttempts: eventSourceData?.maxAttempts ?? 1,
      };

      if (!sourceSnapshot.exists()) {
        sourceUpdates.activatedAt = serverTimestamp();
        sourceUpdates.expiresAt = null;
        sourceUpdates.bestScore = null;
      }

      if (shouldUpdateBestScore) {
        sourceUpdates.bestScore = totalScore;
      }

      transaction.set(eventSourceRef, sourceUpdates, { merge: true });
    }

    return {
      sessionId: session.sessionId,
      sourceType: session.sourceType,
      sourceId: session.sourceId,
      totalScore,
      status: input.status,
    };
  });
};

export const saveTryoutProgress = async (input: {
  uid: string;
  sessionId: string;
  answers: Record<string, number>;
  timeUsedSeconds: number;
}) => {
  const normalizedUid = requireText(input.uid, 'INVALID_UID');
  const normalizedSessionId = requireText(input.sessionId, 'INVALID_SESSION_ID');
  const db = getDbOrThrow();
  const sessionRef = tryoutSessionDocRef(db, normalizedUid, normalizedSessionId);

  await setDoc(
    sessionRef,
    {
      answers: input.answers,
      timeUsedSeconds: input.timeUsedSeconds,
      updatedAt: serverTimestamp(),
    } as any,
    { merge: true },
  );
};