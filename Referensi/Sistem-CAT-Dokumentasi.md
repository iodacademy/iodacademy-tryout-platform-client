# 📚 Dokumentasi Sistem CAT — Data & Business Logic
> Versi: April 2026 | Dibuat untuk referensi silang Admin Panel ↔ Aplikasi User

---

## 📌 Daftar Isi
1. [Struktur Hierarki Data Master](#1-hierarki-master-data)
2. [Struktur Firestore Collection](#2-struktur-firestore-collection)
3. [Sistem Penilaian (Scoring)](#3-sistem-penilaian-scoring)
4. [Sistem Passing Grade](#4-sistem-passing-grade)
5. [Sistem Paket Soal (Drilling)](#5-sistem-paket-soal)
6. [Alur Bisnis Lengkap (Business Flow)](#6-business-flow)
7. [Firestore Security Rules (Perlu Update)](#7-firestore-rules-yang-perlu-diupdate)
8. [Naming Convention (ID Dokumen)](#8-naming-convention-id-dokumen)
9. [Aturan Penting yang Tidak Boleh Dilanggar](#9-aturan-penting)

---

## 1. Hierarki Master Data

```
tryoutSettings/master/jenisCat/{catId}
│
├── Jenis CAT  (contoh: "Seleksi CPNS", "UTBK", "KOPDES")
│   slug: "CPNS" / "UTBK" / "KOPDES"
│
└── jenisTests: [...]   ← disimpan sebagai ARRAY di dalam dokumen
    │
    ├── Jenis Test  (contoh: "Tes Kemampuan Akademik", "Tes Integritas")
    │   id: "jt_tes-kemampuan-akademik_x1y2"
    │   code: "TKA"
    │   scoringType: "fixed" | "weighted" | "penalty"
    │   hasSubtests: true | false
    │   passingGradeEnabled: true | false
    │   passingGradeValue: 65.0
    │   passingGradeVisible: true | false
    │
    └── subtests: [...]   ← ARRAY di dalam objek Jenis Test
        └── Subtest  (contoh: "Penalaran Umum", "Pemahaman Bacaan")
            id: "st_penalaran-umum_a1b2"
            code: "PDT"
```

> ⚠️ **PENTING**: Jenis Test & Subtest bukan sub-koleksi Firestore — mereka disimpan sebagai **embedded array** di dalam dokumen `jenisCat`. Ini berarti setiap update pada satu test/subtest harus menulis ulang **seluruh array** `jenisTests`.

---

## 2. Struktur Firestore Collection

### 2.1. `tryoutSettings/master/jenisCat` — Master Hierarki Tes

```json
{
  "id": "cat_utbk_a1b2",
  "name": "UTBK / SNBT",
  "slug": "UTBK",
  "description": "Ujian Tulis Berbasis Komputer Seleksi Nasional...",
  "iconSlug": "school",
  "jenisTests": [
    {
      "id": "jt_tes-kemampuan-akademik_x9y8",
      "name": "Tes Kemampuan Akademik",
      "code": "TKA",
      "hasSubtests": true,
      "scoringType": "fixed",
      "passingGradeEnabled": true,
      "passingGradeValue": 55.0,
      "passingGradeVisible": false,
      "subtests": [
        { "id": "st_penalaran-umum_v1w2", "name": "Penalaran Umum", "code": "PDT" },
        { "id": "st_pemahaman-bacaan_m3n4", "name": "Pemahaman Bacaan", "code": "PBM" }
      ]
    },
    {
      "id": "jt_tes-wawasan-kebangsaan_z5x6",
      "name": "Tes Wawasan Kebangsaan",
      "code": "TWK",
      "hasSubtests": false,
      "scoringType": "penalty",
      "passingGradeEnabled": false
    }
  ],
  "createdAt": "timestamp"
}
```

---

### 2.2. `tryouts/{tryoutId}` — Tryout / Paket Soal

```json
{
  "id": "to_simulasi-nasional-cat-bkn_k7j8",
  "name": "Simulasi Nasional CAT BKN 2026",
  "categoryId": "cat_cpns_a1b2",
  "categoryName": "Seleksi CPNS",
  "categorySlug": "CPNS",
  "status": "online",  /* "online" | "offline" | "archived" */
  "isDuplicateDraft": false,
  "isUsedInEvent": true,

  /* Jenis test yang AKTIF di tryout ini (subset dari master) */
  "jenisTests": [
    {
      "id": "jt_tes-kemampuan-akademik_x9y8",
      "name": "Tes Kemampuan Akademik",
      "code": "TKA",
      "hasSubtests": true,
      "scoringType": "fixed",
      "subtests": [ ... ],
      "durationMinutes": 75,
      "order": 1
    }
  ],

  /* Konfigurasi Scoring (berlaku untuk SEMUA Paket Soal) */
  "scoringConfig": {
    "jt_tes-kemampuan-akademik_x9y8": {
      "pointCorrect": 5,
      "pointWrong": 0
    }
  },
  "penaltyConfig": {
    "jt_tes-wawasan-kebangsaan_z5x6": {
      "pointCorrect": 4,
      "pointWrong": -1,
      "pointUnanswered": 0
    }
  },
  "passingGradeConfig": {
    "jt_tes-kemampuan-akademik_x9y8": {
      "enabled": true,
      "value": 65.0,
      "showToParticipant": true
    }
  },

  "maxAttempts": 1,           /* Batas pengerjaan per pengguna */
  "assignedPackageIds": ["pkg_silver_h7j9", "pkg_gold_q1w2"],

  "totalQuestions": 0,        /* Deprecated, tiap paket punya soalnya sendiri */
  "createdAt": "timestamp",
  "updatedAt": "timestamp"
}
```

---

### 2.3. `tryouts/{tryoutId}/pakets/{paketId}` — Paket Soal (Drilling)

```json
{
  "id": "paket_1_a1b2",
  "name": "Paket 1",
  "orderIndex": 1,
  "createdAt": "timestamp"
}
```

---

### 2.4. `tryouts/{tryoutId}/pakets/{paketId}/questions/{questionId}` — Butir Soal

```json
{
  "id": "q_pdt_1_x1y2",
  "jenisTestId": "jt_tes-kemampuan-akademik_x9y8",
  "subtestId": "st_penalaran-umum_v1w2",   /* null jika hasSubtests=false */
  "orderIndex": 1,

  "text": "Teks soal (bisa HTML/Markdown)...",
  "images": ["https://firebasestorage..."],  /* Array, bisa 0 atau lebih gambar */
  "hasImage": true,

  "options": [
    {
      "label": "A",
      "text": "Jawaban pilihan A",
      "imageUrl": null,           /* URL gambar opsi (null jika tidak ada) */
      "isCorrect": false,
      "score": 0                  /* Untuk weighted: 1-5; untuk fixed: abaikan */
    },
    { "label": "B", "text": "...", "imageUrl": null, "isCorrect": true, "score": 5 }
  ],

  "explanation": "Pembahasan...",
  "explanationMedia": {
    "image": null,
    "video": null,
    "document": null
  },

  "importBatchId": "import_1745600000",  /* Ada jika soal dari import Excel */
  "createdAt": "timestamp",
  "updatedAt": "timestamp"
}
```

---

### 2.5. `packages/{packageId}` — Paket Langganan Pengguna

```json
{
  "id": "pkg_silver_h7j9",
  "name": "Silver",
  "badgeLabel": "Paling Populer",
  "price": 99000,
  "originalPrice": 199000,
  "quotaAmount": 5,           /* Berapa paket soal yang bisa diakses */
  "isFeatured": false,
  "isActive": true,
  "color": "blue",            /* Untuk UI: "blue" | "gold" | "purple" dst */
  "description": "...",
  "features": ["Akses 5 paket soal", "..."],
  "midtransItemId": "PKG-SILVER",
  "phase": "mvp",
  "createdAt": "timestamp",
  "updatedAt": "timestamp"
}
```

---

### 2.6. `events/{eventId}` — Event / Jadwal Pengerjaan

```json
{
  "id": "evt_simulasi-bkn-april-2026_p9q8",
  "title": "Simulasi Nasional BKN — April 2026",
  "tryoutId": "to_simulasi-nasional-cat-bkn_k7j8",
  "status": "published",      /* "draft" | "published" | "closed" | "archived" */
  "startDate": "timestamp",
  "endDate": "timestamp",
  "isPublic": true
}
```

---

### 2.7. `user_results/{docId}` — Hasil Pengerjaan Pengguna

> ⚠️ **Belum final** — Perlu disesuaikan dengan logika pengerjaan di Aplikasi User.

```json
{
  "userId": "uid_...",
  "tryoutId": "to_...",
  "paketId": "paket_1_a1b2",    /* Paket mana yang dikerjakan */
  "eventId": "evt_...",          /* Null jika dikerjakan mandiri */
  "startedAt": "timestamp",
  "submittedAt": "timestamp",
  "durationSeconds": 4500,

  "answers": {
    "q_pdt_1_x1y2": "B",         /* questionId: label jawaban yang dipilih */
    "q_twk_2_a2b3": "A"
  },

  "scores": {
    "jt_tes-kemampuan-akademik_x9y8": {
      "raw": 75,
      "scaled": 680,             /* Untuk TIU/TKA yang menggunakan skala 200-800 */
      "isPassed": true,
      "subtestScores": {
        "st_penalaran-umum_v1w2": 40,
        "st_pemahaman-bacaan_m3n4": 35
      }
    }
  },

  "totalScore": 75,
  "isPassed": true,
  "status": "submitted",
  "createdAt": "timestamp"
}
```

---

## 3. Sistem Penilaian (Scoring)

Ada **3 jenis sistem penilaian**, dikonfigurasi per Jenis Test di **Master Data** dan di-override nilainya per Tryout di tab **Konfigurasi**.

### 3.1. Fixed Point (Binary)
- **Kode**: `scoringType: "fixed"`
- Nilai **Benar** = X poin (default: 5)
- Nilai **Salah** = Y poin (default: 0) — biasanya 0
- Soal tidak dijawab = 0
- **Kapan dipakai**: TIU, TKA — soal pilihan ganda standar
- **Di Firestore**: `scoringConfig[jenisTestId]` → `{ pointCorrect, pointWrong }`

### 3.2. Scaled Weighting (Berbobot)
- **Kode**: `scoringType: "weighted"`
- Tidak ada konfigurasi global — setiap soal punya nilai sendiri
- **Kapan dipakai**: TKP (Tes Karakteristik Pribadi) — semua opsi punya skor (1-5)
- **Di Firestore**: Nilai disimpan di `options[i].score` di setiap soal
- **Catatan**: Tidak ada konsep "salah" — semua pilihan punya skor berbeda

### 3.3. Penalty System (Sistem Minus)
- **Kode**: `scoringType: "penalty"`
- Nilai **Benar** = X poin (default: 4)
- Nilai **Salah** = Y poin (default: -1)
- Nilai **Tidak dijawab** = Z poin (default: 0)
- **Kapan dipakai**: TWK, tes yang menginginkan peserta berpikir sebelum menjawab
- **Di Firestore**: `penaltyConfig[jenisTestId]` → `{ pointCorrect, pointWrong, pointUnanswered }`

### Diagram Alur Perhitungan Skor

```
Untuk setiap Jawaban Peserta:
  ↓
  Ambil scoringType dari jenisTests[x]
  ↓
  ┌─────────────────────────────────────────────┐
  │  fixed    → benar? +pointCorrect : +pointWrong │
  │  weighted → ambil options[jawaban].score      │
  │  penalty  → benar? +pointCorrect : kosong?    │
  │             +pointUnanswered : +pointWrong    │
  └─────────────────────────────────────────────┘
  ↓
  Akumulasi per jenisTestId → Total per Jenis Test
  ↓
  Bandingkan dengan passingGradeConfig (jika aktif)
```

---

## 4. Sistem Passing Grade

Passing Grade (PG) menentukan **apakah peserta LULUS atau GUGUR** dari satu Jenis Test tertentu. Sistem ini **berlapis dua**:

### Layer 1: Default PG di Master Data
Diatur di pengaturan Jenis Test (`JenisCatManager`), berlaku sebagai default untuk semua tryout yang menggunakan Jenis Test tersebut.

```
tryoutSettings/master/jenisCat/{catId}
└── jenisTests[x]
    ├── passingGradeEnabled: true
    ├── passingGradeValue: 65.0
    └── passingGradeVisible: true   ← apakah tampil ke peserta
```

### Layer 2: Override PG per Tryout
Admin dapat meng-override default dari Master di halaman Konfigurasi tryout. Jika override diisi, nilai ini yang digunakan.

```
tryouts/{tryoutId}
└── passingGradeConfig
    └── {jenisTestId}
        ├── enabled: true
        ├── value: 70.0              ← Override nilai
        └── showToParticipant: false
```

### Prioritas:
```
passingGradeConfig[testId] (di tryout) → MENANG
    ↓ jika tidak ada
passingGradeEnabled di jenisTests master → FALLBACK
```

### Logika Kelulusan (Untuk Aplikasi User):
```
isPassed = true (awal)

Untuk setiap Jenis Test yang dikerjakan:
  pgConfig = tryout.passingGradeConfig[testId] ?? masterTest
  if pgConfig.enabled:
    if skor[testId] < pgConfig.value:
      isPassed = false  ← GUGUR (satu test gagal = keseluruhan gugur)
      break
```

---

## 5. Sistem Paket Soal & Navigasi

### Konsep
Setiap Tryout memiliki **N Paket Soal** (Paket 1, Paket 2, dst.). Tujuannya adalah **drilling** — peserta berlatih berkali-kali dengan soal yang berbeda namun format yang sama.

### Aturan Penting:
1. **Konfigurasi (durasi, jenis test, scoring, PG) SAMA** untuk semua paket.
2. **Soal BERBEDA** untuk setiap paket — tidak ada sharing soal antar paket.
3. Kuota paket (`quotaAmount` di `packages`) menentukan **berapa banyak paket soal** yang bisa diakses user.

### Navigasi & State Management (PENTING untuk Developer)
Sistem Admin Panel menggunakan **URL-based Routing** untuk menjaga state navigasi tetap sinkron saat refresh atau dibagikan:
- **Base URL**: `/admin/tryout/[tryoutId]`
- **Tab Active**: Dikontrol oleh param `?tab=` (`info` | `settings` | `questions` | `advanced`)
- **Paket Active**: Dikontrol oleh param `?paketId=`
- **Subtest Active**: Dikontrol oleh param `?jenisTestId=` dan `?subtestId=`

> 💡 **Tips**: Selalu gunakan `searchParams` untuk mendeteksi konteks apa yang sedang dikerjakan user.

---

## 6. Business Flow

### Flow Admin (Admin Panel)
```
1. Setup Master Data
   Pengaturan → Jenis CAT → Tambah Jenis CAT → Tambah Jenis Test → Tambah Subtest

2. Buat Tryout
   Tryout → Buat Baru → Isi nama & pilih Jenis CAT

3. Konfigurasi Tryout
   TopBar Tab "Konfigurasi" → Aktifkan Jenis Test → Atur Durasi → Atur Scoring → Atur PG

4. Buat Paket Soal
   TopBar Tab "Soal" → Pilih Paket (akan tampil PacketSelector) → Buat Paket 1

5. Input Soal (per Paket)
   Klik Paket 1 → Sistem akan mengarahkan ke Editor Soal.
   Navigasi Subtest ada di samping kanan (Side Navigator):
   - Lingkaran aktif otomatis pindah ke urutan paling atas.
   - Label nama subtest muncul dinamis di samping lingkaran aktif.
    
6. Atur Aksesibilitas
   Tab Setting → Assign Paket Langganan mana yang bisa akses tryout ini
   Tab Info → Ubah status ke "Online"

7. Buat Event (Opsional)
   Events → Buat Event → Pilih Tryout → Set Jadwal
```

### Flow User (Aplikasi User)
```
1. User membeli Paket Langganan (Silver/Gold/Diamond)
   → Tersimpan di transactions & profil user

2. User browsing Tryout yang tersedia
   → Filter berdasarkan assignedPackageIds

3. User membuka Tryout
   → Melihat daftar Paket Soal (tapi terkunci sesuai kuota)

4. User klik Paket yang unlocked → Mulai mengerjakan
   → App membuat session di user_results

5. User menyelesaikan pengerjaan
   → Submit → Hitung skor berdasarkan scoringConfig & penaltyConfig
   → Bandingkan dengan passingGradeConfig
   → Simpan ke user_results/{docId}

6. User melihat hasil
   → Skor per Jenis Test, status Lulus/Gugur, pembahasan
```

---

## 7. Firestore Rules yang Perlu Diupdate

Setelah penambahan sub-koleksi `pakets`, **Security Rules lama** perlu diperbarui karena rules saat ini hanya mengizinkan `questions` langsung di bawah `tryouts`, bukan di bawah `pakets`.

### Rules yang Perlu Ditambahkan:

```js
// Tambahkan di dalam match /tryouts/{tryoutId}
match /pakets/{paketId} {
  allow read: if request.auth != null;
  allow write: if isStaff();

  match /questions/{qId} {
    allow read: if request.auth != null;
    allow write: if isStaff();
  }
}
```

### Rules Lama yang Perlu Dipertahankan (untuk kompatibilitas data lama):
```js
match /questions/{qId} {
  allow read: if request.auth != null;
  allow write: if isStaff();
}
```

---

## 8. Naming Convention (ID Dokumen)

Semua ID dokumen dibuat menggunakan format **human-readable** + **4 karakter random** sebagai pengaman duplikasi.

| Collection | Format ID | Contoh |
|---|---|---|
| `jenisCat` | `cat_{slug}_{rand4}` | `cat_utbk_a1b2` |
| `jenisCat.jenisTests[x].id` | `jt_{slug}_{rand4}` | `jt_tes-wawasan-kebangsaan_x9y8` |
| `jenisCat.jenisTests[x].subtests[y].id` | `st_{slug}_{rand4}` | `st_penalaran-umum_v1w2` |
| `tryouts` | `to_{slug}_{rand4}` | `to_simulasi-nasional_k7j8` |
| `tryouts/.../pakets` | `paket_{n}_{rand4}` | `paket_1_a1b2` |
| `tryouts/.../questions` | `q_{testSlug}_{order}_{rand4}` | `q_pdt_1_x1y2` |
| `packages` | `pkg_{slug}_{rand4}` | `pkg_silver_h7j9` |

---

## 9. Aturan Penting

### ✅ Wajib Dipahami
1. **Jika Jenis Test `hasSubtests: true`** → Soal HARUS punya `subtestId`. Soal tidak bisa langsung di level Jenis Test.
2. **Jika Jenis Test `hasSubtests: false`** → Soal disimpan dengan `subtestId: null`.
3. **Konfigurasi scoring & passing grade** disimpan di `tryouts/{id}` (bukan di soal), dan berlaku untuk **semua paket** dalam tryout tersebut.
4. **Soal bergambar** yang dihapus otomatis menghapus file dari Firebase Storage (via `deleteObject`).
5. **Soal yang sama URL gambarnya** tidak diupload ganda — ada sistem deduplication via `uploadedImageMap`.

### ⚠️ Hal yang Perlu Diimplementasikan (Belum Ada)
1. **Sistem akses paket per user** — Tracking `quotaAmount` vs paket yang sudah dibuka
2. **Kalkulasi skor di sisi client/server** — Logika scoring belum ada di aplikasi user
3. **Lock pada Field `scoringType`** saat tryout sudah online (ada validasi di UI tapi belum di Security Rules)
4. **Total soal per paket** — Saat ini hanya dihitung client-side di `PacketSelector`

### 🔐 Security Rules Saat Ini
- Staff: CRUD penuh ke semua collection
- User: Hanya READ ke `tryouts`, `events`, `tryoutSettings`, `packages`
- User: READ + CREATE ke `user_results` milik sendiri
- **BELUM ADA RULE** untuk `tryouts/{id}/pakets/*/questions` → Perlu ditambahkan!
