import { NextResponse } from 'next/server';
import { getPaymentConfig } from '@/lib/payment/paymentGateway';
import { createMidtransCheckout } from '@/lib/payment/midtransHelper';
import { createMayarCheckout } from '@/lib/payment/mayarHelper';

export async function POST(req: Request) {
  try {
    const { packageId, uid, userEmail, userName, userPhone } = await req.json();

    if (!packageId || !uid) {
      return NextResponse.json({ error: 'Missing parameters' }, { status: 400 });
    }

    // Read active gateway config from Firestore
    const config = await getPaymentConfig();
    const gateway = config.activeGateway;

    console.log('[CHECKOUT] Gateway:', gateway, 'Mode:', config[gateway].mode);

    let result;

    if (gateway === 'mayar') {
      result = await createMayarCheckout({
        packageId,
        uid,
        userEmail,
        userName,
        userPhone,
        mode: config.mayar.mode,
      });
    } else {
      // Default: Midtrans
      result = await createMidtransCheckout({
        packageId,
        uid,
        userEmail,
        userName,
        mode: config.midtrans.mode,
      });
    }

    return NextResponse.json(result);

  } catch (error: any) {
    console.error('[CHECKOUT] Error:', error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
