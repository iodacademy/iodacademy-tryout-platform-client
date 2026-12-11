import { NextResponse } from 'next/server';
import { requireAuthenticatedUser } from '@/lib/auth/serverAuth';
import { getPaymentConfig } from '@/lib/payment/paymentGateway';
import { createMidtransCheckout } from '@/lib/payment/midtransHelper';
import { createMayarCheckout } from '@/lib/payment/mayarHelper';

export async function POST(req: Request) {
  try {
    const authUser = await requireAuthenticatedUser(req);
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized: silakan login terlebih dahulu.' }, { status: 401 });
    }

    const { packageId, uid: bodyUid, userEmail, userName, userPhone } = await req.json();

    if (!packageId) {
      return NextResponse.json({ error: 'Missing packageId' }, { status: 400 });
    }

    if (bodyUid && bodyUid !== authUser.uid) {
      return NextResponse.json({ error: 'Forbidden: uid tidak sesuai sesi login.' }, { status: 403 });
    }

    const uid = authUser.uid;
    const resolvedEmail = authUser.email || userEmail || 'siswa@example.com';

    // Read active gateway config from Firestore
    const config = await getPaymentConfig();
    const gateway = config.activeGateway;

    console.log('[CHECKOUT] Gateway:', gateway, 'Mode:', config[gateway].mode);

    let result;

    if (gateway === 'mayar') {
      result = await createMayarCheckout({
        packageId,
        uid,
        userEmail: resolvedEmail,
        userName,
        userPhone,
        mode: config.mayar.mode,
      });
    } else {
      // Default: Midtrans
      result = await createMidtransCheckout({
        packageId,
        uid,
        userEmail: resolvedEmail,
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
