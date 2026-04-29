import { getAdminDb } from '@/lib/firebase/firebaseAdmin';
import { CheckoutResult, generateOrderId, savePendingTransaction } from './paymentGateway';

/**
 * Get the Mayar API key based on mode.
 */
function getMayarApiKey(mode: 'sandbox' | 'production'): string {
  const key = mode === 'production'
    ? process.env.MAYAR_PRODUCTION_API_KEY
    : process.env.MAYAR_SANDBOX_API_KEY;
  
  if (!key) {
    throw new Error(`Mayar ${mode} API key tidak dikonfigurasi di server.`);
  }
  return key;
}

/**
 * Get the Mayar API base URL based on mode.
 */
function getMayarBaseUrl(mode: 'sandbox' | 'production'): string {
  return mode === 'production'
    ? 'https://api.mayar.id'
    : 'https://api.mayar.club';
}

/**
 * Create a Mayar invoice checkout session.
 * Returns a redirect-type result with the invoice URL.
 */
export async function createMayarCheckout(params: {
  packageId: string;
  uid: string;
  userEmail: string;
  userName: string;
  userPhone?: string;
  mode: 'sandbox' | 'production';
}): Promise<CheckoutResult> {
  const adminDb = getAdminDb();
  const pkgSnap = await adminDb.collection('packages').doc(params.packageId).get();

  if (!pkgSnap.exists) {
    throw new Error('Package not found');
  }

  const pkgData = pkgSnap.data()!;
  const price = pkgData.price || 0;
  const apiKey = getMayarApiKey(params.mode);
  const baseUrl = getMayarBaseUrl(params.mode);
  const orderId = generateOrderId(params.uid, 'mayar');

  // Determine redirect URL based on environment
  const appBaseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://tryoutin.iodacademy.id';
  const redirectUrl = `${appBaseUrl}/payment-success?orderId=${orderId}`;

  // Set expiry to 24 hours from now
  const expiredAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  const invoicePayload = {
    name: params.userName || 'Siswa',
    email: params.userEmail || 'siswa@example.com',
    mobile: params.userPhone || '08000000000',
    redirectUrl,
    description: `Pembelian ${pkgData.name || 'Paket Tryout'} - ${orderId}`,
    expiredAt,
    items: [{
      quantity: 1,
      rate: price,
      description: pkgData.name || 'Paket Tryout',
    }],
    extraData: {
      // Mayar standard fields (guaranteed to be returned in webhook)
      noCustomer: orderId,       // kita pakai ini sebagai orderId
      idProd: params.packageId,  // kita pakai ini sebagai packageId
      // Custom fields (may or may not be returned by Mayar)
      project: 'tryoutin',
      uid: params.uid,
      packageId: params.packageId,
      orderId: orderId,
      activePeriod: pkgData.activePeriod || '6 Bulan',
    },
  };

  console.log('[MAYAR] Creating invoice:', JSON.stringify({
    orderId,
    uid: params.uid,
    packageId: params.packageId,
    amount: price,
    mode: params.mode,
  }));

  const response = await fetch(`${baseUrl}/hl/v1/invoice/create`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(invoicePayload),
  });

  const result = await response.json();

  if (result.statusCode !== 200) {
    const errMsg = result.messages || result.message || JSON.stringify(result);
    console.error('[MAYAR] Invoice creation failed. StatusCode:', result.statusCode, 'Message:', errMsg);
    throw new Error(`Mayar [${result.statusCode || 'ERR'}]: ${errMsg}`);
  }

  const invoiceUrl = result.data.link;
  const mayarTransactionId = result.data.transactionId;

  console.log('[MAYAR] ✅ Invoice created:', {
    invoiceUrl,
    mayarTransactionId,
    orderId,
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
    gateway: 'mayar',
    gatewayMode: params.mode,
    invoiceUrl,
    mayarTransactionId,
  });

  return {
    type: 'redirect',
    gateway: 'mayar',
    orderId,
    invoiceUrl,
  };
}
