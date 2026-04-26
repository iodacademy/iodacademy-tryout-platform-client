# Dokumentasi Admin Panel: Menu, Fitur, dan Flow Penggunaan
**Platform:** Tryoutin by Ioda Academy
**Fase:** MVP & Scale-Up

---

## 1. Menu: Manajemen Pengguna
Menu ini digunakan oleh admin/CS untuk memantau pendaftar dan memberikan bantuan teknis langsung ke akun pengguna (misal: keluhan kuota tidak masuk).

### Sub-menu: Daftar Pengguna
**Fitur Utama:**
* **Tabel Peserta:** Menampilkan Nama, Email, Institusi, Sisa Kuota (atau Diamond), dan status akun.
* **Detail & Riwayat:** Halaman rincian profil yang menampilkan riwayat transaksi, riwayat *attempt* tryout, dan skor tiap *attempt*.
* **Moderasi & Koreksi (Khusus Super Admin):** Tombol *Suspend/Delete* akun, dan form aksi manual untuk menambah/mengurangi saldo kuota pengguna.

**Flow Penggunaan:**
1. Admin membuka halaman "Daftar Pengguna" dan mencari nama atau email user menggunakan kotak pencarian.
2. Admin mengklik baris nama user tersebut untuk masuk ke halaman "Detail Profil".
3. Di halaman detail, admin dapat melihat riwayat transaksinya. Jika terbukti ada kendala sistem, admin (berperan Super Admin) dapat mengklik tombol "Koreksi Kuota", memasukkan angka penambahan kuota, dan menyimpan perubahan.

---

## 2. Menu: Tryout Management
Menu sentral (core) untuk mengelola seluruh konten ujian, jadwal event, dan master data referensi kategori.

### Sub-menu: Tryout
**Fitur Utama:**
* **Tabel Data:** Menampilkan daftar tryout (Nama, Kategori, Mode, Jumlah Soal, Status Publikasi). Dilengkapi *search* dan *filter*.
* **Aksi Utama:** Tombol "Buat Tryout Baru", "Edit", "Duplikasi", dan "Hapus".
* **Form Builder Tryout:** Terdiri dari input metadata (Nama, Deskripsi, Mode), Manajemen Subtes (Tambah subtes, durasi), Exam Builder (Input teks/gambar soal, opsi A-E, penentuan skor Binary/Weighted), Import Excel, dan Pengaturan Publikasi.

**Flow Penggunaan:**
1. Admin mengklik "Sub-menu Tryout" dan melihat daftar tryout yang ada.
2. Admin mengklik "Buat Tryout Baru" dan masuk ke halaman form.
3. Admin mengisi info dasar, menentukan mode (misal: Dengan Subtes).
4. Admin menambahkan subtes (TWK, TIU) dan menetapkan durasi masing-masing.
5. Admin memasukkan soal secara manual (termasuk upload gambar ke Firebase) atau mengklik tombol "Import Excel" untuk soal teks massal.
6. Admin mengakhiri *flow* dengan mengaktifkan toggle "Online" agar tryout muncul di katalog pengguna.

### Sub-menu: Event
**Fitur Utama:**
* **Tabel Event:** Menampilkan nama event nasional, tanggal, harga, jumlah pendaftar, dan status (*Draft/Live/Selesai*).
* **Form Event:** Fitur memilih "Tryout Induk" dari dropdown, mengatur waktu pengerjaan (start/end), kuota peserta, dan memasukkan Harga Jual serta Midtrans Item ID khusus.

**Flow Penggunaan:**
1. Admin membuka tabel event, lalu klik "Buat Event Baru".
2. Admin memilih satu tryout (yang sudah berstatus selesai dibuat di Sub-menu Tryout) untuk dijadikan bahan ujian event.
3. Admin menetapkan tanggal pelaksanaan dan harga tiket.
4. Setelah disimpan, event akan otomatis muncul di Landing Page publik.

### Sub-menu: Pengaturan (Master Data)
**Fitur Utama:**
* **Kategori:** CRUD kategori Tryout (contoh: CPNS, BUMN, UTBK).
* **Jenis Subtes:** CRUD untuk memetakan subtes ke kategori (contoh: kategori CPNS memiliki subtes TWK, TIU, TKP) beserta tipe penilaiannya.

**Flow Penggunaan:**
1. Admin (biasanya pada fase *setup* awal) masuk ke menu ini.
2. Admin membuat Kategori "CPNS".
3. Admin membuat jenis subtes "TWK" dan mengikatnya ke kategori "CPNS". Data ini akan otomatis menjadi opsi *dropdown* saat admin membuat soal di *Exam Builder*.

---

## 3. Menu: Transaksi
Menu dasbor kasir untuk memantau arus pembayaran dari Midtrans.

### Sub-menu: Riwayat Transaksi
**Fitur Utama:**
* **Tabel Transaksi:** Menampilkan Order ID, Nama Pembeli, Jenis Item, Nominal, Timestamp, dan Status Pembayaran Midtrans (*Pending, Settlement, Expired, Failed*).
* **Filter:** Penyaringan berdasarkan tanggal dan status.
* **Log Webhook:** Modal detail untuk melihat respon JSON asli dari Midtrans.
* **Aktivasi Manual:** Tombol intervensi sistem.

**Flow Penggunaan:**
1. Admin memantau transaksi masuk melalui tabel ini.
2. Jika CS menerima keluhan "Sudah bayar tapi kuota belum bertambah", admin memfilter nama/order ID user tersebut.
3. Admin mengecek status transaksi. Jika memang terjadi kegagalan (webhook *delay/down*), admin dapat menekan tombol "Aktivasi Manual".
4. Sistem akan mengabaikan respons Midtrans dan secara paksa menambahkan kuota ke akun user tersebut.

---

## 4. Menu: Pengaturan Sistem
Menu ini dibatasi HANYA untuk Super Admin. Berfungsi untuk mengatur konfigurasi monetisasi dan integrasi API pihak ketiga.

### Sub-menu: Manajemen Paket
**Fitur Utama:**
* **Tabel Paket:** Menampilkan produk jualan (Silver, Gold, Diamond).
* **Form Valuasi & Etalase:** Input jumlah Kuota TO, Harga Jual (Rp), Harga Coret, Midtrans Item ID, serta toggle "Paket Unggulan".

**Flow Penggunaan:**
1. Saat ingin mengadakan promo bulanan, Super Admin mengklik paket "Gold".
2. Super Admin mengubah "Harga Jual" menjadi lebih murah dan mengupdate "Harga Coret".
3. Super Admin mengetik "Diskon 50%" di kolom Label/Badge.
4. Setelah klik Simpan, perubahan harga dan label promo langsung ter-update seketika di *pricing card* pada Landing Page tanpa bantuan *developer*.

### Sub-menu: Integrasi Midtrans
**Fitur Utama:**
* **Mode Transaksi:** Toggle *switch* Sandbox (Testing) dan Production (Live).
* **Kredensial API:** Input field untuk *Client Key* dan *Server Key*.
* **Webhook Info:** Penampil URL endpoint aplikasi (read-only).

**Flow Penggunaan:**
1. Saat masa testing selesai dan bersiap rilis (*go-live*), Super Admin masuk ke menu ini.
2. Menggeser *toggle* dari Sandbox ke Production.
3. Super Admin memasukkan *Client Key* dan *Server Key* versi Production yang didapat dari dashboard Midtrans.
4. Menyalin URL Webhook yang tertera di layar dan menempelkannya di dashboard Midtrans. Semua transaksi otomatis berjalan di ekosistem uang sungguhan.
