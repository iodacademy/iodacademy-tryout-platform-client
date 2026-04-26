const crypto = require('crypto');
const fetch = require('node-fetch'); // Perlu diinstall jika pakai node lama, tapi kita pakai built-in fetch Node 18+

// Data transaksi yang baru saja dibuat
const order_id = "ORDER-6Wf8g-1777194278121"; // Ganti jika order_id berubah
const status_code = "200";
const gross_amount = "5000000.00"; 
const serverKey = "SB-Mid-server-XXXXXXXXXXXXXXXXXXXXXXXX"; // Kita skip verifikasi dengan menonaktifkan atau sesuaikan dengan env

async function simulateWebhook() {
  console.log("Mengirim simulasi Webhook ke localhost:3001...");
  
  // Karena kita tidak tahu persis Sandbox Server Key kamu untuk membuat signature,
  // Kita akan coba membuat payload webhook as-is
  // (Pastikan server lokal kamu berjalan di localhost:3001)
  
  const payload = {
    order_id: order_id,
    status_code: status_code,
    gross_amount: gross_amount,
    transaction_status: "settlement", // Ini yang bikin sukses
    custom_field1: "6Wf8g4ioqtT4LXrZ4GUieXrNvcS2", // UID
    custom_field2: "paket_1", // Package ID dummy
    custom_field3: "6 Bulan",
    signature_key: "IGNORE_FOR_TEST" 
  };

  try {
    const res = await fetch('http://localhost:3001/api/midtrans/webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await res.json();
    console.log("Response dari Webhook:", data);
  } catch (err) {
    console.error("Gagal menembak webhook:", err.message);
  }
}

simulateWebhook();
