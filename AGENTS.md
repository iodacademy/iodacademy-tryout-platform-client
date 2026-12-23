# AGENTS.md — Panduan untuk AI Agent (`iodacademy-tryout-platform-client`)

Dokumen ini berisi aturan wajib bagi AI coding agent yang bekerja di repositori aplikasi peserta **TryoutIn**.

---

## 1. Ruang Lingkup & Folder yang Boleh Diubah

- **Boleh diubah sesuai kebutuhan tugas:**
  - `src/` — Kode halaman, API routes, komponen, utilitas, dan store aplikasi peserta.
  - `public/images/` — Aset gambar publik aplikasi.
  - `README.md` dan `AGENTS.md` — Dokumentasi proyek.
  - Berkas konfigurasi root (`package.json`, `next.config.mjs`, `tailwind.config.ts`, `tsconfig.json`, `.gitignore`) hanya jika relevan dengan tugas dan disetujui dalam lingkup perubahan.
- **Dilarang diubah, dibuat, atau di-commit ke repositori:**
  - Berkas environment (`.env`, `.env.local`, `.env.*.local`).
  - Folder hasil instalasi/build (`node_modules/`, `.next/`, `dist/`, `out/`).
  - Berkas sementara, log, cache compiler, atau skrip uji coba ad-hoc (`*.log`, `*.tsbuildinfo`, skrip seed/simulasi sekali pakai).
  - Dokumen internal atau dokumen sensitif di dalam `public/` (berkas di `public/` otomatis terekspos ke publik saat deploy).
- **Koordinasi lintas aplikasi:**
  - Perubahan yang memengaruhi struktur data Firestore bersama, format hasil ujian, atau kontrak dengan panel admin (`iodacademy-tryout-platform-admin`) harus dicatat jelas dan disetujui sebelum diterapkan.

---

## 2. Keamanan & Larangan Kredensial di Kode

- **Dilarang keras menulis kunci, token, secret, PIN, atau kata sandi di dalam kode sumber atau dokumentasi** (termasuk API key Mayar/Midtrans, `FIREBASE_PRIVATE_KEY`, service account JSON, atau credential contoh).
- Semua rahasia harus dibaca melalui `process.env.*` pada sisi server.
- Variabel rahasia server (tanpa prefix `NEXT_PUBLIC_`) **tidak boleh** diimpor, direferensikan, atau dikirim ke komponen `'use client'` maupun browser.
- Jangan mengandalkan `uid`, status transaksi, kunci jawaban, atau nilai skor yang dikirim langsung dari browser tanpa verifikasi token dan perhitungan di server.
- Pertahankan komentar dan dokumentasi yang sudah ada apabila tidak terkait dengan perubahan yang sedang dikerjakan.

---

## 3. Kewajiban Pemeriksaan Sebelum Selesai

Sebelum menyatakan pekerjaan selesai atau membuat commit/PR, agent **wajib** menjalankan dan memastikan lolos:

1. **Typecheck:**
   ```bash
   npm run typecheck
   ```
2. **Lint:**
   - Jalankan perintah lint jika script `lint` tersedia di `package.json` (contoh: `npm run lint`), dan jangan menonaktifkan aturan lint/TypeScript hanya untuk menyembunyikan error.
   - *(Catatan: apabila script `lint` belum tersedia di `package.json`, catat hal tersebut secara jujur pada laporan verifikasi.)*
3. **Build produksi:**
   ```bash
   npm run build
   ```

Jika ada pemeriksaan yang gagal atau tidak bisa dijalankan (misalnya karena dependensi atau `.env.local` belum tersedia), laporkan apa adanya dan jangan mengklaim lulus.

---

## 4. Alur Kerja Git & Branch

- **Jangan pernah melakukan commit atau push langsung ke branch `main`.**
- Selalu buat branch baru per pekerjaan/Issue (misalnya `fix/...`, `feat/...`, `docs/...`).
- Pastikan diff bersih (`git status`) dan tidak ada file sementara yang ikut ter-stage sebelum commit.
