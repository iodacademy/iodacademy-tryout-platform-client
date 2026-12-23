# TryoutIn — Aplikasi Peserta (`iodacademy-tryout-platform-client`)

Aplikasi web peserta untuk platform tryout daring **TryoutIn** ([tryoutin.iodacademy.id](https://tryoutin.iodacademy.id)) oleh Ioda Academy. Dibangun dengan Next.js 14 (App Router) dan TypeScript.

---

## Teknologi Utama

- **Framework:** Next.js 14 (App Router), React 18, TypeScript
- **Styling & UI:** Tailwind CSS, Lucide Icons, SweetAlert2, Recharts
- **State Management:** Zustand (`src/store/examStore.ts`)
- **Autentikasi & Basis Data:** Firebase Auth (Google SSO), Firestore, Firebase Admin SDK
- **Pembayaran:** Mayar dan Midtrans Snap

---

## Cara Menjalankan Aplikasi Secara Lokal

1. **Pastikan prasyarat terpasang:**
   - Node.js 18+ (disarankan Node.js 20 LTS)
   - npm

2. **Pasang dependensi:**
   ```bash
   npm install
   ```

3. **Siapkan berkas environment:**
   - Buat berkas `.env.local` di akar proyek (minta konfigurasi environment *development* dari Lead Product).
   - **Jangan** pernah mem-commit berkas `.env` atau `.env.local` ke Git.

4. **Jalankan server pengembangan:**
   ```bash
   npm run dev
   ```
   Aplikasi akan berjalan di `http://localhost:3000`.

5. **Perintah pemeriksaan & produksi lainnya:**
   ```bash
   npm run typecheck   # Pemeriksaan tipe TypeScript (tsc --noEmit)
   npm run build       # Build aplikasi produksi Next.js
   npm run start       # Menjalankan hasil build produksi
   ```

---

## Daftar Variabel Environment (`.env.local`)

Berikut daftar variabel environment yang digunakan oleh aplikasi ini (tanpa nilai):

### 1. Aplikasi
- `NEXT_PUBLIC_APP_URL` — URL dasar aplikasi untuk redirect pembayaran (contoh: URL lokal saat development atau domain produksi).

### 2. Firebase Client (Browser)
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`
- `NEXT_PUBLIC_FIREBASE_REGISTERED_EMAIL_COLLECTIONS` *(opsional)* — Daftar koleksi Firestore yang diperiksa untuk email terdaftar (dipisah koma, default: `users`).
- `NEXT_PUBLIC_FIREBASE_REGISTERED_EMAIL_FIELDS` *(opsional)* — Daftar field email pada koleksi tersebut (dipisah koma, default: `email`).

### 3. Firebase Admin (Server)
- `FIREBASE_CLIENT_EMAIL` — Email service account Firebase Admin.
- `FIREBASE_PRIVATE_KEY` — Private key service account Firebase Admin (hanya di server, jangan gunakan prefix `NEXT_PUBLIC_`).

### 4. Sesi Autentikasi Server
- `AUTH_SESSION_SECRET` — Rahasia penandatanganan cookie sesi server (`ioda_session`). **Wajib** dikonfigurasi tersendiri di environment `production` (tidak fallback ke `FIREBASE_PRIVATE_KEY`); pada environment development lokal boleh memakai fallback `FIREBASE_PRIVATE_KEY` jika belum diset.

### 5. Pembayaran (Mayar & Midtrans)
- `MAYAR_SANDBOX_API_KEY` — API key Mayar mode sandbox (server).
- `MAYAR_PRODUCTION_API_KEY` — API key Mayar mode production (server).
- `MIDTRANS_SANDBOX_SERVER_KEY` — Server key Midtrans mode sandbox (server).
- `MIDTRANS_PRODUCTION_SERVER_KEY` — Server key Midtrans mode production (server).
- `NEXT_PUBLIC_MIDTRANS_SANDBOX_CLIENT_KEY` — Client key Midtrans Snap mode sandbox.
- `NEXT_PUBLIC_MIDTRANS_PRODUCTION_CLIENT_KEY` — Client key Midtrans Snap mode production.

---

## Struktur Folder

```text
.
├── public/                      # Aset statis publik (gambar, dsb.)
├── src/
│   ├── middleware.ts            # Pemeriksaan sesi akses halaman terproteksi
│   ├── app/                     # Next.js App Router (halaman & API routes)
│   │   ├── api/                 # Backend API routes (auth, payment, webhook, exam)
│   │   ├── dashboard/           # Dashboard peserta, profil, riwayat transaksi, top-up diamond
│   │   ├── katalog-tryout/      # Katalog & detail tryout
│   │   ├── kompetisi/           # Halaman kompetisi / event
│   │   ├── login/               # Halaman login Google SSO
│   │   ├── payment-success/     # Halaman pengembalian setelah pembayaran
│   │   ├── promo/               # Halaman promo dinamis
│   │   └── tryout-saya/         # Daftar tryout aktif, intro, ujian, hasil, pembahasan
│   ├── components/              # Komponen UI reusable per fitur
│   │   ├── auth/                # Komponen layar login
│   │   ├── exam/                # Engine ujian, navigator soal, tab subtes, dialog submit
│   │   ├── landing/             # Seksi & blok landing page
│   │   ├── layout/              # AppShell, Sidebar, BottomNav
│   │   ├── packages/            # Kartu paket & kompetisi
│   │   ├── pricing/             # Seksi harga & pembelian diamond
│   │   ├── tryout/              # Kartu & daftar tryout
│   │   └── ui/                  # Komponen UI umum (Logo, PageHeader, StatCard, pengumuman)
│   ├── data/                    # Definisi tipe & data fallback awal
│   ├── lib/                     # Utilitas & integrasi layanan
│   │   ├── auth/                # Helper sesi autentikasi client/server
│   │   ├── firebase/            # Konfigurasi Firebase Client/Admin, auth, & service Firestore
│   │   ├── midtrans/            # Loader script Midtrans Snap
│   │   ├── payment/             # Helper Mayar, Midtrans, & payment gateway
│   │   └── utils/               # Utilitas perhitungan skor & sanitasi
│   └── store/                   # State management Zustand untuk sesi ujian
├── next.config.mjs
├── package.json
├── tailwind.config.ts
└── tsconfig.json
```

---

## Alur Kerja GitHub

1. Buat **GitHub Issue** untuk setiap bug, temuan audit, atau fitur dengan label prioritas (`P0 keamanan`, `P1 bug`, `P2 rebranding`, atau `P3 fitur`).
2. Kerjakan perubahan di **branch tersendiri** (contoh: `fix/nama-perbaikan` atau `feat/nama-fitur`). **Dilarang push langsung ke `main`.**
3. Pastikan `npm run typecheck` dan `npm run build` lolos sebelum membuka **Pull Request** yang menautkan Issue terkait.
4. Gabungkan setelah di-review Lead Product dan lolos pengujian QA.
