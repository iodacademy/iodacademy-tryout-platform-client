import { NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase/firebaseAdmin';
import { requireAuthenticatedUser } from '@/lib/auth/serverAuth';
// @ts-ignore
import midtransClient from 'midtrans-client';
import * as admin from 'firebase-admin';

async function getMidtransConfig() {
  const adminDb = getAdminDb();
  const settingsSnap = await adminDb.collection('settings').doc('midtrans').get();
  const mode = settingsSnap.exists ? (settingsSnap.data()?.mode || 'sandbox') : 'sandbox';
  const isProduction = mode === 'production';

  const serverKey = isProduction
    ? process.env.MIDTRANS_PRODUCTION_SERVER_KEY
    : process.env.MIDTRANS_SANDBOX_SERVER_KEY;

  const clientKey = isProduction
    ? process.env.NEXT_PUBLIC_MIDTRANS_PRODUCTION_CLIENT_KEY
    : process.env.NEXT_PUBLIC_MIDTRANS_SANDBOX_CLIENT_KEY;

  return { isProduction, serverKey, clientKey, mode };
}

export async function POST(req: Request) {
  try {
    const authUser = await requireAuthenticatedUser(req);
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized: silakan login terlebih dahulu.' }, { status: 401 });
    }

    const { packageId, uid: bodyUid, userEmail, userName } = await req.json();

    if (!packageId) {
      return NextResponse.json({ error: 'Missing packageId' }, { status: 400 });
    }

    if (bodyUid && bodyUid !== authUser.uid) {
      return NextResponse.json({ error: 'Forbidden: uid tidak sesuai sesi login.' }, { status: 403 });
    }

    const uid = authUser.uid;
    const resolvedEmail = authUser.email || userEmail || 'siswa@example.com';

    const adminDb = getAdminDb();
    const pkgRef = adminDb.collection('packages').doc(packageId);
    const pkgSnap = await pkgRef.get();

    if (!pkgSnap.exists) {
      return NextResponse.json({ error: 'Package not found' }, { status: 404 });
    }

    const pkgData = pkgSnap.data();
    const price = pkgData?.price || 0;

    // Ambil konfigurasi mode dari Firestore
    const { isProduction, serverKey, clientKey, mode } = await getMidtransConfig();

    if (!serverKey) {
      return NextResponse.json(
        { error: `Midtrans ${mode} server key tidak dikonfigurasi di server.` },
        { status: 500 }
      );
    }

    const snap = new midtransClient.Snap({
      isProduction,
      serverKey,
      clientKey,
    });

    const orderId = `ORDER-${uid.substring(0, 5)}-${Date.now()}`;

    const parameters = {
      transaction_details: {
        order_id: orderId,
        gross_amount: price,
      },
      customer_details: {
        first_name: userName || 'Siswa',
        email: resolvedEmail,
      },
      item_details: [{
        id: pkgData?.midtransItemId || packageId,
        price: price,
        quantity: 1,
        name: pkgData?.name || 'Paket Tryout',
      }],
      custom_field1: uid,
      custom_field2: packageId,
      custom_field3: pkgData?.activePeriod || '6 Bulan',
    };

    const transaction = await snap.createTransaction(parameters);

    // Simpan transaksi pending ke Firestore
    await adminDb.collection('transactions').doc(orderId).set({
      orderId,
      uid,
      packageId,
      packageName: pkgData?.name,
      amount: price,
      status: 'pending',
      quotaAmount: pkgData?.quotaAmount || 1,
      activePeriod: pkgData?.activePeriod || '6 Bulan',
      midtransMode: mode,
      snapToken: transaction.token,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return NextResponse.json({ token: transaction.token, orderId, mode });

  } catch (error: any) {
    console.error('Snap error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
