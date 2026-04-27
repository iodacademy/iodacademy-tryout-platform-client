export type SubtestKey = 'TWK' | 'TIU' | 'TKP';
export type AccentColor = 'blue' | 'emerald' | 'amber';
export type TryoutStatus = 'done' | 'pending';

export interface BaseQuestion {
  q: string;
  options: string[];
}

export interface ObjectiveQuestion extends BaseQuestion {
  correct: number;
  scores?: never;
}

export interface PersonalityQuestion extends BaseQuestion {
  scores: [number, number, number, number, number];
  correct?: never;
}

export type QuestionItem = ObjectiveQuestion | PersonalityQuestion;
export type QuestionMap = Record<SubtestKey, QuestionItem[]>;

export interface SubtestInfo {
  name: string;
  short: SubtestKey;
  description: string;
  color: AccentColor;
  passing: number;
  maxPerQ: number;
}

export type SubtestInfoMap = Record<SubtestKey, SubtestInfo>;

export interface TryoutItem {
  id: number;
  name: string;
  score: number | null;
  avg: number;
  date: string;
  status: TryoutStatus;
}

export interface DemoUser {
  nama: string;
  nik: string;
  unit: string;
  initials: string;
  photoURL?: string;
}

export const SUBTEST_ORDER: SubtestKey[] = ['TWK', 'TIU', 'TKP'];

