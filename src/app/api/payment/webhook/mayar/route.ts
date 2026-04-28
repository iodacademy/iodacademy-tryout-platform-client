import { NextResponse } from 'next/server';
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
    console.log('[MAYAR-WEBHOOK] Event:', payload.event);
    console.log('[MAYAR-WEBHOOK] Data keys:', Object.keys(payload.data || {}));

    const { event, data } = payload;

    if (!event || !data) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    // Extract our metadata from extraData
    const extraData = data.extraData || {};
    const orderId = extraData.orderId;
    const uid = extraData.uid;
    const packageId = extraData.packageId;
    const activePeriod = extraData.activePeriod;

    console.log('[MAYAR-WEBHOOK] extraData:', { orderId, uid, packageId, activePeriod });

    if (!orderId || !uid) {
      console.error('[MAYAR-WEBHOOK] Missing orderId or uid in extraData');
      return NextResponse.json({ error: 'Missing required extraData fields' }, { status: 400 });
    }

    // Handle payment events
    if (event === 'payment.received') {
      console.log('[MAYAR-WEBHOOK] Payment received! Processing...');
      await processPaymentSuccess({ orderId, uid, packageId, activePeriod });
      console.log('[MAYAR-WEBHOOK] ✅ Payment processed successfully');
    } else if (['payment.failed', 'payment.expired', 'payment.cancelled'].includes(event)) {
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
