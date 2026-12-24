import crypto from 'node:crypto';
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
  const mayarInvoiceId = result.data.id ? String(result.data.id) : undefined;
  const mayarTransactionId = result.data.transactionId ? String(result.data.transactionId) : undefined;

  console.log('[MAYAR] ✅ Invoice created:', {
    invoiceUrl,
    mayarInvoiceId,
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
    mayarInvoiceId,
    mayarTransactionId,
  });

  return {
    type: 'redirect',
    gateway: 'mayar',
    orderId,
    invoiceUrl,
  };
}

function timingSafeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Verifies an incoming Mayar webhook request using MAYAR_WEBHOOK_SECRET
 * (supports ?token=... query parameter, callback token headers, or HMAC-SHA256 signature header).
 */
export function verifyMayarWebhookRequest(req: Request, rawBody: string): boolean {
  const secret = process.env.MAYAR_WEBHOOK_SECRET || process.env.MAYAR_WEBHOOK_TOKEN;
  if (!secret) {
    console.error('[MAYAR-WEBHOOK] MAYAR_WEBHOOK_SECRET / MAYAR_WEBHOOK_TOKEN belum dikonfigurasi');
    return false;
  }

  try {
    const queryToken = new URL(req.url).searchParams.get('token');
    if (queryToken && timingSafeMatch(queryToken.trim(), secret)) {
      return true;
    }
  } catch {
    // Ignore malformed URL
  }

  const tokenHeader =
    req.headers.get('x-callback-token') ||
    req.headers.get('x-mayar-token') ||
    req.headers.get('x-webhook-token');

  if (tokenHeader && timingSafeMatch(tokenHeader.trim(), secret)) {
    return true;
  }

  const signatureHeader = req.headers.get('x-mayar-signature');
  if (signatureHeader) {
    const expectedHmac = crypto
      .createHmac('sha256', secret)
      .update(rawBody, 'utf8')
      .digest('hex');
    const providedSig = signatureHeader.trim().replace(/^sha256=/i, '').toLowerCase();
    if (timingSafeMatch(providedSig, expectedHmac)) {
      return true;
    }
  }

  return false;
}

function extractMayarPaidAmount(data: Record<string, any>): number | null {
  const candidates = [
    data.amount,
    data.credit,
    data.totalAmount,
    Array.isArray(data.transactions) ? data.transactions[0]?.amount : undefined,
  ];
  for (const candidate of candidates) {
    if (candidate !== undefined && candidate !== null && candidate !== '') {
      const num = Number(candidate);
      if (!Number.isNaN(num)) {
        return num;
      }
    }
  }
  return null;
}

/**
 * Queries Mayar API directly to verify whether a transaction/invoice is genuinely paid.
 */
export async function verifyMayarPaymentStatus(params: {
  mayarInvoiceId?: string;
  mayarTransactionId?: string;
  expectedAmount?: number;
  mode: 'sandbox' | 'production';
}): Promise<{ paid: boolean; status: string }> {
  const apiKey = getMayarApiKey(params.mode);
  const baseUrl = getMayarBaseUrl(params.mode);

  const candidatePaths: string[] = [];
  if (params.mayarInvoiceId) {
    candidatePaths.push(`/hl/v1/invoice/${encodeURIComponent(params.mayarInvoiceId)}`);
  }
  if (params.mayarTransactionId) {
    candidatePaths.push(`/hl/v1/transaction/${encodeURIComponent(params.mayarTransactionId)}`);
    if (!params.mayarInvoiceId) {
      // Fallback for legacy pending transactions that only saved mayarTransactionId
      candidatePaths.push(`/hl/v1/invoice/${encodeURIComponent(params.mayarTransactionId)}`);
    }
  }

  if (candidatePaths.length === 0) {
    return { paid: false, status: 'missing_identifier' };
  }

  for (const path of candidatePaths) {
    const response = await fetch(`${baseUrl}${path}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(10000),
    });

    if (response.status === 404) {
      continue;
    }

    const result = await response.json().catch(() => null);
    if (!response.ok || !result?.data) {
      return { paid: false, status: `api_error_${response.status}` };
    }

    const rawStatus = String(result.data.status || '').toLowerCase();
    const isPaidStatus = rawStatus === 'paid' || rawStatus === 'settled' || rawStatus === 'success' || result.data.isPaid === true;

    if (!isPaidStatus) {
      return { paid: false, status: rawStatus || 'unpaid' };
    }

    if (typeof params.expectedAmount === 'number' && params.expectedAmount > 0) {
      const paidAmount = extractMayarPaidAmount(result.data);
      if (paidAmount === null) {
        return { paid: false, status: 'amount_missing' };
      }
      if (paidAmount < params.expectedAmount) {
        return { paid: false, status: 'amount_mismatch' };
      }
    }

    return { paid: true, status: rawStatus || 'paid' };
  }

  return { paid: false, status: 'not_found' };
}
