import { getAdminDb } from '@/lib/firebase/firebaseAdmin';
import * as admin from 'firebase-admin';

export type PaymentGateway = 'midtrans' | 'mayar';
export type CheckoutType = 'popup' | 'redirect';

export interface CheckoutResult {
  type: CheckoutType;
  gateway: PaymentGateway;
  orderId: string;
  // Midtrans specific
  token?: string;
  midtransMode?: string;
  // Mayar specific
  invoiceUrl?: string;
}

export interface PaymentConfig {
  activeGateway: PaymentGateway;
  midtrans: { mode: 'sandbox' | 'production' };
  mayar: { mode: 'sandbox' | 'production' };
}

/**
 * Reads the active payment configuration from Firestore.
 * Falls back to Midtrans sandbox if no config exists.
 */
export async function getPaymentConfig(): Promise<PaymentConfig> {
  const adminDb = getAdminDb();

  // Try new unified config first
  const paymentSnap = await adminDb.collection('settings').doc('payment').get();
  if (paymentSnap.exists) {
    const data = paymentSnap.data()!;
    return {
      activeGateway: data.activeGateway || 'midtrans',
      midtrans: { mode: data.midtrans?.mode || 'sandbox' },
      mayar: { mode: data.mayar?.mode || 'sandbox' },
    };
  }

  // Fallback: read legacy midtrans config
  const midtransSnap = await adminDb.collection('settings').doc('midtrans').get();
  const midtransMode = midtransSnap.exists ? (midtransSnap.data()?.mode || 'sandbox') : 'sandbox';

  return {
    activeGateway: 'midtrans',
    midtrans: { mode: midtransMode as 'sandbox' | 'production' },
    mayar: { mode: 'sandbox' },
  };
}

/**
 * Generate a unique order ID for tracking transactions.
 */
export function generateOrderId(uid: string, gateway: PaymentGateway): string {
  const prefix = gateway === 'mayar' ? 'MYR' : 'ORDER';
  return `${prefix}-${uid.substring(0, 5)}-${Date.now()}`;
}

/**
 * Save a pending transaction to Firestore.
 * This is shared by both Midtrans and Mayar checkout flows.
 */
export async function savePendingTransaction(params: {
  orderId: string;
  uid: string;
  userName?: string;
  userEmail?: string;
  packageId: string;
  packageName: string;
  amount: number;
  quotaAmount: number;
  activePeriod: string;
  gateway: PaymentGateway;
  gatewayMode: string;
  snapToken?: string;
  invoiceUrl?: string;
  mayarInvoiceId?: string;
  mayarTransactionId?: string;
}) {
  const adminDb = getAdminDb();
  await adminDb.collection('transactions').doc(params.orderId).set({
    orderId: params.orderId,
    uid: params.uid,
    // Buyer identity — stored at creation so admin can see without extra lookups
    userName: params.userName || '',
    userEmail: params.userEmail || '',
    packageId: params.packageId,
    packageName: params.packageName,
    amount: params.amount,
    status: 'pending',
    quotaAmount: params.quotaAmount,
    activePeriod: params.activePeriod,
    gateway: params.gateway,
    gatewayMode: params.gatewayMode,
    // Gateway-specific fields
    ...(params.snapToken && { snapToken: params.snapToken }),
    ...(params.invoiceUrl && { invoiceUrl: params.invoiceUrl }),
    ...(params.mayarInvoiceId && { mayarInvoiceId: params.mayarInvoiceId }),
    ...(params.mayarTransactionId && { mayarTransactionId: params.mayarTransactionId }),
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });
}

/**
 * Shared logic for processing a successful payment.
 * Called by both Midtrans and Mayar webhook handlers.
 */
export async function processPaymentSuccess(params: {
  orderId: string;
  uid: string;
  packageId: string;
  activePeriod?: string;
}) {
  const adminDb = getAdminDb();
  const txRef = adminDb.collection('transactions').doc(params.orderId);

  await adminDb.runTransaction(async (transaction) => {
    const txSnap = await transaction.get(txRef);
    if (!txSnap.exists) {
      console.error('[PAYMENT] Transaction not found:', params.orderId);
      throw new Error('Transaction not found');
    }

    const txData = txSnap.data()!;
    console.log('[PAYMENT] Transaction found. Current status:', txData.status, 'uid:', txData.uid);

    // Idempotency: skip if already settled
    if (txData.status === 'settlement' || txData.status === 'success') {
      console.log('[PAYMENT] Already settled, skipping...');
      return;
    }

    const transactionUid = params.uid || txData.uid;
    if (!transactionUid) {
      console.error('[PAYMENT] No UID found for transaction');
      throw new Error('No UID found');
    }

    // Read user data first (before any writes)
    const userRef = adminDb.collection('users').doc(transactionUid);
    const userSnap = await transaction.get(userRef);

    // Write: Update transaction status
    transaction.update(txRef, {
      status: 'settlement',
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    // Write: Update user quota if user exists
    if (userSnap.exists) {
      const userData = userSnap.data()!;
      const currentQuota = userData.tryoutQuota || 0;
      const quotaToAdd = txData.quotaAmount || 1;

      // Parse activePeriod (e.g. "6 Bulan", "1 Tahun", "30 Hari")
      let monthsToAdd = 0;
      let daysToAdd = 0;
      const periodLower = (params.activePeriod || txData.activePeriod || '6 Bulan').toLowerCase();

      if (periodLower.includes('bulan')) {
        monthsToAdd = parseInt(periodLower) || 6;
      } else if (periodLower.includes('tahun')) {
        monthsToAdd = (parseInt(periodLower) || 1) * 12;
      } else if (periodLower.includes('hari')) {
        daysToAdd = parseInt(periodLower) || 30;
      } else {
        monthsToAdd = 6;
      }

      const currentExpiry = userData.quotaExpiryDate ? userData.quotaExpiryDate.toDate() : new Date();
      const newExpiry = new Date(Math.max(Date.now(), currentExpiry.getTime()));

      if (monthsToAdd > 0) newExpiry.setMonth(newExpiry.getMonth() + monthsToAdd);
      if (daysToAdd > 0) newExpiry.setDate(newExpiry.getDate() + daysToAdd);

      transaction.update(userRef, {
        tryoutQuota: currentQuota + quotaToAdd,
        totalQuotaEarned: (userData.totalQuotaEarned || 0) + quotaToAdd,
        quotaExpiryDate: admin.firestore.Timestamp.fromDate(newExpiry),
      });
      console.log('[PAYMENT] ✅ User quota updated! New quota:', currentQuota + quotaToAdd);

      // Write quota transaction log
      const quotaLogRef = adminDb.collection('users').doc(transactionUid).collection('quotaTransactions').doc();
      transaction.set(quotaLogRef, {
        type: 'credit',
        amount: quotaToAdd,
        balanceBefore: currentQuota,
        balanceAfter: currentQuota + quotaToAdd,
        refType: 'purchase',
        refId: params.orderId,
        note: `Pembelian ${txData.packageName || 'Paket Tryout'}`,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      console.log('[PAYMENT] ✅ Quota transaction log created');
    } else {
      console.warn('[PAYMENT] ⚠️ User not found:', transactionUid);
    }
  });
}

/**
 * Mark a transaction as failed.
 */
export async function processPaymentFailure(orderId: string) {
  const adminDb = getAdminDb();
  await adminDb.collection('transactions').doc(orderId).update({
    status: 'failed',
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  });
}
