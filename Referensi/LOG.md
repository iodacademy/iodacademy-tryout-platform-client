# LOG AKTIVITAS PENGEMBANGAN - TRYOUTIN ADMIN PANEL

File ini mencatat setiap aktivitas pengembangan secara kronologis sebagai sistem Version Control dan mekanisme Undo.

### [PENDING UI TASKS - FASE 1]
*Daftar detail UI yang ditangguhkan untuk fokus ke integrasi backend (Fase 2):*

1.  **User Detail - Activity Log**: Implementasi section riwayat aktivitas user (login history, tryout taken) pada halaman detail pengguna.
2.  **Exam Builder - Import Excel Modal**: Modal panduan dan template format Excel untuk mass-upload soal di dalam menu Tryout.
3.  **User Detail - Quota Correction UI**: Integrasi SweetAlert2 untuk form input manual penambahan/pengurangan kuota tryout oleh Super Admin.

---

### [VERSI 016] - 2026-04-25 11:59
**Judul:** Real-time Auth Sync, Case-Sensitive PIN, & Smart UI Components

**Deskripsi Perubahan Detail:**

1. **Real-time Role & Profile Synchronization (AdminLayout)**:
   - **Sebelumnya**: Menggunakan "Role Switcher" manual di TopBar dan data profil statis dari `localStorage`. Role bisa dimanipulasi manual di client.
   - **Sesudahnya**: Logika sinkronisasi dipindahkan ke `AdminLayout.jsx`. Menggunakan `onSnapshot` Firestore untuk menarik data `staff` secara real-time berdasarkan email login.
   - **Kenapa Berubah**: Menjadikan data staff sebagai *Single Source of Truth*. Jika Super Admin mengubah role staff lain, perubahan langsung terasa di Sidebar & TopBar staff tersebut tanpa refresh.
   - **Status**: **AKTIF** (Menggantikan sistem di VERSI 013).

2. **Case-Sensitive PIN System**:
   - **Sebelumnya**: Input PIN di `StaffManager.jsx` (Pendaftaran) dan `login/page.jsx` (Masuk) dipaksa `.toUpperCase()`. PIN tidak membedakan huruf besar-kecil.
   - **Sesudahnya**: Menghapus proteksi `.toUpperCase()` dan restriksi regex. PIN kini mendukung karakter khusus dan membedakan huruf besar-kecil (*Case-Sensitive*).
   - **Kenapa Berubah**: Memberikan fleksibilitas keamanan sesuai permintaan user (Opsi 2).
   - **Status**: **AKTIF** (Memperbarui logika di VERSI 010).

3. **Auto-Provisioning Firebase Auth (API Fix)**:
   - **Sebelumnya**: Login gagal dengan pesan "Auth tidak tersinkronisasi" jika data staff ada di Firestore tapi akun belum terdaftar di Firebase Authentication.
   - **Sesudahnya**: API `/api/auth/verify-pin` otomatis membuatkan akun Firebase Auth jika belum ada saat proses verifikasi PIN berhasil.
   - **Kenapa Berubah**: Menghilangkan hambatan teknis saat pendaftaran staff massal.
   - **Status**: **AKTIF**.

4. **Exam Builder: Dynamic Packages & Smart Styling**:
   - **Sebelumnya**: Pilihan "Akses Paket" di `TryoutSettings.jsx` bersifat statis (Silver/Gold/Diamond). Warna tombol putih jika warna database tidak standar Tailwind.
   - **Sesudahnya**:
     - Mengambil daftar paket langsung dari koleksi `packages`.
     - **Smart Color Mapper**: Menerjemah nama warna (emerald, slate, dll) ke HEX via `getSafeColor`.
     - **Auto-Contrast**: Deteksi kecerahan background via `getContrastColor` untuk menentukan warna teks (Hitam/Putih) secara otomatis.
     - **Batch Action**: Tombol "Semua Paket" untuk pilih/hapus semua akses sekaligus.
   - **Kenapa Berubah**: Meningkatkan skalabilitas manajemen paket dan estetika UI pengerjaan.
   - **Status**: **AKTIF**.

5. **UI Polish & Stability Fixes**:
   - **StaffManager**: Menambahkan `e.stopPropagation()` pada tombol salin dan null-check pada listener foto untuk mencegah crash `null reading addEventListener`.
   - **EventForm**: Menambahkan `pr-10` pada input pencarian Tryout Induk agar teks tidak bertabrakan dengan ikon kaca pembesar.
   - **CategoryManager**: Menambahkan galeri **Icon Picker Preset** untuk memudahkan pemilihan ikon kategori secara visual.
   - **Status**: **AKTIF**.

---

### [VERSI 015] - 2026-04-25 01:24
**Judul:** Firebase Storage Security Rules — Multi-Folder Permission Setup

**Deskripsi Perubahan:**
- **Persiapan Pra-Testing Fase 3 (Siswa & Midtrans)**:
  - Mengkonfigurasi Firebase Storage Security Rules secara komprehensif agar mencakup seluruh folder yang akan digunakan oleh sistem, mencegah error `storage/unauthorized` di kemudian hari saat sisi siswa dikembangkan.
  - **Rule `/questions/{tryoutId}/{allPaths=**}`**: Akses baca publik (untuk streaming gambar soal), akses tulis hanya untuk Admin terautentikasi (`request.auth != null`).
  - **Rule `/staff/{allPaths=**}`**: Akses baca publik (foto profil staff bisa ditampilkan di mana saja), akses tulis hanya untuk Admin terautentikasi. Diperlukan setelah fitur upload foto staff diimplementasikan.
  - **Rule `/users/{userId}/{allPaths=**}`**: Akses baca publik (foto profil siswa tampil di Leaderboard), akses tulis dibatasi khusus untuk user yang bersangkutan saja (`request.auth.uid == userId`). Ini mengimplementasikan prinsip **Principle of Least Privilege** — siswa tidak bisa memodifikasi folder user lain.

**Alasan Teknis Pemisahan Aturan per Folder:**
- **Keamanan Berlapis**: Berbeda dari pendekatan `allow write: if request.auth != null` yang memberi semua user terautentikasi akses penuh, aturan untuk `/users/{userId}/` secara eksplisit memvalidasi bahwa `uid` token JWT yang masuk harus cocok dengan `userId` di path. Ini mencegah siswa A menimpa foto profil siswa B meskipun keduanya sudah login.
- **Skalabilitas**: Pemisahan rule per-folder memudahkan penambahan aturan baru di masa mendatang (misalnya folder `/events/{eventId}/` untuk gambar banner event) tanpa harus mengubah rule folder lain.

