const admin = require('firebase-admin');
const path = require('path');
const fs = require('fs');

const envPath = path.join(__dirname, '.env.local');
const envContent = fs.readFileSync(envPath, 'utf-8');
const env = {};
for (const line of envContent.split('\n')) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) continue;
  const idx = trimmed.indexOf('=');
  if (idx === -1) continue;
  env[trimmed.substring(0, idx).trim()] = trimmed.substring(idx + 1).trim();
}

const privateKey = env.FIREBASE_PRIVATE_KEY
  ?.replace(/^"/, '').replace(/"$/, '')
  ?.replace(/\\n/g, '\n');

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      clientEmail: env.FIREBASE_CLIENT_EMAIL,
      privateKey,
    }),
  });
}

const db = admin.firestore();

async function checkTx() {
  console.log("Memeriksa 5 transaksi terakhir...");
  const snap = await db.collection('transactions')
    .orderBy('createdAt', 'desc')
    .limit(5)
    .get();

  if (snap.empty) {
    console.log("Belum ada transaksi di Firestore.");
  } else {
    snap.forEach(doc => {
      const data = doc.data();
      console.log(`[${doc.id}] Status: ${data.status} | Mode: ${data.midtransMode} | UID: ${data.uid} | Amount: ${data.amount}`);
    });
  }
  process.exit(0);
}

checkTx().catch(err => {
  console.error("Error:", err);
  process.exit(1);
});
