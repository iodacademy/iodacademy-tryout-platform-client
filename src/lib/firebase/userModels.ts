import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'user';
export type TryoutSourceType = 'mandiri' | 'event';
export type TryoutSessionStatus = 'in_progress' | 'finished' | 'timeout';
export type QuotaTransactionType = 'credit' | 'debit';
export type QuotaTransactionRefType = 'purchase' | 'activation' | 'expiration';

export interface UserProfileDoc {
  uid: string;
  name: string;
  email: string;
  photoURL: string;
  role: UserRole;
  city: string;
  province: string;
  institution: string;
  tryoutQuota: number;
  totalQuotaEarned: number;
  diamondBalance: number;
  isActive: boolean;
  createdAt: Timestamp;
  quotaExpiryDate: Timestamp | null;
}

export interface ActiveTryoutDoc {
  tryoutId: string;
  activatedAt: Timestamp;
  quotaUsed: number;
  attemptCount: number;
  maxAttempts: number;
  bestScore: number | null;
  bestSessionId: string | null;
  assignedPakets: string[];
}

export interface EventAccessDoc {
  eventId: string;
  transactionId: string;
  activatedAt: Timestamp;
  expiresAt: Timestamp | null;
  isExpired: boolean;
  attemptCount: number;
  maxAttempts: number;
  bestScore: number | null;
}

export interface TryoutSessionDoc {
  sessionId: string;
  tryoutId: string;
  paketId: string;
  sourceType: TryoutSourceType;
  sourceId: string;
  attemptNumber: number;
  startedAt: Timestamp;
  finishedAt: Timestamp | null;
  status: TryoutSessionStatus;
  answers: Record<string, number>;
  subtestScores: Record<string, number>;
  subtestTimings: Record<string, number>;
  totalScore: number;
  timeUsedSeconds: number;
  province: string;
  updatedAt?: Timestamp;
}

export interface QuotaTransactionDoc {
  type: QuotaTransactionType;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  refType: QuotaTransactionRefType;
  refId: string;
  note: string;
  createdAt: Timestamp;
}

export interface GoogleUserSeed {
  uid: string;
  name: string;
  email: string;
  photoURL: string;
}

export interface UserProfileUpdateInput {
  name?: string;
  city?: string;
  province?: string;
  institution?: string;
  isActive?: boolean;
  quotaExpiryDate?: Timestamp | Date | null;
}

export interface QuotaMutationInput {
  uid: string;
  type: QuotaTransactionType;
  amount: number;
  refType: QuotaTransactionRefType;
  refId: string;
  note?: string;
  transactionId?: string;
}

export interface ActivateTryoutInput {
  uid: string;
  tryoutId: string;
  quotaCost?: number;
  maxAttempts?: number;
  note?: string;
}

export interface GrantEventAccessInput {
  uid: string;
  eventId: string;
  transactionId: string;
  expiresAt?: Timestamp | Date | null;
  maxAttempts?: number;
}

export interface StartTryoutSessionInput {
  uid: string;
  tryoutId: string;
  paketId: string;
  sourceType: TryoutSourceType;
  sourceId: string;
  attemptNumber: number;
  province?: string;
  sessionId?: string;
}

export interface FinishTryoutSessionInput {
  uid: string;
  sessionId: string;
  status: Extract<TryoutSessionStatus, 'finished' | 'timeout'>;
  answers: Record<string, number>;
  subtestScores: Record<string, number>;
  subtestTimings: Record<string, number>;
  totalScore: number;
  timeUsedSeconds: number;
  province?: string;
}

export interface QuotaMutationResult {
  transactionId: string;
  balanceBefore: number;
  balanceAfter: number;
}

export interface ActivateTryoutResult {
  activated: boolean;
  transactionId: string | null;
  quotaBefore: number;
  quotaAfter: number;
}