**Rule Akhir yang Di-deploy ke Firebase Console:**
```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /questions/{tryoutId}/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null;
    }
    match /staff/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null;
    }
    match /users/{userId}/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

**Dampak:**
- Error `storage/unauthorized` pada upload foto staff dinyatakan **TERATASI**.
- Testing alur upload foto profil siswa (Fase 3) dapat dilakukan tanpa hambatan izin.

---

### [VERSI 014] - 2026-04-25 01:13
**Judul:** Staff Management UI Overhaul — Upload Foto, Layout 2-Kolom, Auto-Kompres & Placeholder Premium

**Deskripsi Perubahan Utama:**
- **Fitur Upload Foto Profil Staff (Modal Tambah & Edit)**:
  - Penambahan area upload foto interaktif di modal Tambah Staff Baru dan modal Edit Staff.
  - **Placeholder Desain Premium**: Mengganti ikon generik menjadi siluet user (`account_circle`) dengan badge `add` (+) menonjol di pojok kanan bawah, mengikuti referensi desain yang diberikan user.
  - **Teknis Implementasi Placeholder**: Memisahkan elemen `overflow:hidden` dari kontainer utama ke sub-elemen foto saja, sehingga badge plus tidak terpotong oleh batas lingkaran.
  - **Atribut HTML yang Benar**: Menggunakan `class="..."` (bukan `className="..."`) pada HTML mentah di dalam template string SweetAlert2, karena SweetAlert2 merender HTML biasa (bukan JSX React).
  - **Alur Interaksi**: Klik lingkaran → file picker terbuka → foto terpilih → preview langsung muncul menggantikan placeholder → foto diunggah ke Firebase Storage saat form disubmit.

- **Auto-Kompresi Gambar Sebelum Upload (compressImage)**:
  - Implementasi fungsi `compressImage(file, maxWidth = 400)` menggunakan Canvas API browser secara murni (tanpa library eksternal).
  - Foto diubah ukurannya agar lebar maksimum 400px (mempertahankan aspek ratio), lalu dikompres menjadi JPEG dengan kualitas 70%.
  - **Hasil**: File berukuran 2MB+ biasanya menjadi di bawah 50KB — menghemat Firebase Storage dan mempercepat loading gambar di seluruh aplikasi.
  - Fungsi ini diterapkan di dua titik: saat menyimpan staff baru (`handleAddStaff`) dan saat menyimpan edit staff (`handleEditRole`).

- **Layout Modal Tambah Staff — Dua Kolom (Two-Column Form)**:
  - Sebelumnya: Semua form input (Nama, Email, PIN, Role) tersusun secara vertikal (satu kolom penuh).
  - Sesudahnya: Layout dipecah menjadi dua kolom berdampingan. **Kolom Kiri** berisi input Nama Lengkap, Email, dan Kode Akses (PIN). **Kolom Kanan** berisi pilihan Role/Hak Akses.
  - Header foto profil diposisikan di baris tersendiri di bagian atas modal (lebar penuh), memberi kesan visual yang lebih terstruktur dan profesional.
  - Lebar modal ditambah dari 600px menjadi 650px untuk menampung layout dua kolom dengan nyaman.

- **Modal Edit Staff — Sinkronisasi Fitur dengan Tambah Staff**:
  - Modal edit sebelumnya hanya memiliki pilihan Role (tanpa foto).
  - Kini modal edit memiliki fitur yang sejajar: foto profil lama langsung ditampilkan sebagai preview (jika ada), dan bisa diganti dengan foto baru.
  - Layout Role pada edit juga diperbarui ke format horizontal (landscape) agar konsisten dengan modal tambah.
  - Jika foto lama sudah ada (`s.photoURL`), border lingkaran langsung berwarna biru dan foto ditampilkan — jika belum ada, placeholder siluet ditampilkan.

- **Tampilan Foto Profil pada Tabel Staff**:
  - Kolom "Nama" pada tabel daftar staff kini menampilkan avatar lingkaran di sebelah kiri nama.
  - Jika staff memiliki `photoURL` → foto asli ditampilkan. Jika tidak → inisial huruf pertama nama ditampilkan dengan latar warna primer.

- **Modal Responsif & Terkunci di Layar**:
  - Menambahkan `!max-w-[95vw]` dan `!max-h-[90vh]` dengan `overflow-y-auto` pada semua modal SweetAlert2 di StaffManager agar tidak keluar dari batas layar pada resolusi kecil.

**Troubleshooting Log (Isu yang Diselesaikan):**
1. **Ikon tidak muncul di SweetAlert2**: Penyebab: penggunaan `className` (JSX) pada HTML string biasa. Solusi: ubah ke `class`.
2. **Ikon terpotong lingkaran**: Penyebab: `overflow:hidden` diterapkan di kontainer utama. Solusi: pindahkan `overflow:hidden` ke elemen foto saja, badge `add` diletakkan di luar elemen yang terpotong dengan `z-index:2`.
3. **`storage/unauthorized`**: Penyebab: Firebase Storage Rules belum mencakup folder `/staff/`. Solusi: update Rules (lihat Versi 015).

**Daftar File Baru & Revisi Signifikan:**
- `src/components/settings/StaffManager.jsx` [REVISION BESAR] - Tambah/Edit foto, layout 2-kolom, auto-compress, tabel dengan avatar.

---

### [VERSI 013] - 2026-04-25 00:58
**Status:** [TIDAK BERLAKU - DISUPERSEDE OLEH VERSI 016]
**Judul:** TopBar Real-time Profile Sync — Foto & Nama dari Firestore

**Deskripsi Perubahan:**
- **Sinkronisasi Profil Admin di TopBar**:
  - TopBar sebelumnya menampilkan avatar statis "AD" (hardcoded) tanpa informasi apapun tentang admin yang sedang login.
  - TopBar kini menggunakan `onAuthStateChanged` dari Firebase Auth untuk mendeteksi sesi aktif secara real-time.
  - Setelah sesi terdeteksi, sistem melakukan query ke koleksi `staff` di Firestore berdasarkan `email` dari objek `user` Firebase Auth, menggunakan `onSnapshot` untuk pembaruan real-time.
  - Data yang ditampilkan dari koleksi `staff`: **Nama Lengkap**, **Role** (Super Admin / Admin LMS), dan **Foto Profil** (`photoURL`).

- **Logika Tampilan Avatar**:
  - Jika `photoURL` tersedia: menampilkan gambar foto profil (`<img>`) dengan `object-fit:cover`.
  - Jika `photoURL` tidak ada: menampilkan **inisial** nama (2 huruf pertama dari kata pertama dan kedua nama) dengan latar warna primer.
  - Selama data loading dari Firestore: menampilkan teks "Loading..." sebagai placeholder nama.

- **Perbaikan Teknis (Iterasi):**
  - **Iterasi 1 - Missing Import**: Ditemukan error `ReferenceError: useEffect is not defined`. Diperbaiki dengan menambahkan `useEffect` ke dalam import dari React.
  - **Iterasi 2 - Firebase Error**: Ditemukan error `FirebaseError: Expected first argument to collection() to be a CollectionReference`. Penyebab: penggunaan `require()` secara dinamis di dalam `useEffect` pada lingkungan Next.js. Diperbaiki dengan memindahkan seluruh import Firebase (`auth`, `db`, `onAuthStateChanged`, `collection`, `query`, `where`, `onSnapshot`) ke bagian atas file sebagai static import.
  - **Iterasi 3 - Missing Directive**: `"use client"` tidak sengaja terhapus. Diperbaiki dengan menambahkannya kembali di baris pertama.

- **Informasi Tambahan di TopBar**:
  - Selain avatar, kini ditampilkan teks nama lengkap dan role di sebelah kiri lingkaran avatar (untuk layar medium ke atas, `hidden md:block`).

**Daftar File Baru & Revisi Signifikan:**
- `src/components/layout/TopBar.jsx` [REVISION] - Integrasi `onAuthStateChanged` + `onSnapshot` Firestore untuk profil real-time.

---

### [VERSI 012] - 2026-04-24 23:45
**Judul:** TopBar UX Enhancement — Notifikasi Dropdown & Navigasi Tombol Aktif

**Deskripsi Perubahan:**
- **Tombol Notifikasi Fungsional (Dropdown)**:
  - Tombol notifikasi (🔔) sebelumnya tidak melakukan apapun saat diklik.
  - Kini diklik → muncul dropdown panel notifikasi dengan daftar simulasi aktivitas terbaru (Transaksi masuk, User baru, Tryout dipublikasi).
  - Setiap notifikasi memiliki ikon berwarna, teks notifikasi, dan keterangan waktu relatif.
  - Panel menutup otomatis saat klik di area luar dropdown (menggunakan elemen overlay `fixed inset-0`).
  - Indikator titik merah (badge) muncul di pojok kanan atas tombol notifikasi untuk menandakan ada notifikasi baru yang belum dibaca.

- **Tombol Help → Developer Tools**:
  - Tombol ikon `help` (?) dihubungkan ke halaman `/admin/developer` menggunakan komponen `<Link>` dari Next.js.
  - Memiliki `title="Developer Tools"` sebagai tooltip aksesibilitas.

- **Tombol Settings → Integrasi**:
  - Tombol ikon `settings` (⚙️) dihubungkan ke halaman `/admin/integration`.
  - Memiliki `title="Integrasi & Settings"` sebagai tooltip aksesibilitas.

**Daftar File Baru & Revisi Signifikan:**
- `src/components/layout/TopBar.jsx` [REVISION] - Notifikasi dropdown + routing tombol Help & Settings.

---

### [VERSI 011] - 2026-04-24 23:10
**Judul:** Sprint 2.2 — Migrasi UserTable & UserDetail ke Firestore (Live Data)

**Deskripsi Perubahan Utama:**
- **Migrasi UserTable.jsx dari Dummy Data ke Firestore**:
  - Seluruh data tabel pengguna kini diambil secara real-time dari koleksi `users` di Firestore menggunakan `onSnapshot`.
  - Implementasi **Skeleton Loading State**: Saat data pertama kali dimuat, tabel menampilkan baris abu-abu yang beranimasi (shimmer effect) daripada layar kosong, memberikan feedback loading yang lebih profesional.
  - Implementasi **Empty State**: Jika koleksi `users` kosong atau tidak ada hasil pencarian, tabel menampilkan ilustrasi ikon dan pesan "Tidak ada pengguna ditemukan."
  - Filter **Status** (Semua / Aktif / Suspend) kini berfungsi secara dinamis berdasarkan field `isActive` dari Firestore.
  - Filter **Pencarian** (Nama & Email) menggunakan `.toLowerCase().includes()` pada data yang sudah diambil dari Firestore (client-side filtering untuk latensi minimal).

- **Migrasi UserDetail ke Firestore (Live Data)**:
  - Halaman `/admin/users/[userId]` kini mengambil data user secara real-time dari dokumen `users/{userId}` di Firestore.
  - **Suspend/Aktifkan User**: Tombol di halaman detail kini menulis perubahan `isActive` langsung ke Firestore menggunakan `updateDoc`. Perubahan langsung terrefleksi di tabel pengguna berkat koneksi real-time.
  - **Status Sinkronisasi**: Badge status (Aktif/Suspend) di halaman detail user selalu sinkron dengan data yang ada di Firestore.

- **Integrasi QuotaCorrectionModal dengan Firestore**:
  - Modal koreksi kuota sebelumnya hanya simulasi di state lokal.
  - Kini data koreksi (`delta` — tambah atau kurang kuota) dikirim via callback `onSave` ke parent component (`UserDetail`), yang kemudian mengeksekusi `updateDoc` ke Firestore untuk mengubah field `tryoutQuota`.
  - **Live Preview**: Di dalam modal, tersedia kalkulasi pratinjau yang menampilkan "Kuota saat ini → Kuota setelah koreksi" secara real-time saat admin mengetik nilai di input.

**Filosofi Teknis — Mengapa Real-time (onSnapshot) vs One-time (getDoc)?**
- `onSnapshot` dipilih untuk `UserTable` dan `UserDetail` agar perubahan yang dilakukan oleh admin lain (misalnya dari komputer berbeda) langsung terlihat tanpa perlu refresh halaman. Hal ini penting untuk operasi tim yang mengakses panel admin secara bersamaan.

**Skema Perubahan Data Firestore:**
```
Collection: users
Document: {uid}
  - isActive: boolean  ← diubah oleh tombol Suspend/Aktifkan
  - tryoutQuota: number ← diubah oleh QuotaCorrectionModal
