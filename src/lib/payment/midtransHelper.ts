import { getAdminDb } from '@/lib/firebase/firebaseAdmin';
// @ts-ignore
import midtransClient from 'midtrans-client';
import { CheckoutResult, generateOrderId, savePendingTransaction } from './paymentGateway';

/**
 * Get Midtrans server/client keys based on mode.
 */
export function getMidtransKeys(mode: 'sandbox' | 'production') {
  const isProduction = mode === 'production';
  return {
    isProduction,
    serverKey: isProduction
      ? process.env.MIDTRANS_PRODUCTION_SERVER_KEY
      : process.env.MIDTRANS_SANDBOX_SERVER_KEY,
    clientKey: isProduction
      ? process.env.NEXT_PUBLIC_MIDTRANS_PRODUCTION_CLIENT_KEY
      : process.env.NEXT_PUBLIC_MIDTRANS_SANDBOX_CLIENT_KEY,
  };
}

/**
 * Create a Midtrans Snap checkout session.
 * Returns a popup-type result with the snap token.
 */
export async function createMidtransCheckout(params: {
  packageId: string;
  uid: string;
  userEmail: string;
  userName: string;
  mode: 'sandbox' | 'production';
}): Promise<CheckoutResult> {
  const adminDb = getAdminDb();
  const pkgSnap = await adminDb.collection('packages').doc(params.packageId).get();

  if (!pkgSnap.exists) {
    throw new Error('Package not found');
  }

  const pkgData = pkgSnap.data()!;
  const price = pkgData.price || 0;
  const { isProduction, serverKey, clientKey } = getMidtransKeys(params.mode);

  if (!serverKey) {
    throw new Error(`Midtrans ${params.mode} server key tidak dikonfigurasi di server.`);
  }

  const snap = new midtransClient.Snap({
    isProduction,
    serverKey,
    clientKey,
  });

  const orderId = generateOrderId(params.uid, 'midtrans');

  const transaction = await snap.createTransaction({
    transaction_details: {
      order_id: orderId,
      gross_amount: price,
    },
    customer_details: {
      first_name: params.userName || 'Siswa',
      email: params.userEmail || 'siswa@example.com',
    },
    item_details: [{
      id: pkgData.midtransItemId || params.packageId,
      price: price,
      quantity: 1,
      name: pkgData.name || 'Paket Tryout',
    }],
    custom_field1: params.uid,
    custom_field2: params.packageId,
    custom_field3: pkgData.activePeriod || '6 Bulan',
  });

  // Save pending transaction
  await savePendingTransaction({
    orderId,
    uid: params.uid,
    userName: params.userName,
    userEmail: params.userEmail,
    packageId: params.packageId,
    packageName: pkgData.name,
    amount: price,
    quotaAmount: pkgData.quotaAmount || 1,
    activePeriod: pkgData.activePeriod || '6 Bulan',
    gateway: 'midtrans',
    gatewayMode: params.mode,
    snapToken: transaction.token,
  });

  return {
    type: 'popup',
    gateway: 'midtrans',
    orderId,
    token: transaction.token,
    midtransMode: params.mode,
  };
}