export const QUESTIONS: QuestionMap = {
  TWK: [
    {
      q: 'UU No. 25 Tahun 1992 tentang Perkoperasian menyebutkan bahwa asas koperasi Indonesia adalah...',
      options: [
        'Demokrasi ekonomi',
        'Kekeluargaan',
        'Gotong royong',
        'Musyawarah mufakat',
        'Keadilan sosial',
      ],
      correct: 1,
    },
    {
      q: 'Nilai-nilai koperasi yang tercermin dalam Pancasila terutama terkandung dalam sila ke...',
      options: [
        'Satu - Ketuhanan Yang Maha Esa',
        'Dua - Kemanusiaan yang Adil dan Beradab',
        'Tiga - Persatuan Indonesia',
        'Empat - Kerakyatan yang Dipimpin oleh Hikmat Kebijaksanaan',
        'Lima - Keadilan Sosial bagi Seluruh Rakyat Indonesia',
      ],
      correct: 4,
    },
    {
      q: 'Tokoh yang dikenal sebagai Bapak Koperasi Indonesia adalah...',
      options: [
        'Ir. Soekarno',
        'Drs. Mohammad Hatta',
        'Ki Hajar Dewantara',
        'R. Aria Wiriatmaja',
        'Margono Djojohadikusumo',
      ],
      correct: 1,
    },
    {
      q: 'Hari Koperasi Nasional Indonesia diperingati setiap tanggal...',
      options: ['1 Juni', '12 Juli', '17 Agustus', '20 Mei', '28 Oktober'],
      correct: 1,
    },
    {
      q: 'Perangkat organisasi koperasi menurut UU Perkoperasian terdiri atas...',
      options: [
        'Ketua, Sekretaris, dan Bendahara',
        'Rapat Anggota, Pengurus, dan Pengawas',
        'Pendiri, Anggota, dan Karyawan',
        'Dewan Penasehat, Pengurus, dan Anggota',
        'Manajer, Kepala Unit, dan Staf',
      ],
      correct: 1,
    },
  ],
  TIU: [
    {
      q: 'Koperasi Sukamaju memperoleh SHU sebesar Rp60.000.000. Dalam AD/ART, 40% dialokasikan untuk jasa modal dan 25% untuk jasa usaha kepada anggota. Berapa total SHU yang dibagikan kepada anggota?',
      options: [
        'Rp24.000.000',
        'Rp36.000.000',
        'Rp39.000.000',
        'Rp45.000.000',
        'Rp54.000.000',
      ],
      correct: 2,
    },
    {
      q: 'Perhatikan deret berikut: 3, 7, 15, 31, 63, ... Bilangan yang tepat untuk mengisi titik-titik adalah...',
      options: ['95', '107', '121', '127', '135'],
      correct: 3,
    },
    {
      q: 'Pak Andi, Pak Budi, dan Pak Candra adalah pengurus koperasi. Pak Andi lebih tua dari Pak Budi. Pak Candra lebih muda dari Pak Budi. Siapa yang paling muda?',
      options: [
        'Pak Andi',
        'Pak Budi',
        'Pak Candra',
        'Pak Andi dan Pak Budi sama muda',
        'Tidak dapat ditentukan',
      ],
      correct: 2,
    },
    {
      q: 'Semua pengurus koperasi adalah anggota koperasi. Sebagian anggota koperasi tidak hadir dalam RAT. Simpulan yang paling tepat adalah...',
      options: [
        'Semua pengurus tidak hadir dalam RAT',
        'Semua pengurus hadir dalam RAT',
        'Sebagian pengurus tidak hadir dalam RAT',
        'Tidak ada pengurus yang hadir dalam RAT',
        'Tidak dapat disimpulkan',
      ],
      correct: 4,
    },
    {
      q: 'Seorang anggota menabung Rp2.000.000 dengan bunga majemuk 5% per tahun. Berapa total tabungannya setelah 2 tahun?',
      options: [
        'Rp2.200.000',
        'Rp2.205.000',
        'Rp2.210.000',
        'Rp2.250.000',
        'Rp2.400.000',
      ],
      correct: 1,
    },
  ],
  TKP: [
    {
      q: 'Sebagai pengurus koperasi desa, Anda menemukan seorang anggota yang kecewa dengan pembagian SHU tahun ini. Apa yang Anda lakukan?',
      options: [
        'Membiarkan karena pembagian sudah sesuai AD/ART',
        'Mendengarkan keluhannya, menjelaskan perhitungan dengan transparan, dan mendiskusikan di RAT berikutnya',
        'Meminta pengawas menegur anggota tersebut',
        'Menjelaskan aturan secara singkat tanpa membuka ruang diskusi',
        'Mengarahkan anggota ke sekretariat untuk membaca AD/ART sendiri',
      ],
      scores: [2, 5, 1, 3, 3],
    },
    {
      q: 'Laporan keuangan bulanan koperasi terlambat seminggu karena data dari unit simpan pinjam belum lengkap. Tindakan Anda adalah...',
      options: [
        'Menyalahkan unit simpan pinjam dalam rapat pengurus',
        'Menunggu sampai data masuk meski laporan terus mundur',
        'Membantu unit simpan pinjam merapikan data dan membuat SOP pencatatan bersama',
        'Melaporkan ke ketua koperasi dan menunggu arahan',
        'Menyusun laporan dengan data yang ada dulu dan merevisi nanti',
      ],
      scores: [1, 2, 5, 3, 4],
    },
    {
      q: 'Anda menemukan selisih kas Rp500.000 tanpa bukti transaksi yang jelas. Apa yang Anda lakukan?',
      options: [
        'Menutup selisih dengan uang pribadi tanpa melapor',
        'Mengabaikan karena jumlahnya tidak besar',
        'Segera melapor kepada bendahara dan pengawas, lalu investigasi bersama',
        'Mencatat sebagai kerugian tanpa melakukan penelusuran',
        'Menunggu sampai audit akhir tahun untuk diklarifikasi',
      ],
      scores: [1, 1, 5, 2, 3],
    },
    {
      q: 'Rekan sesama pengurus meminta Anda meminjamkan dana koperasi secara tunai tanpa prosedur untuk keperluan pribadinya yang mendesak. Sikap Anda:',
      options: [
        'Meminjamkan dengan catatan pribadi tanpa prosedur',
        'Menolak dan menjelaskan prosedur pinjaman resmi yang harus dilalui',
        'Meminjamkan setelah ada persetujuan lisan dari ketua',
        'Meminjamkan sebagian kecil saja sebagai bantuan',
        'Mengarahkan rekan menggunakan jalur pinjaman anggota biasa',
      ],
      scores: [1, 5, 2, 2, 4],
    },
    {
      q: 'Ada pelatihan manajemen koperasi berbayar yang 50% biayanya harus ditanggung pribadi. Anda akan...',
      options: [
        'Tidak ikut karena biaya mahal',
        'Ikut namun meminta koperasi menanggung seluruh biaya',
        'Mengusulkan patungan bersama pengurus lain yang berminat',
        'Ikut dengan biaya pribadi sebagai investasi pengembangan diri',
        'Menunggu ada pelatihan gratis dari dinas koperasi',
      ],
      scores: [1, 2, 4, 5, 3],
    },
  ],
};

export const SUBTEST_INFO: SubtestInfoMap = {
  TWK: {
    name: 'Tes Wawasan Kebangsaan',
    short: 'TWK',
    description: 'Pengetahuan tentang Pancasila, UUD 1945, dan regulasi koperasi',
    color: 'blue',
    passing: 65,
    maxPerQ: 5,
  },
  TIU: {
    name: 'Tes Intelegensia Umum',
    short: 'TIU',
    description: 'Kemampuan numerik, verbal, dan logika',
    color: 'emerald',
    passing: 80,
    maxPerQ: 5,
  },
  TKP: {
    name: 'Tes Karakteristik Pribadi',
    short: 'TKP',
    description: 'Kemampuan bersikap dan berperilaku sebagai pengurus',
    color: 'amber',
    passing: 156,
    maxPerQ: 5,
  },
};

export const INITIAL_TRYOUTS: TryoutItem[] = [];

export const DUMMY_USER: DemoUser = {
  nama: 'User',
  nik: '',
  unit: 'Peserta',
  initials: 'U',
};