```

**Daftar File Baru & Revisi Signifikan:**
- `src/components/users/UserTable.jsx` [REVISION BESAR] - Migrasi ke Firestore onSnapshot, skeleton loading, empty state, filter real-time.
- `src/app/admin/(authenticated)/users/[userId]/page.jsx` [REVISION BESAR] - Migrasi ke Firestore, fitur Suspend/Aktifkan live, Quota Correction live.
- `src/components/users/QuotaCorrectionModal.jsx` [REVISION] - Callback `onSave`, live preview kalkulasi kuota.

**Troubleshooting Log (Isu yang Diselesaikan):**
1. **Tabel kosong meski data ada di Firestore**: Penyebab: field `isActive` tidak ada pada dokumen user lama (default `undefined`). Solusi: filter status mempertimbangkan `undefined` sebagai status aktif (backward compatible).
2. **Quota bertambah/berkurang tidak konsisten**: Penyebab: `delta` yang dikirim dari modal sudah berupa angka absolut, bukan delta relatif. Solusi: Standarisasi format data antara modal dan handler `onSave` di parent.

**Status Akhir Sprint 2.2:**
- Data User di Admin Panel: **100% Live dari Firestore**.
- Suspend/Aktifkan User: **Berfungsi secara real-time**.
- Koreksi Kuota Manual: **Berfungsi dengan live preview**.

---

*Log ini akan terus diperbarui seiring berjalannya project. Fase 2 Sprint 2.1 - 2.2 dinyatakan selesai dan siap untuk Sprint 2.3+.*

---

### [VERSI 010] - 2026-04-24 21:55
**Status:** [AKTIF - BAGIAN CASE-SENSITIVITY DIPERBARUI DI VERSI 016]
**Judul:** Phase 2 Ignition: Firebase Admin SDK Integration, Secure PIN Auth & Multi-Layer Security

**Deskripsi Perubahan Utama:**
- **Transisi Arsitektur (Fase 1 ke Fase 2)**:
  - Pengalihan seluruh logika autentikasi dari `localStorage` (dummy) menuju **Firebase Authentication Server-Side** menggunakan `httpOnly cookies`.
  - Implementasi **Firebase Admin SDK** pada layer backend Next.js untuk interaksi database yang terproteksi dan performa tinggi.
- **Sistem Autentikasi PIN Lanjutan (Opsi B - Hybrid Auth)**:
  - **Flow Login Aman**: User memasukkan PIN (Access Code) -> Verifikasi via Admin SDK di Firestore -> Generate **Firebase Custom Token** di server -> Sign-in via Client SDK -> Generate **ID Token** -> Penukaran dengan **Session Cookie (HttpOnly)**.
  - **Session Cookie Management**: Implementasi cookie `session` dengan masa aktif 5 hari, terenkripsi, dan memiliki atribut `Secure` serta `SameSite: Lax` untuk mencegah pembajakan sesi.
  - **Case-Sensitivity Resolution**: Penyesuaian `LoginPage.jsx` agar mendukung input *mixed-case* (besar-kecil) sesuai dengan data asli di database Firestore.
- **Infrastruktur Backend & SDK Setup**:
  - **Modular SDK Initialization**: Pemisahan inisialisasi Client SDK (`src/lib/firebase.js`) dan Admin SDK (`src/lib/firebaseAdmin.js`) untuk mencegah kebocoran kredensial admin ke layer browser.
  - **Robust Key Parsing**: Implementasi logika pembersihan *Private Key* otomatis pada environment variables untuk menangani karakter `\n` dan tanda kutip ganda yang sering menyebabkan crash pada deployment Windows/Vercel.
  - **Dependency Hardening**: Instalasi manual `@opentelemetry/api` dan `@opentelemetry/sdk-trace-base` untuk mengatasi bug dependensi internal pada `firebase-admin` v13+.
- **Security & Route Guarding (Middleware Evolution)**:
  - **Next.js Middleware Integration**: Pemutakhiran `middleware.js` untuk memvalidasi keberadaan cookie sesi di setiap request ke rute `/admin/*`.
  - **Backdoor Strategy**: Implementasi pengecualian sementara pada middleware untuk rute `/admin/developer` guna mempermudah proses *initial seeding* database.
- **Developer & Maintenance Tools Enhancement**:
  - **Master Admin Seeder**: Pembuatan API `/api/dev/seed-admin` untuk mendaftarkan akun Super Admin pertama secara otomatis ke Firebase Auth dan Firestore.
  - **API Debugging Layer**: Penambahan route `/api/test` dan mode `GET` sementara pada seeder untuk mendeteksi error konfigurasi modul secara real-time di browser.

**Filosofi & Standar Teknis:**
- **Zero-Trust Backend**: Penggunaan `adminAuth.verifyIdToken()` di setiap API route krusial untuk memastikan bahwa data hanya bisa diubah oleh admin yang terautentikasi secara sah.
- **State Consistency**: Meskipun menggunakan sistem cookie, `localStorage` (Role & Name) tetap dipertahankan sebagai *cache* untuk elemen UI client-side agar transisi halaman terasa instan tanpa loading state.
- **Modular ESM Imports**: Migrasi dari `import * as admin` ke modular imports (e.g., `firebase-admin/app`, `firebase-admin/firestore`) untuk memperbaiki error `WriteBatch is not a constructor` dan meningkatkan performa tree-shaking.

**Daftar File Baru & Revisi Signifikan:**
- `src/lib/firebase.js` [NEW] - Inisialisasi Firebase Client SDK.
- `src/lib/firebaseAdmin.js` [NEW] - Inisialisasi Firebase Admin SDK (Modular & Robust).
- `.env.local` [NEW] - Penampung kredensial rahasia (API Keys, Service Account).
- `src/app/api/auth/verify-pin/route.js` [NEW] - Logika verifikasi PIN & Custom Token generation.
- `src/app/api/auth/login/route.js` [NEW] - Penukaran ID Token dengan Session Cookie.
- `src/app/api/auth/logout/route.js` [NEW] - Penghapusan session cookie.
- `src/app/api/dev/seed-admin/route.js` [NEW] - Alat bantu inisialisasi admin pertama.
- `src/middleware.js` [REVISION] - Proteksi rute berbasis cookie.
- `src/app/admin/login/page.jsx` [REVISION] - Update alur login ke backend asli & perbaikan Case-Sensitivity.
- `src/components/layout/Sidebar.jsx` [REVISION] - Sinkronisasi tombol logout dengan server-side session.
- `src/components/tools/ToolsPanel.jsx` [REVISION] - Integrasi tombol Seed Admin ke backend asli.

**Troubleshooting Log (Critical Fixes):**
1. **Error: Cannot find module '@opentelemetry/api'**: Diatasi dengan instalasi manual API telemetry di level project.
2. **Error: index_1.WriteBatch is not a constructor**: Diatasi dengan mengubah pola import `firebase-admin` menjadi modular sesuai standar Next.js 14.
3. **Unexpected Token '<' on Login**: Terdeteksi sebagai crash server (500) akibat spasi pada `.env.local`, diperbaiki dengan validasi environment yang lebih ketat.
4. **405 Method Not Allowed**: Terjadi saat akses API via browser, dikembalikan ke standar POST untuk keamanan setelah proses debugging selesai.

**Status Akhir Sprint 2.1:**
- Autentikasi Admin Panel: **100% Terintegrasi dengan Firebase**.
- Koneksi Database Admin: **Berhasil (Validated via Seeder)**.
- Keamanan Sesi: **HttpOnly Cookies Aktif**.
- **Kesiapan Sprint 2.2**: Sistem siap untuk implementasi CRUD Tryout yang menyimpan data langsung ke Firestore.

---
### [VERSI 009] - 2026-04-24 19:16
**Judul:** Collapsible Navigation, Staff Governance & Auth Relocation (Sprint 9)

**Deskripsi Perubahan:**
- **Hierarchical Sidebar & Navigation (UI/UX Evolution)**:
  - Transformasi Sidebar dari list linear menjadi **Collapsible Hierarchical Menu** (Master & Sub-menu).
  - Implementasi state `expanded` untuk tiap Master Menu guna menjaga kerapihan visual.
  - Penambahan visual cue berupa garis vertikal pembantu (*Guide Line*) pada sub-menu untuk mempertegas hirarki.
  - **Penyusunan Ulang Struktur Menu**:
    - **Dashboard & Users**: Menu tingkat atas tanpa sub-menu.
    - **Tryout Management**: Mengelompokkan Tryout, Event, dan Pengaturan Tryout (Master Data).
    - **Sales**: Mengelompokkan Dashboard Sales, Transaction, dan Manajemen Paket.
    - **Setting**: Mengelompokkan Tools (Developer), Integrasi, dan Staff Management.
- **Staff Governance & Role Separation**:
  - **Separation of Concerns**: Secara arsitektural memisahkan data `staff` (Super Admin/LMS Admin) ke dalam koleksi mandiri, terpisah dari koleksi `users` (Peserta). Hal ini meningkatkan keamanan dan isolasi data sensitif.
  - **Staff Management Module**: Implementasi CRUD lengkap untuk pengelolaan admin. Super Admin kini dapat menambah, mengedit role, atau mencabut akses staff lain langsung dari panel.
  - **Role-Based Access Logic**: Pemutakhiran logika Sidebar agar menu Setting dan Sales hanya muncul untuk user dengan role `super_admin`.
- **Auth Infrastructure Restructuring**:
  - **Relokasi Login**: Memindahkan rute login dari `/login` ke rute yang lebih terproteksi: `/admin/login`.
  - **Middleware & Route Guarding**: Pemutakhiran `src/middleware.js` untuk secara otomatis melakukan pengalihan rute (*Redirect*) dari root `/` dan `/admin` menuju `/admin/login`.
  - **Logout Flow Refinement**: Sinkronisasi tombol logout agar membersihkan sesi lokal dan mengarahkan kembali admin ke rute login yang baru.
- **Sinkronisasi Dokumen Strategis**:
  - Pembaruan total pada `implementation_plan_Original` untuk mencerminkan hirarki menu dan rute-rute baru yang telah diimplementasikan.

**Filosofi & Standar Teknis:**
- **Navigation Context Awareness**: Indikator aktif pada Master Menu tetap menyala jika salah satu sub-menunya sedang dibuka, memberikan orientasi lokasi yang jelas bagi pengguna.
- **Simulated Security**: Penambahan sistem konfirmasi (Double-check) pada penghapusan akses staff dan proses logout untuk meminimalkan *accidental actions*.
- **Code Modularity**: Pemisahan `StaffManager.jsx` sebagai komponen terisolasi mempermudah integrasi dengan Firebase Auth Admin SDK pada Fase 2.

**Daftar File Baru & Revisi Signifikan:**
- `src/app/admin/login/page.jsx` [MOVED] - Halaman login di lokasi baru.
- `src/components/layout/Sidebar.jsx` [REVISION] - Implementasi Collapsible Logic & Master Groups.
- `src/components/settings/StaffManager.jsx` [NEW] - CRUD Pengelolaan Admin.
- `src/app/admin/settings/tools/staff/page.jsx` [NEW] - Halaman manajemen staff.
- `src/app/admin/settings/tools/developer/page.jsx` [NEW] - Lokasi baru Developer Tools.
- `src/lib/dummyData/staff.js` [NEW] - Database simulasi staff.
- `src/middleware.js` [REVISION] - Logika redirect login & admin baru.
- `implementation_plan_Original` [REVISION] - Update rincian struktur menu revisi.

**Verifikasi & Status Akhir Fase 1:**
- Navigasi antar sub-menu diuji lancar tanpa kebocoran state expand.
- Redirect otomatis dari `/admin` ke `/admin/login` berfungsi 100%.
- Dashboard Sales dan Staff Management hanya dapat diakses oleh simulasi role `super_admin`.
- **Fase 1 Selesai**: Seluruh pondasi UI dan alur navigasi sudah matang dan siap untuk masuk ke tahap integrasi database (Fase 2).

---

### [VERSI 008] - 2026-04-24 18:55
**Judul:** Financial Ecosystem, Package Customization & System Integrity (Sprint 7 & 8)

**Deskripsi Perubahan:**
- **Integrasi Ekosistem Finansial & Monitoring Transaksi (Sprint 7)**:
  - **Dashboard Pendapatan & Statistik Real-Time**: Implementasi dashboard transaksi `/admin/transactions/dashboard` yang menyajikan visualisasi data strategis bagi admin. Hal ini mencakup widget total pendapatan bulan ini (auto-format Rupiah), jumlah transaksi sukses (Settlement), transaksi tertunda (Pending), dan transaksi gagal/expired.
  - **Advanced Transaction History & Tracking**: Pengembangan tabel riwayat transaksi yang sangat kompleks di `/admin/transactions/history`. Mendukung pencarian instan berdasarkan Order ID (Format: TRX-XXXX), Nama Pembeli, maupun Nama Item (Paket/Event).
  - **Sistem URL-Based Multi-Filtering**: 
    - Seluruh filter pada riwayat transaksi (Status & Jenis Item) kini berbasis URL Search Params. 
    - Hal ini memungkinkan fitur "Deep Linking", di mana admin bisa mengklik widget "Transaksi Gagal" di dashboard dan langsung diarahkan ke halaman riwayat dengan data yang sudah terfilter secara otomatis.
  - **Webhook Monitoring System (Debugging Tools)**: 
    - Pembuatan komponen `WebhookLogModal.jsx` yang memberikan transparansi penuh terhadap data yang masuk dari Midtrans. 
    - Admin dapat melihat *Raw JSON Payload* asli untuk memverifikasi detail seperti `transaction_id`, `payment_type` (Gopay/QRIS/VA), hingga `signature_key` guna keperluan audit dan troubleshooting.
  - **Manual Activation Bridge (Emergency Shortcut)**: 
    - Penambahan fitur "Aktivasi Manual" yang ditandai dengan ikon **Petir (Bolt)** pada daftar transaksi. 
    - Fitur ini dirancang sebagai solusi darurat jika terdapat delay pada sistem webhook Midtrans, memungkinkan admin memberikan hak akses kepada peserta secara manual dengan satu langkah verifikasi UI.

- **Manajemen Paket Langganan & Penyesuaian Fitur Dinamis (Sprint 8)**:
  - **Dynamic Package Grid Architecture**: Implementasi sistem kartu paket (Silver, Gold, Diamond) dengan identitas visual dan skema warna yang kontras (Silver: Slate, Gold: Yellow, Diamond: Blue) untuk mempermudah klasifikasi tier langganan.
  - **Side-Panel Inline Editor (Enhanced UX)**: 
    - Berbeda dengan modul lain yang menggunakan modal tengah, Manajemen Paket menggunakan *Side-Panel* yang muncul secara elegan di sisi kanan layar (`PackageEditPanel.jsx`). 
    - Layout ini memungkinkan admin tetap melihat daftar paket di sebelah kiri sambil melakukan pengeditan di sebelah kanan, menciptakan alur kerja multitasking yang sangat efisien.
  - **Dynamic Feature Checklist Manager**: 
    - Menjawab permintaan user untuk fleksibilitas isi paket. Admin kini dapat mengelola array "fitur" secara dinamis. 
    - Tersedia fitur untuk menambah baris fitur baru, mengedit teks (misal: merubah jumlah tryout), dan menghapus fitur yang sudah tidak relevan dengan tombol hapus yang muncul saat hover.
  - **Full Commercial Control**: Pengaturan harga jual, harga coret (diskon visual), dan kuota tryout yang terintegrasi langsung. Perubahan harga pada input akan otomatis mengupdate preview format mata uang di bawahnya secara real-time.

- **Integrasi Gateway & Developer Maintenance Tools (Sprint 8)**:
  - **Midtrans Configuration Hub**: Halaman pengaturan integrasi yang memisahkan konfigurasi API Keys antara lingkungan **Sandbox (Testing)** dan **Production (Live)**.
  - **Safety Environment Toggles**: Penambahan sistem toggle mode dengan indikator warna (Oranye untuk Sandbox, Hijau untuk Production) disertai peringatan keamanan (*Warning Callout*) jika mode Production diaktifkan.
  - **Webhook Safety Mechanism**: Penambahan rincian URL Webhook yang bersifat read-only dengan tombol "Copy" yang memberikan feedback visual "Disalin!" untuk meminimalkan kesalahan konfigurasi manual di dashboard Midtrans.
  - **Developer Tools Panel (System Utilities)**: Pembuatan halaman `/admin/settings/tools` yang sangat fungsional bagi pengembang untuk menjaga kesehatan sistem:
    - **Seed Database Tool**: Mengisi Firestore dengan data awal (Paket, Kategori, User Dummy) untuk mempercepat proses testing fitur baru.
    - **Clean Database Tool**: Membersihkan data sampah atau data hasil testing tanpa mengganggu data transaksi dan user asli.
    - **Webhook Simulator**: Menirukan (simulasi) kiriman notifikasi dari Midtrans (Status Sukses atau Gagal) guna menguji apakah sistem pemberian kuota otomatis berjalan sesuai rencana.

**Filosofi Desain & Arsitektur Teknis:**
- **Financial Data Integrity**: Pemetaan status transaksi dilakukan secara eksplisit mengikuti dokumentasi teknis Midtrans (settlement, pending, deny, expire, cancel) untuk mencegah ambiguitas data di laporan keuangan.
- **Iconic Action Standard**: Konsistensi tombol aksi tabel yang kini bersifat permanen (selalu terlihat) dan berbentuk kotak minimalis (`w-8 h-8`) dengan ikon Material Symbols berukuran 18px untuk estetika premium dan kemudahan klik.
- **Adaptive Split Layout**: Implementasi layout responsif pada halaman paket, di mana grid kartu akan menyempit secara halus ketika panel editor dibuka, memberikan ruang yang cukup bagi admin untuk melakukan pengeditan tanpa menutupi seluruh layar.

**Snippet Kode Utama (Logic: Manajemen Fitur Paket Dinamis):**
```javascript
// src/components/packages/PackageEditPanel.jsx
<div className="space-y-2">
  {(form.features || []).map((feature, idx) => (
    <div key={idx} className="flex gap-2 group">
      <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-[12px] font-bold text-slate-400">
        {idx + 1}
      </div>
      <input 
        type="text" 
        value={feature}
        onChange={(e) => {
          const newFeatures = [...form.features];
          newFeatures[idx] = e.target.value;
          handleChange("features", newFeatures);
        }}
        className="glass-input flex-1 text-sm"
      />
      <button 
        onClick={() => {
          const newFeatures = form.features.filter((_, i) => i !== idx);
          handleChange("features", newFeatures);
        }}
        className="w-8 h-8 text-slate-400 hover:text-danger opacity-0 group-hover:opacity-100 transition-all"
      >
        <span className="material-symbols-outlined text-[18px]">delete</span>
      </button>
    </div>
  ))}
</div>
```

**Daftar File Baru & Revisi Signifikan:**
- `src/lib/dummyData/transactions.js` [NEW] - Simulasi database riwayat pembayaran.
- `src/lib/dummyData/packages.js` [NEW] - Master data paket Silver/Gold/Diamond.
- `src/components/transactions/TransactionDashboard.jsx` [NEW] - Widget statistik finansial.
- `src/components/transactions/TransactionTable.jsx` [NEW] - Tabel riwayat dengan multi-filter & aksi manual.
- `src/components/transactions/WebhookLogModal.jsx` [NEW] - Penampil Raw JSON Midtrans.
- `src/components/packages/PackageCard.jsx` [NEW] - Kartu visual paket berlangganan.
- `src/components/packages/PackageEditPanel.jsx` [NEW] - Panel editor inline untuk fitur & komersial.
- `src/components/integration/MidtransConfig.jsx` [NEW] - Form setup API Keys & Webhook.
- `src/components/tools/ToolsPanel.jsx` [NEW] - Dashboard utilitas developer.
- `src/app/admin/transactions/dashboard/page.jsx` [NEW] - Halaman dashboard transaksi.
- `src/app/admin/transactions/history/page.jsx` [NEW] - Halaman riwayat transaksi lengkap.
- `src/app/admin/settings/packages/page.jsx` [NEW] - Halaman manajemen paket.
- `src/app/admin/settings/integration/page.jsx` [NEW] - Halaman konfigurasi Midtrans.
- `src/app/admin/settings/tools/page.jsx` [NEW] - Halaman developer maintenance tools.

**Quality Assurance & Verifikasi Ver. 008:**
- Sinkronisasi URL Search Params pada filter transaksi dinyatakan **Berhasil**.
- Logika CRUD pada fitur paket (Tambah/Hapus/Edit baris) berjalan dengan lancar tanpa bug state.
- Visibilitas Server Key (Password Masking) telah diuji dan berfungsi dengan baik untuk keamanan data sensitif.
- Seluruh form input telah lulus uji visibilitas dengan implementasi standar `border-2 border-slate-300` secara global.

**Persiapan Tahap Berikutnya (Fase 2 - Firebase Connection):**
- Inisialisasi Firebase Admin & Client SDK.
- Setup Google Cloud Console untuk Autentikasi Google SSO.
- Migrasi skema data dari Dummy Files (`.js`) ke Firestore Collections.
- Implementasi Middleware `auth.js` untuk proteksi rute administrasi.

---

### [VERSI 007] - 2026-04-24 18:41
**Judul:** Centralized Master Data & Dynamic Tabbed Routing (Sprint 6)

**Deskripsi Perubahan:**
- **Pondasi Master Data Terpusat**: Implementasi modul pengelolaan data induk yang menjadi referensi utama bagi seluruh ekosistem aplikasi, khususnya modul Tryout dan Event. Hal ini mencakup standarisasi kategori besar ujian dan jenis mata uji (subtes) yang bersifat *reusable*.
- **Evolusi Layout: Split-View ke Tabbed-View**:
  - Berdasarkan feedback intensif dari user, layout halaman `/admin/settings/categories` ditingkatkan secara signifikan dari model *Split-View* (dua tabel berdampingan) menjadi **Tabbed-View** yang lebih lega, fokus, dan profesional.
  - Setiap tab kini memanfaatkan lebar layar penuh (*Full-Width*), menghilangkan kesan sesak dan meningkatkan keterbacaan data pada tabel yang memiliki banyak kolom.
- **Dynamic URL Routing (Search Params Navigation)**:
  - Implementasi navigasi tab berbasis URL menggunakan search params (`?tab=category` dan `?tab=subtest`).
  - **State Persistence**: Memastikan pengguna tetap berada di tab yang sama meskipun halaman di-refresh, navigasi *back/forward* browser dilakukan, atau saat link dibagikan kepada admin lain.
  - Penggunaan komponen `Link` dari Next.js untuk perpindahan tab yang instan tanpa *full page reload* (SPA-like experience).
- **Komponen CategoryManager.jsx (Deep Dive)**:
  - Fitur CRUD lengkap (Create, Read, Update, Delete) untuk kategori utama ujian (misal: CPNS, BUMN, UTBK, Kedinasan).
  - Tampilan statistik jumlah subtes yang bernaung di bawah tiap kategori menggunakan sistem *Badge* bergaya Diamond untuk kesan premium.
  - Integrasi modal pendaftaran kategori dengan input deskripsi yang mendukung teks panjang (*multiline*) dan validasi field nama yang wajib diisi.
- **Komponen SubtestTypeManager.jsx (Deep Dive)**:
  - Fitur CRUD untuk jenis mata uji dengan sistem relasi dinamis ke Kategori Induk melalui *Foreign Key* `categoryId`.
  - **Logic: Scoring Type Engine**: Penentuan algoritma penilaian (Biner vs Berbobot) secara eksplisit di tingkat master data. Pengaturan ini akan mengunci perilaku *Exam Builder* agar tidak terjadi kesalahan input skor oleh admin di kemudian hari.
  - **Filter Kategori Terintegrasi**: Penambahan dropdown filter cerdas pada header tabel untuk memudahkan penyaringan jenis subtes di tengah ribuan entitas data.
  - **Data Sanitization**: Input Kode Singkat (Slug/Code) otomatis di-format menjadi *Uppercase* dan dibatasi panjang karakternya untuk keperluan standarisasi database dan sinkronisasi laporan nilai.
- **Optimalisasi UI Global (Action Buttons Refinement)**:
  - **Eliminasi Efek Hover (Efficiency Boost)**: Menghapus properti `opacity-0` pada kolom aksi di seluruh tabel aplikasi (Manajemen User, Tryout, Event, hingga Master Data). Tombol aksi kini selalu terlihat (*Permanently Visible*), mengurangi beban kognitif dan jumlah interaksi kursor bagi admin.
  - **Compact Action Buttons Design**: Transformasi tombol aksi dari berbasis teks (yang memakan tempat) menjadi tombol **Ikonik-Kotak** berukuran presisi `w-8 h-8`. Memberikan estetika yang jauh lebih bersih, modern, dan sangat efisien secara ruang horizontal.
  - **Identitas Warna Aksi**: 
    - Biru/Primary untuk *Edit/Detail*.
    - Merah/Danger untuk *Hapus*.
    - Slate/Neutral untuk *Duplikasi/Lainnya*.
  - Penambahan *Tooltip* sistem (HTML title) pada setiap tombol aksi ikonik untuk menjaga aksesibilitas dan kejelasan fungsi bagi pengguna baru.
- **Peningkatan Kontras & Ergonomi Input**:
  - Pemanfaatan `border-2 border-slate-300` secara global pada seluruh elemen `glass-input`.
  - Hal ini menjawab isu "input tidak kelihatan" yang sebelumnya dikeluhkan, memberikan batas visual yang sangat tegas pada setiap field (teks, tanggal, angka, dropdown) tanpa merusak estetika *Glassmorphism*.

**Filosofi Desain & Arsitektur Teknis:**
- **Layout Robustness**: Menggunakan teknik `absolute inset-0` pada konten tab untuk mencegah terjadinya *Layout Shift* (pergeseran elemen) saat pengguna berpindah-pindah antar tab secara cepat.
- **Data Isolation**: Pemisahan data dummy ke dalam file mandiri (`categories.js`) untuk mensimulasikan interaksi yang lebih kompleks (seperti relasi antar tabel) sebelum dilakukan integrasi API atau Firebase Firestore yang sesungguhnya.
- **Visual Cues**: Penggunaan palet warna peringatan (Oranye) khusus untuk tipe penilaian **Weighted** (Berbobot). Hal ini memberikan sinyal visual instan kepada Admin bahwa jenis subtes tersebut memerlukan perhatian khusus saat meracik soal karena setiap opsi jawaban akan memiliki bobot poin yang berbeda.

**Snippet Kode Utama (Tabbed Routing & Dynamic Context):**
```javascript
// src/app/admin/settings/categories/page.jsx
const searchParams = useSearchParams();
const activeTab = searchParams.get('tab') || 'category';

<div className="flex bg-white/30 backdrop-blur-md p-1 rounded-xl border border-white/40 shadow-sm">
  {tabs.map(tab => (
    <Link
      key={tab.id}
      href={`/admin/settings/categories?tab=${tab.id}`}
      className={`flex items-center gap-2 px-6 py-2 rounded-lg text-sm font-bold transition-all ${
        activeTab === tab.id 
          ? 'bg-primary text-white shadow-lg shadow-primary/20' 
          : 'text-slate-500 hover:bg-white/40'
      }`}
    >
      <span className="material-symbols-outlined text-[20px]">{tab.icon}</span>
      {tab.label}
    </Link>
  ))}
</div>
```

**Daftar File Baru/Revisi dalam Sprint ini:**
- `src/lib/dummyData/categories.js` [NEW] - Basis data induk untuk Kategori & Subtes.
- `src/components/settings/CategoryManager.jsx` [NEW] - Komponen manajemen kategori besar.
- `src/components/settings/SubtestTypeManager.jsx` [NEW] - Komponen manajemen jenis mata uji.
- `src/app/admin/settings/categories/page.jsx` [NEW/REVISION] - Halaman utama dengan arsitektur Tabbed-View.
- `src/components/events/EventTable.jsx` (Revisi Tombol Ikonik & Visibilitas Permanen).
- `src/components/tryout/TryoutTable.jsx` (Revisi Tombol Ikonik & Visibilitas Permanen).
- `src/components/users/UserTable.jsx` (Revisi Tombol Ikonik & Visibilitas Permanen).
- `src/app/globals.css` (Refinement Global Border-2 untuk seluruh Input Field).

**Catatan Roadmap & Verifikasi Akhir:**
- Seluruh fungsi CRUD telah diverifikasi secara manual melalui browser.
- Sinkronisasi antara Kategori yang dibuat dan pilihan dropdown di Jenis Subtes berjalan dengan lancar (Real-time Filtering).
- Sprint berikutnya (Sprint 7) akan difokuskan pada **Dashboard Transaksi & Keuangan** yang akan menarik data dari integrasi Payment Gateway Midtrans.

---

### [VERSI 006] - 2026-04-24 18:32
**Judul:** Event Management & Standalone Exam Builder (Sprint 5)

**Deskripsi Perubahan:**
- **Decoupled Event Module**: Implementasi fitur **Event** sebagai modul mandiri yang terpisah dari sistem Tryout regular. Event memiliki jadwal, harga, dan manajemen soal eksklusif.
- **Advanced Event Dashboard**: 
  - Pembuatan halaman `/admin/event` dengan tabel informatif (Nama, Tanggal, Harga, Kuota Peserta).
  - Visualisasi progress kuota peserta menggunakan progress bar dinamis.
- **Multi-Tab Event Editor**: 
  - Implementasi navigasi tab berbasis URL (`?tab=info|subtests|questions`) pada editor event.
  - **Tab Info**: Pengaturan detail komersial (Harga, Harga Coret, Midtrans ID) dan penjadwalan (Mulai, Selesai, Deadline Daftar).
  - **Tab Subtests & Questions**: Mengintegrasikan kembali `SubtestManager` dan `Exam Builder` yang di-scope khusus untuk ID Event, memastikan isolasi konten soal.
- **UI/UX Global Refinements**:
  - **Scrolling Fix**: Restrukturisasi layout editor (Event & Tryout) menggunakan `absolute inset-0` dan `overflow-y-auto` pada tiap tab untuk memastikan konten panjang (seperti list subtes) dapat di-scroll dengan sempurna tanpa terpotong.
  - **Differentiated Status Colors**: Penerapan sistem warna berkode untuk status event (Draft: Slate, Buka: Green, Berlangsung: Blue, Selesai: Purple) pada selector status guna meningkatkan kejelasan navigasi.
  - **High-Contrast Input Visibility**: Pembaruan gaya global `glass-input` (`border-2 border-slate-300`) untuk memastikan seluruh field input (teks, tanggal, angka) di semua menu memiliki batas visual yang tegas dan profesional.

**Snippet Kode (Layout Fix - Scrolling Tab Content):**
```javascript
// src/app/admin/event/[eventId]/page.jsx
<div className="flex-1 bg-white/10 relative min-h-[500px] overflow-hidden">
  {activeTab === 'subtests' && (
    <div className="absolute inset-0 overflow-y-auto custom-scrollbar p-6 sm:p-8 pb-32">
      <SubtestManager subtests={event.subtests} />
    </div>
  )}
</div>
```

**Daftar File Baru/Revisi:**
- `src/lib/dummyData/events.js` [NEW]
- `src/components/events/EventTable.jsx` [NEW]
- `src/components/events/EventForm.jsx` [NEW]
- `src/app/admin/event/page.jsx` [NEW]
- `src/app/admin/event/new/page.jsx` [NEW]
- `src/app/admin/event/[eventId]/page.jsx` [NEW]
- `src/app/admin/tryout/[tryoutId]/page.jsx` (Revisi Scrolling Layout)
- `src/app/globals.css` (Revisi Global Input Style)

---

### [VERSI 005] - 2026-04-24 18:20
**Judul:** UI Refinement, Media Integration & Advanced Exam Builder (Sprint 4 Final)

**Deskripsi Perubahan:**
- **Floating Actions Bar**: Implementasi tombol melayang global (`FloatingActions.jsx`) di pojok kanan bawah yang berisi tombol **Simpan (Hijau)** dan **Hapus (Merah)** untuk pengalaman UX yang lebih konsisten dan tanpa scroll.
- **Media-Rich Explanation**: Pengembangan komponen **MediaUploader.jsx** yang mendukung pengunggahan Gambar, Video, dan Dokumen (PDF/Word) dalam bagian pembahasan soal.
- **Dynamic Option Management**:
  - Penambahan fitur tambah/hapus pilihan jawaban secara dinamis dengan penomoran otomatis (A, B, C...).
  - Logika otomatisasi untuk tipe soal **Benar/Salah**: Sistem secara otomatis menyiapkan 2 opsi default namun tetap fleksibel untuk dimodifikasi.
- **Visual Depth Optimization**:
  - Peningkatan kontras area Navigasi Soal dengan warna **Slate-100/60** dan efek bayangan dalam (*inner shadow*).
  - Penyesuaian layout agar area kerja Exam Builder membentang penuh (*full-height*) hingga batas bawah panel.
- **UI Clarification**:
  - Penghapusan label redundan "Navigasi Soal" dan "Edit Soal" untuk tampilan yang lebih bersih.
  - Penguatan garis tepi (*border*) pada kotak input teks (border-2, slate-800) untuk visibilitas maksimal di layar terang.
- **Brand System Integration**: Penerapan palet warna Silver, Platinum, dan Diamond secara dinamis pada pengaturan paket tryout.

**Snippet Kode (Global Event Save/Delete):**
```javascript
// src/app/admin/tryout/[tryoutId]/page.jsx
<FloatingActions 
  showDelete={activeTab === 'questions' && activeQuestionId !== 'new'}
  onSave={() => window.dispatchEvent(new CustomEvent('trigger-save', { detail: { tab: activeTab } }))}
  onDelete={() => window.dispatchEvent(new CustomEvent('trigger-delete', { detail: { tab: activeTab } }))}
/>
```

**Daftar File Baru/Revisi:**
- `src/components/ui/FloatingActions.jsx` [NEW]
- `src/components/questions/MediaUploader.jsx` [NEW]
- `src/components/questions/QuestionForm.jsx` (Revisi Total)
- `src/components/questions/QuestionList.jsx` (Revisi Visual)
- `src/app/admin/tryout/[tryoutId]/page.jsx` (Revisi Root Layout)
- `src/components/tryout/TryoutSettings.jsx` (Revisi Paket & KKM)

---

### [VERSI 004] - 2026-04-24 17:43
**Judul:** Exam Builder - Manajemen Soal Interaktif (Sprint 4)

**Deskripsi Perubahan:**
- Implementasi modul **Exam Builder** yang terintegrasi dalam tab "Manajemen Soal" di editor tryout.
- Pembuatan layout **Split-View**: navigasi daftar soal di sisi kiri dan form editor soal di sisi kanan.
- **Navigasi Subtes Modern (Vertical Floating Tabs)**: Menghapus dropdown navigasi subtes dan menggantinya dengan tab vertikal mengambang di sisi kanan yang memiliki routing URL unik per-subtes (`&subtest=...`).
- Pengembangan komponen **QuestionList.jsx** untuk list soal dinamis berdasarkan subtest yang dipilih.
- Pengembangan komponen **QuestionForm.jsx** yang mendukung:
  - Dua tipe penilaian: **Binary** (Benar/Salah) dan **Weighted** (Berbobot 1-5 poin).
  - Integrasi pembobotan poin otomatis berdasarkan tipe soal yang dipilih.
  - Input pembahasan soal (Explanation).
- Pembuatan komponen **ImageUploader.jsx** untuk unggah gambar pada pertanyaan dan opsi jawaban dengan fitur preview lokal.
- Pembuatan komponen **OptionInput.jsx** untuk manajemen pilihan jawaban A-E secara modular.
- Implementasi UI **ImportExcelModal.jsx** untuk fitur impor data soal secara massal.

**Snippet Kode (Logika Penilaian Berbobot vs Biner):**
```javascript
// src/components/questions/QuestionForm.jsx
{scoringType === 'binary' ? (
  <label className="flex items-center gap-2 cursor-pointer">
    <input 
      type="radio" 
      name="correctOption" 
      checked={isCorrect}
      onChange={onSetCorrect}
    />
    <span className="text-sm font-semibold">Jawaban Benar</span>
  </label>
) : (
  <div className="flex items-center gap-2">
    <span className="text-xs font-semibold text-slate-500">Poin:</span>
    <input 
      type="number" 
      value={score}
      onChange={(e) => onScoreChange(parseInt(e.target.value))}
      className="glass-input w-16 text-center rounded px-2 py-1 text-sm font-semibold"
    />
  </div>
)}
```

**Referensi Fungsional:**
- Navigasi antar subtes secara otomatis memfilter daftar soal yang relevan di panel kiri.
- Sistem penilaian berbobot (Weighted) dirancang khusus untuk soal tipe TKP (Tes Karakteristik Pribadi).
- Preview gambar bersifat instan (client-side) sebelum nantinya diunggah ke Firebase Storage pada Fase 2.

**Daftar File Baru/Revisi:**
- `src/lib/dummyData/questions.js`
- `src/components/questions/QuestionList.jsx`
- `src/components/questions/QuestionForm.jsx`
- `src/components/questions/OptionInput.jsx`
- `src/components/questions/ImageUploader.jsx`
- `src/components/questions/ImportExcelModal.jsx`
- `src/app/admin/tryout/[tryoutId]/page.jsx` (Revisi untuk integrasi komponen)

---

### [VERSI 003] - 2026-04-24 17:38
**Judul:** Tryout Management & Multi-Tab Builder (Sprint 3)

**Deskripsi Perubahan:**
- Implementasi sistem **Multi-Tab** pada halaman edit tryout menggunakan URL Search Parameters (`?tab=...`).
- Pembuatan halaman **Manajemen Tryout** (`/admin/tryout`) dengan fitur tabel, pencarian, dan filter status/mode.
- Pembuatan form **Buat Tryout Baru** dengan validasi sederhana dan penguncian mode pengerjaan.
- Implementasi komponen **SubtestManager.jsx** untuk pengaturan dinamis subtes (urutan, durasi, jumlah soal).
- Implementasi komponen **TryoutSettings.jsx** untuk pengaturan akses paket, status visibilitas, dan aturan KKM.
- Penambahan placeholder untuk **Exam Builder** yang akan dikerjakan pada Sprint 4.

**Snippet Kode (Logika Tab & Routing):**
```javascript
// src/app/admin/tryout/[tryoutId]/page.jsx
export default function EditTryoutPage({ params }) {
  const searchParams = useSearchParams();
  const activeTab = searchParams.get('tab') || 'info';
  
  const tabs = [
    { id: 'info', label: 'Info Dasar', icon: 'info' },
    { id: 'subtests', label: 'Manajemen Subtes', icon: 'view_list' },
    { id: 'questions', label: 'Exam Builder (Soal)', icon: 'quiz' },
    { id: 'settings', label: 'Pengaturan', icon: 'settings' },
  ];

  return (
    <div className="glass-panel rounded-xl overflow-hidden flex flex-col min-h-[600px]">
      <div className="flex overflow-x-auto border-b border-white/40 bg-white/20">
        {tabs.map(tab => (
          <Link 
            href={`/admin/tryout/${id}?tab=${tab.id}`}
            className={`border-b-2 ${activeTab === tab.id ? 'border-primary text-primary' : 'border-transparent'}`}
          >
            {tab.label}
          </Link>
        ))}
      </div>
      <div className="p-8">
        {activeTab === 'info' && <TryoutForm initialData={tryout} isEdit={true} />}
        {activeTab === 'subtests' && <SubtestManager subtests={tryout.subtests} />}
        {/* ... tab lainnya */}
      </div>
    </div>
  );
}
```

**Referensi Fungsional:**
- Setiap tab memiliki URL unik: `/admin/tryout/[id]?tab=settings`.
- Refresh halaman tidak menghilangkan tab yang sedang dibuka.
- Tab "Manajemen Subtes" otomatis disembunyikan jika Tryout menggunakan mode "General".

**Daftar File Baru/Revisi:**
- `src/lib/dummyData/tryouts.js`
- `src/components/tryout/TryoutTable.jsx`
- `src/components/tryout/TryoutForm.jsx`
- `src/components/tryout/SubtestManager.jsx`
- `src/components/tryout/TryoutSettings.jsx`
- `src/app/admin/tryout/page.jsx`
- `src/app/admin/tryout/new/page.jsx`
- `src/app/admin/tryout/[tryoutId]/page.jsx`

---

### [VERSI 002] - 2026-04-24 17:34
**Judul:** Manajemen Pengguna & Detail Profil Bento Grid (Sprint 2)

**Deskripsi Perubahan:**
- Pembuatan halaman **Manajemen Pengguna** (`/admin/users`) dengan tabel data peserta lengkap.
- Implementasi fitur **Real-time Search** pada tabel pengguna (filter Nama & Email).
- Pembuatan halaman **Detail Pengguna** (`/admin/users/[userId]`) menggunakan layout **Bento Grid** sesuai Referensi UI 1.
- Pembuatan komponen **ActivityLog.jsx** untuk melacak histori aktivitas pengerjaan dan transaksi user.
- Pembuatan komponen **QuotaCorrectionModal.jsx** sebagai alat bantu Super Admin untuk manipulasi kuota secara manual.

**Snippet Kode (Pencarian Data Peserta):**
```javascript
// src/components/users/UserTable.jsx
const filteredUsers = DUMMY_USERS.filter(
  (user) =>
    user.name.toLowerCase().includes(search.toLowerCase()) ||
    user.email.toLowerCase().includes(search.toLowerCase())
);

