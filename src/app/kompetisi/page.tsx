'use client';

import { Award, Trophy, Users } from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import CompetitionCard from '@/components/packages/CompetitionCard';
import PageHeader from '@/components/ui/PageHeader';
import StatCard from '@/components/ui/StatCard';

const competitions = [
  {
    id: 1,
    day: '15',
    month: 'MEI',
    year: '2026',
    title: 'Tryout Nasional Sertifikasi Pengurus Koperasi',
    description:
      'Uji kompetensi pengurus koperasi desa dengan simulasi nyata sesuai standar Kementerian Koperasi.',
    benefits: ['120 soal pilihan ganda', 'Pembahasan video lengkap', 'Sertifikat digital', 'Leaderboard nasional'],
    price: 75000,
    originalPrice: 150000,
    registrants: 1248,
    badge: 'Paling Populer',
    duration: '180 menit',
    level: 'Intermediate',
  },
  {
    id: 2,
    day: '22',
    month: 'MEI',
    year: '2026',
    title: 'Simulasi Ujian Manajemen Koperasi Tingkat Nasional',
    description:
      'Soal HOTS manajemen keuangan, SDM, dan strategi organisasi koperasi desa berbasis kasus nyata.',
    benefits: ['100 soal HOTS', 'Analisis kelemahan otomatis', 'Rekomendasi belajar', 'Konsultasi tutor'],
    price: 89000,
    originalPrice: 180000,
    registrants: 867,
    badge: 'Baru',
    duration: '150 menit',
    level: 'Advanced',
  },
  {
    id: 3,
    day: '05',
    month: 'JUN',
    year: '2026',
    title: 'Tryout Kompetensi Akuntansi Koperasi Desa',
    description:
      'Latihan soal akuntansi koperasi mencakup SHU, neraca, laporan keuangan, dan standar PSAK 27.',
    benefits: ['80 soal hitungan', 'Studi kasus realistis', 'Template Excel', 'Video pembahasan'],
    price: 69000,
    originalPrice: 140000,
    registrants: 542,
    duration: '120 menit',
    level: 'Intermediate',
  },
  {
    id: 4,
    day: '12',
    month: 'JUN',
    year: '2026',
    title: 'Uji Coba Regulasi & Hukum Koperasi 2026',
    description:
      'Update terbaru UU Perkoperasian, Permenkop, dan implementasi Kopdes Merah Putih 2026.',
    benefits: ['90 soal regulasi', 'Materi terbaru 2026', 'Rangkuman PDF', 'Grup diskusi'],
    price: 59000,
    originalPrice: 120000,
    registrants: 324,
    duration: '120 menit',
    level: 'Beginner',
  },
];

export default function KompetisiPage() {
  return (
    <AppShell>
      <div className="p-6 md:p-10 max-w-6xl mx-auto">
        <PageHeader
          eyebrow="Event Nasional"
          title="Kompetisi Tryout Nasional"
          subtitle="Bersaing dengan ribuan pengurus koperasi desa dari seluruh Indonesia dan raih sertifikat resmi."
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8">
          <StatCard icon={Users} label="Total peserta aktif" value="12.847" accent="blue" />
          <StatCard icon={Trophy} label="Kompetisi bulan ini" value="4" accent="amber" />
          <StatCard icon={Award} label="Sertifikat diterbitkan" value="8.932" accent="emerald" />
        </div>

        <div className="mt-10">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl font-bold text-slate-900">Event Mendatang</h2>
            <div className="flex items-center gap-2 text-sm">
              <button className="px-3 py-1.5 rounded-lg bg-blue-700 text-white font-semibold text-xs">Semua</button>
              <button className="px-3 py-1.5 rounded-lg text-slate-700 hover:bg-slate-100 font-semibold text-xs">Mei 2026</button>
              <button className="px-3 py-1.5 rounded-lg text-slate-700 hover:bg-slate-100 font-semibold text-xs">Juni 2026</button>
            </div>
          </div>

          <div className="space-y-4">
            {competitions.map((competition) => (
              <CompetitionCard key={competition.id} {...competition} />
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
