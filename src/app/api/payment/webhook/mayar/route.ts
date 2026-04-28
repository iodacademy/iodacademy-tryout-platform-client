import { NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase/firebaseAdmin';
import { processPaymentSuccess, processPaymentFailure } from '@/lib/payment/paymentGateway';

export async function GET() {
  return NextResponse.json({
    status: 'Mayar webhook endpoint is reachable',
    timestamp: new Date().toISOString()
  });
}

export async function POST(req: Request) {
  console.log('[MAYAR-WEBHOOK] ====== INCOMING WEBHOOK ======');
  try {
    const payload = await req.json();

    // Log the FULL payload so we can debug field names from Mayar
    console.log('[MAYAR-WEBHOOK] FULL PAYLOAD:', JSON.stringify(payload, null, 2));

    const { event, data } = payload;

    if (!event || !data) {
      console.error('[MAYAR-WEBHOOK] Invalid payload - missing event or data');
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    console.log('[MAYAR-WEBHOOK] Event:', event);

    // Extract extraData - Mayar may return it under different keys
    const extraData = data.extraData || data.extra_data || {};
    console.log('[MAYAR-WEBHOOK] extraData received:', JSON.stringify(extraData));

    // Try multiple possible field names for orderId
    // Priority: custom orderId > Mayar standard noCustomer field > null
    let orderId = extraData.orderId || extraData.noCustomer || null;
    const uid = extraData.uid || null;
    const packageId = extraData.packageId || extraData.idProd || null;
    const activePeriod = extraData.activePeriod || null;

    // Mayar transaction ID from the webhook data itself
    const mayarTxId = data.id || data.transactionId || null;

    console.log('[MAYAR-WEBHOOK] Extracted:', { orderId, uid, packageId, activePeriod, mayarTxId });

    // FALLBACK: If orderId not in extraData, try to find transaction by mayarTransactionId
    if (!orderId && mayarTxId) {
      console.log('[MAYAR-WEBHOOK] orderId missing from extraData, searching by mayarTransactionId:', mayarTxId);
      const adminDb = getAdminDb();
      const txQuery = await adminDb.collection('transactions')
        .where('mayarTransactionId', '==', mayarTxId)
        .limit(1)
        .get();

      if (!txQuery.empty) {
        const txDoc = txQuery.docs[0];
        orderId = txDoc.id;
        console.log('[MAYAR-WEBHOOK] Found transaction by mayarTransactionId! orderId:', orderId);
      } else {
        console.error('[MAYAR-WEBHOOK] Transaction not found by mayarTransactionId either:', mayarTxId);
      }
    }

    if (!orderId) {
      console.error('[MAYAR-WEBHOOK] ❌ Cannot find orderId from any source. Full extraData:', JSON.stringify(extraData));
      // Return 200 to prevent Mayar from retrying (we can't process without orderId)
      return NextResponse.json({ status: 'skipped', reason: 'missing orderId' });
    }

    // Handle payment events
    if (event === 'payment.received' || event === 'payment.paid') {
      console.log('[MAYAR-WEBHOOK] ✅ Payment received! Processing orderId:', orderId);

      // If uid is missing from extraData, try to fetch from transaction document
      let resolvedUid = uid;
      if (!resolvedUid && orderId) {
        const adminDb = getAdminDb();
        const txSnap = await adminDb.collection('transactions').doc(orderId).get();
        if (txSnap.exists) {
          resolvedUid = txSnap.data()?.uid;
          console.log('[MAYAR-WEBHOOK] Resolved uid from transaction doc:', resolvedUid);
        }
      }

      if (!resolvedUid) {
        console.error('[MAYAR-WEBHOOK] ❌ Cannot resolve uid for orderId:', orderId);
        return NextResponse.json({ error: 'Missing uid' }, { status: 400 });
      }

      await processPaymentSuccess({ orderId, uid: resolvedUid, packageId, activePeriod });
      console.log('[MAYAR-WEBHOOK] ✅ Payment processed successfully!');

    } else if (['payment.failed', 'payment.expired', 'payment.cancelled', 'invoice.expired'].includes(event)) {
      console.log('[MAYAR-WEBHOOK] Payment failed/expired/cancelled. Marking as failed...');
      await processPaymentFailure(orderId);

    } else {
      console.log('[MAYAR-WEBHOOK] Unhandled event type:', event, '- skipping');
    }

    console.log('[MAYAR-WEBHOOK] ====== WEBHOOK COMPLETE ======');
    return NextResponse.json({ status: 'ok' });

  } catch (error: any) {
    console.error('[MAYAR-WEBHOOK] ❌ FATAL ERROR:', error.message, error.stack);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