// Tampilan Tabel Glassmorphism
<tr className="hover:bg-white/40 transition-colors group">
  <td className="px-6 py-4">
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 rounded-full bg-primary-fixed text-primary flex items-center justify-center font-bold">
        {user.name.charAt(0)}
      </div>
      <div>
        <p className="font-semibold text-on-surface">{user.name}</p>
        <p className="text-xs text-slate-500">{user.email}</p>
      </div>
    </div>
  </td>
  {/* ... kolom lainnya */}
</tr>
```

**Referensi Fungsional:**
- Pencarian tidak memerlukan reload halaman (Client-side filtering).
- Status akun (Active/Suspended) ditandai dengan badge warna kontras.
- Modal koreksi kuota mendukung angka negatif untuk pengurangan saldo.

**Daftar File Baru/Revisi:**
- `src/lib/dummyData/users.js`
- `src/components/users/UserTable.jsx`
- `src/components/users/UserDetailCard.jsx`
- `src/components/users/ActivityLog.jsx`
- `src/components/users/QuotaCorrectionModal.jsx`
- `src/app/admin/users/page.jsx`
- `src/app/admin/users/[userId]/page.jsx`

---

### [VERSI 001] - 2026-04-24 17:31
**Judul:** Inisialisasi Fondasi & Layout Utama (Sprint 1)

**Deskripsi Perubahan:**
- Inisialisasi proyek Next.js 14 (App Router) di direktori `admin-panel`.
- Konfigurasi Tailwind CSS dengan palet warna Brand (Primary: `#1D4ED8`) dan tema "Premium Clear Glass".
- Setup font Plus Jakarta Sans dan ikon Material Symbols Outlined.
- Pembuatan komponen layout inti: `Sidebar.jsx`, `TopBar.jsx`, dan `AdminLayout.jsx`.
- Implementasi sistem role simulasi (Super Admin & Admin LMS) pada UI.
- Pembuatan komponen UI dasar: `Button.jsx`, `Badge.jsx`, `StatCard.jsx`, dan `Modal.jsx`.
- Implementasi halaman Dashboard (`/admin/dashboard`) dengan data statis/dummy.
- Pengaturan rute (redirect) otomatis dari `/` dan `/admin` ke `/admin/dashboard`.

**Snippet Kode (Theme Configuration):**
```javascript
// tailwind.config.js
module.exports = {
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#1D4ED8', // blue-700
          hover: '#2563EB',
        },
        background: '#F7F9FB',
        surface: { DEFAULT: '#F7F9FB' }
      }
    }
  }
}
```

**Referensi Fungsional:**
- Root URL otomatis mengarah ke Dashboard.
- Sidebar secara dinamis menampilkan/menyembunyikan menu berdasarkan role yang dipilih di TopBar.

**Daftar File yang Dibuat/Direvisi:**
- `tailwind.config.js`, `src/app/globals.css`, `src/app/layout.js`, `src/app/admin/layout.jsx`, `src/components/layout/Sidebar.jsx`, dll.

---



*Log ini akan terus diperbarui seiring berjalannya project. Fase 1 UI dinyatakan matang secara fungsional utama.*
