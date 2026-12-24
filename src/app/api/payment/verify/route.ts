import { NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase/firebaseAdmin';
import { processPaymentSuccess } from '@/lib/payment/paymentGateway';
import { verifyMayarPaymentStatus } from '@/lib/payment/mayarHelper';

/**
 * POST /api/payment/verify
 * Called from /payment-success page after Mayar redirects user back.
 * Verifies the actual payment status directly with Mayar API before settling.
 */
export async function POST(req: Request) {
  try {
    const { orderId } = await req.json();

    if (!orderId) {
      return NextResponse.json({ error: 'orderId is required' }, { status: 400 });
    }

    console.log('[VERIFY] Checking transaction:', orderId);

    const adminDb = getAdminDb();
    const txRef = adminDb.collection('transactions').doc(orderId);
    const txSnap = await txRef.get();

    if (!txSnap.exists) {
      return NextResponse.json({ error: 'Transaction not found' }, { status: 404 });
    }

    const txData = txSnap.data()!;

    // If already settled, just return success (idempotent)
    if (txData.status === 'settlement' || txData.status === 'success') {
      console.log('[VERIFY] Already settled:', orderId);
      return NextResponse.json({ status: 'already_settled', gateway: txData.gateway });
    }

    // Only process Mayar transactions here (Midtrans uses its own webhook)
    if (txData.gateway !== 'mayar') {
      return NextResponse.json({ status: 'skipped', reason: 'not_mayar' });
    }

    // Only process if it's a pending Mayar transaction
    if (txData.status !== 'pending') {
      return NextResponse.json({ status: 'skipped', reason: `status_is_${txData.status}` });
    }

    const uid = txData.uid;
    const packageId = txData.packageId;
    const activePeriod = txData.activePeriod;
    const mayarInvoiceId = txData.mayarInvoiceId;
    const mayarTransactionId = txData.mayarTransactionId;

    if (!uid) {
      return NextResponse.json({ error: 'Missing uid in transaction' }, { status: 400 });
    }

    if (!mayarInvoiceId && !mayarTransactionId) {
      return NextResponse.json({ error: 'Missing mayarInvoiceId / mayarTransactionId in transaction' }, { status: 400 });
    }

    const mode = txData.gatewayMode === 'production' ? 'production' : 'sandbox';
    const verification = await verifyMayarPaymentStatus({
      mayarInvoiceId,
      mayarTransactionId,
      expectedAmount: txData.amount,
      mode,
    });

    if (!verification.paid) {
      console.warn('[VERIFY] Payment not confirmed by Mayar:', orderId, verification.status);
      return NextResponse.json(
        {
          status: 'unpaid',
          mayarStatus: verification.status,
          error: 'Pembayaran belum dikonfirmasi lunas oleh Mayar',
        },
        { status: 402 }
      );
    }

    console.log('[VERIFY] Processing verified payment success for orderId:', orderId, 'uid:', uid);

    await processPaymentSuccess({ orderId, uid, packageId, activePeriod });

    console.log('[VERIFY] ✅ Payment verified and processed:', orderId);
    return NextResponse.json({ status: 'ok', message: 'Diamond added successfully' });

  } catch (error: any) {
    console.error('[VERIFY] ❌ Error:', error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
