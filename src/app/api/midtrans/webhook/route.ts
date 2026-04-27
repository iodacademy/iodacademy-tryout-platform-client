import { NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase/firebaseAdmin';
import * as admin from 'firebase-admin';
import crypto from 'crypto';

// GET handler untuk verifikasi endpoint bisa diakses
export async function GET() {
  return NextResponse.json({ 
    status: 'Webhook endpoint is reachable',
    timestamp: new Date().toISOString()
  });
}

export async function POST(req: Request) {
  console.log('[WEBHOOK] ====== INCOMING WEBHOOK ======');
  try {
    const notification = await req.json();
    console.log('[WEBHOOK] Notification received:', JSON.stringify({
      order_id: notification.order_id,
      transaction_status: notification.transaction_status,
      status_code: notification.status_code,
      custom_field1: notification.custom_field1,
      custom_field2: notification.custom_field2,
      custom_field3: notification.custom_field3,
    }));

    const {
      order_id,
      status_code,
      gross_amount,
      signature_key,
      transaction_status,
      custom_field1: uid,
      custom_field2: packageId,
      custom_field3: activePeriodStr
    } = notification;

    // 1. Ambil mode dari Firestore untuk verifikasi signature
    console.log('[WEBHOOK] Initializing Firebase Admin...');
    const adminDb = getAdminDb();
    console.log('[WEBHOOK] Firebase Admin OK. Fetching midtrans settings...');
    
    const settingsSnap = await adminDb.collection('settings').doc('midtrans').get();
    const mode = settingsSnap.exists ? (settingsSnap.data()?.mode || 'sandbox') : 'sandbox';
    const isProduction = mode === 'production';
    console.log('[WEBHOOK] Midtrans mode:', mode);

    const serverKey = isProduction
      ? (process.env.MIDTRANS_PRODUCTION_SERVER_KEY || '')
      : (process.env.MIDTRANS_SANDBOX_SERVER_KEY || '');

    // Verify Signature
    const hashStr = `${order_id}${status_code}${gross_amount}${serverKey}`;
    const generatedSignature = crypto.createHash('sha512').update(hashStr).digest('hex');

    if (generatedSignature !== signature_key) {
      console.error('[WEBHOOK] SIGNATURE MISMATCH! Mode:', mode, 'ServerKey present:', !!serverKey);
      return NextResponse.json({ error: 'Invalid Signature' }, { status: 403 });
    }
    console.log('[WEBHOOK] Signature verified OK');

    // 2. Fetch the existing transaction
    const txRef = adminDb.collection('transactions').doc(order_id);

    await adminDb.runTransaction(async (transaction) => {
      const txSnap = await transaction.get(txRef);
      if (!txSnap.exists) {
        console.error('[WEBHOOK] Transaction not found:', order_id);
        throw new Error('Transaction not found');
      }

      const txData = txSnap.data();
      console.log('[WEBHOOK] Transaction found. Current status:', txData?.status, 'uid:', txData?.uid);
      
      // Idempotensi: Jika sudah settlement/success, jangan lakukan apa-apa
      if (txData?.status === 'settlement' || txData?.status === 'success') {
        console.log('[WEBHOOK] Already settled, skipping...');
        return;
      }

      const isSuccess = transaction_status === 'settlement' || transaction_status === 'capture';
      const isFailed = transaction_status === 'cancel' || transaction_status === 'deny' || transaction_status === 'expire';

      let newStatus = txData?.status;
      if (isSuccess) newStatus = 'settlement';
      if (isFailed) newStatus = 'failed';

      // Gunakan txData.uid sebagai fallback jika Midtrans tidak mengirim custom_field1
      const transactionUid = uid || txData?.uid;
      console.log('[WEBHOOK] transactionUid:', transactionUid, '(custom_field1:', uid, ', txData.uid:', txData?.uid, ')');
      console.log('[WEBHOOK] isSuccess:', isSuccess, 'isFailed:', isFailed, 'newStatus:', newStatus);

      // --- ALL READS MUST HAPPEN BEFORE ANY WRITES ---
      let userSnap;
      let userRef;
      if (isSuccess && transactionUid) {
        userRef = adminDb.collection('users').doc(transactionUid);
        userSnap = await transaction.get(userRef);
        console.log('[WEBHOOK] User found:', userSnap.exists, 'currentQuota:', userSnap.data()?.tryoutQuota);
      }

      // --- WRITES START HERE ---
      // Update Transaction status
      transaction.update(txRef, {
        status: newStatus,
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });
      console.log('[WEBHOOK] Transaction status updated to:', newStatus);

      // 3. Jika Sukses, tambahkan kuota dan update expiry (Akumulasi yang Terlama)
      if (isSuccess && transactionUid && userRef && userSnap && userSnap.exists) {
        const userData = userSnap.data();
        const currentQuota = userData?.tryoutQuota || 0;
        const quotaToAdd = txData?.quotaAmount || 1;
        console.log('[WEBHOOK] Adding quota:', quotaToAdd, 'to current:', currentQuota);
        
        // Parsing activePeriod (e.g. "6 Bulan", "1 Tahun", "30 Hari")
        let monthsToAdd = 0;
        let daysToAdd = 0;
        const periodLower = (activePeriodStr || txData?.activePeriod || '6 Bulan').toLowerCase();
        
        if (periodLower.includes('bulan')) {
          monthsToAdd = parseInt(periodLower) || 6;
        } else if (periodLower.includes('tahun')) {
          monthsToAdd = (parseInt(periodLower) || 1) * 12;
        } else if (periodLower.includes('hari')) {
          daysToAdd = parseInt(periodLower) || 30;
        } else {
          monthsToAdd = 6; // Default fallback
        }

        // Aturan Bisnis: Akumulasi dengan waktu yang paling lama
        const currentExpiry = userData?.quotaExpiryDate ? userData.quotaExpiryDate.toDate() : new Date();
        const newExpiry = new Date(Math.max(Date.now(), currentExpiry.getTime()));
        
        if (monthsToAdd > 0) newExpiry.setMonth(newExpiry.getMonth() + monthsToAdd);
        if (daysToAdd > 0) newExpiry.setDate(newExpiry.getDate() + daysToAdd);

        // Update User Profile
        transaction.update(userRef, {
          tryoutQuota: currentQuota + quotaToAdd,
          totalQuotaEarned: (userData?.totalQuotaEarned || 0) + quotaToAdd,
          quotaExpiryDate: admin.firestore.Timestamp.fromDate(newExpiry)
        });
        console.log('[WEBHOOK] ✅ User quota updated! New quota:', currentQuota + quotaToAdd);

        // Simpan Histori Transaksi Kuota
        const quotaLogRef = adminDb.collection('users').doc(transactionUid).collection('quotaTransactions').doc();
        transaction.set(quotaLogRef, {
          type: 'credit',
          amount: quotaToAdd,
          balanceBefore: currentQuota,
          balanceAfter: currentQuota + quotaToAdd,
          refType: 'purchase',
          refId: order_id,
          note: `Pembelian ${txData?.packageName || 'Paket Tryout'}`,
          createdAt: admin.firestore.FieldValue.serverTimestamp()
        });
        console.log('[WEBHOOK] ✅ Quota transaction log created');
      } else {
        console.warn('[WEBHOOK] ⚠️ Quota NOT updated. Reasons:', {
          isSuccess,
          hasUid: !!transactionUid,
          hasUserRef: !!userRef,
          userExists: userSnap?.exists,
        });
      }
    });

    console.log('[WEBHOOK] ====== WEBHOOK COMPLETE ======');
    return NextResponse.json({ status: 'ok' });
  } catch (error: any) {
    console.error('[WEBHOOK] ❌ FATAL ERROR:', error.message, error.stack);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
