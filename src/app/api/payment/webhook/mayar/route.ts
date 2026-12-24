import { NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase/firebaseAdmin';
import { processPaymentSuccess, processPaymentFailure } from '@/lib/payment/paymentGateway';
import { verifyMayarWebhookRequest, verifyMayarPaymentStatus } from '@/lib/payment/mayarHelper';

export async function GET() {
  return NextResponse.json({
    status: 'Mayar webhook endpoint is reachable',
    timestamp: new Date().toISOString()
  });
}

export async function POST(req: Request) {
  console.log('[MAYAR-WEBHOOK] ====== INCOMING WEBHOOK ======');
  try {
    const rawBody = await req.text();

    if (!verifyMayarWebhookRequest(req, rawBody)) {
      console.warn('[MAYAR-WEBHOOK] Unauthorized webhook signature/token');
      return NextResponse.json({ error: 'Unauthorized webhook' }, { status: 401 });
    }

    let payload: any;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
    }

    const { event, data } = payload;
    console.log('[MAYAR-WEBHOOK] Event:', event, '| TxId:', data?.transactionId || data?.id);

    if (!event || !data) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    // Real Mayar webhook for Invoice payments does NOT include extraData.
    // Match against mayarTransactionId first, then fall back to mayarInvoiceId.
    const mayarTxId = data.transactionId || data.id || null;
    const mayarInvId = data.invoiceId || data.paymentLinkId || data.id || null;

    if (!mayarTxId && !mayarInvId) {
      console.error('[MAYAR-WEBHOOK] No transactionId or invoiceId in payload');
      return NextResponse.json({ status: 'skipped', reason: 'no transactionId' });
    }

    const adminDb = getAdminDb();
    let txQuery = mayarTxId
      ? await adminDb.collection('transactions').where('mayarTransactionId', '==', mayarTxId).limit(1).get()
      : null;

    if ((!txQuery || txQuery.empty) && mayarInvId) {
      txQuery = await adminDb.collection('transactions').where('mayarInvoiceId', '==', mayarInvId).limit(1).get();
    }

    if (!txQuery || txQuery.empty) {
      console.log('[MAYAR-WEBHOOK] No matching transaction found for mayarTxId:', mayarTxId, 'mayarInvId:', mayarInvId, '- might be from other project, ignoring.');
      // Return 200 so Mayar doesn't retry (this might be a webhook for another project)
      return NextResponse.json({ status: 'ok', note: 'transaction not found, ignored' });
    }

    const txDoc = txQuery.docs[0];
    const orderId = txDoc.id;
    const txData = txDoc.data();

    console.log('[MAYAR-WEBHOOK] Found transaction! orderId:', orderId, 'currentStatus:', txData.status);

    // Handle payment events
    if (event === 'payment.received' || event === 'payment.paid') {
      const uid = txData.uid;
      const packageId = txData.packageId;
      const activePeriod = txData.activePeriod;

      if (!uid) {
        console.error('[MAYAR-WEBHOOK] No uid in transaction:', orderId);
        return NextResponse.json({ error: 'Missing uid' }, { status: 400 });
      }

      const mode = txData.gatewayMode === 'production' ? 'production' : 'sandbox';
      const verification = await verifyMayarPaymentStatus({
        mayarInvoiceId: txData.mayarInvoiceId || mayarInvId || undefined,
        mayarTransactionId: txData.mayarTransactionId || mayarTxId || undefined,
        expectedAmount: txData.amount,
        mode,
      });

      if (!verification.paid) {
        console.warn('[MAYAR-WEBHOOK] Mayar API did not confirm payment:', orderId, verification.status);
        return NextResponse.json({ error: 'Payment not verified with Mayar' }, { status: 400 });
      }

      await processPaymentSuccess({ orderId, uid, packageId, activePeriod });
      console.log('[MAYAR-WEBHOOK] ✅ Diamond added for uid:', uid, 'orderId:', orderId);

    } else if (['payment.failed', 'payment.expired', 'payment.cancelled', 'invoice.expired'].includes(event)) {
      await processPaymentFailure(orderId);
      console.log('[MAYAR-WEBHOOK] Transaction marked as failed:', orderId);

    } else {
      console.log('[MAYAR-WEBHOOK] Unhandled event:', event, '- skipping');
    }

    console.log('[MAYAR-WEBHOOK] ====== WEBHOOK COMPLETE ======');
    return NextResponse.json({ status: 'ok' });

  } catch (error: any) {
    console.error('[MAYAR-WEBHOOK] ❌ FATAL ERROR:', error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
