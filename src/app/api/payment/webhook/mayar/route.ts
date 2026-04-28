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
  const adminDb = getAdminDb();
  const debugRef = adminDb.collection('_webhook_debug').doc();

  try {
    const rawText = await req.text();
    let payload: any = {};

    try {
      payload = JSON.parse(rawText);
    } catch {
      // Save raw text for debugging
      await debugRef.set({
        raw: rawText,
        error: 'Failed to parse JSON',
        receivedAt: new Date().toISOString(),
      });
      return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
    }

    // ✅ Log EVERYTHING to Firestore for debugging — visible in Firebase Console
    await debugRef.set({
      receivedAt: new Date().toISOString(),
      event: payload.event || null,
      dataKeys: Object.keys(payload.data || {}),
      extraData: payload.data?.extraData || null,
      dataId: payload.data?.id || null,
      dataTransactionId: payload.data?.transactionId || null,
      fullPayload: payload,
    });

    console.log('[MAYAR-WEBHOOK] Saved debug log:', debugRef.id);
    console.log('[MAYAR-WEBHOOK] FULL PAYLOAD:', JSON.stringify(payload, null, 2));

    const { event, data } = payload;

    if (!event || !data) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    // Extract extraData
    const extraData = data.extraData || data.extra_data || {};
    console.log('[MAYAR-WEBHOOK] extraData:', JSON.stringify(extraData));

    // Try multiple possible field names for orderId
    let orderId = extraData.orderId || extraData.noCustomer || null;
    const uid = extraData.uid || null;
    const packageId = extraData.packageId || extraData.idProd || null;
    const activePeriod = extraData.activePeriod || null;
    const mayarTxId = data.id || data.transactionId || null;

    console.log('[MAYAR-WEBHOOK] Resolved:', { orderId, uid, packageId, mayarTxId });

    // FALLBACK: Find transaction by mayarTransactionId
    if (!orderId && mayarTxId) {
      console.log('[MAYAR-WEBHOOK] Searching by mayarTransactionId:', mayarTxId);
      const txQuery = await adminDb.collection('transactions')
        .where('mayarTransactionId', '==', mayarTxId)
        .limit(1)
        .get();

      if (!txQuery.empty) {
        orderId = txQuery.docs[0].id;
        console.log('[MAYAR-WEBHOOK] Found via mayarTransactionId! orderId:', orderId);
      }
    }

    // Update debug log with resolved values
    await debugRef.update({
      resolvedOrderId: orderId,
      resolvedUid: uid,
      resolvedMayarTxId: mayarTxId,
    });

    if (!orderId) {
      console.error('[MAYAR-WEBHOOK] ❌ Cannot resolve orderId');
      await debugRef.update({ processingError: 'Cannot resolve orderId' });
      return NextResponse.json({ status: 'skipped', reason: 'missing orderId' });
    }

    if (event === 'payment.received' || event === 'payment.paid') {
      let resolvedUid = uid;
      if (!resolvedUid) {
        const txSnap = await adminDb.collection('transactions').doc(orderId).get();
        if (txSnap.exists) {
          resolvedUid = txSnap.data()?.uid;
          console.log('[MAYAR-WEBHOOK] Resolved uid from tx doc:', resolvedUid);
        }
      }

      if (!resolvedUid) {
        await debugRef.update({ processingError: 'Cannot resolve uid' });
        return NextResponse.json({ error: 'Missing uid' }, { status: 400 });
      }

      await processPaymentSuccess({ orderId, uid: resolvedUid, packageId, activePeriod });
      await debugRef.update({ processingResult: 'success', processedAt: new Date().toISOString() });
      console.log('[MAYAR-WEBHOOK] ✅ Payment processed!');

    } else if (['payment.failed', 'payment.expired', 'payment.cancelled', 'invoice.expired'].includes(event)) {
      await processPaymentFailure(orderId);
      await debugRef.update({ processingResult: 'failed', processedAt: new Date().toISOString() });

    } else {
      console.log('[MAYAR-WEBHOOK] Unhandled event:', event);
      await debugRef.update({ processingResult: 'unhandled_event' });
    }

    return NextResponse.json({ status: 'ok' });

  } catch (error: any) {
    console.error('[MAYAR-WEBHOOK] ❌ FATAL ERROR:', error.message);
    try {
      await debugRef.update({ processingError: error.message, stack: error.stack });
    } catch {}
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
