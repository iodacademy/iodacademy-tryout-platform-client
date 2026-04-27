import React from 'react';
import { BookOpen } from 'lucide-react';

export default function SyllabusSection() {
  const syllabusData = [
    {
      title: "Tes Potensi Kognitif",
      subtitle: "±50 menit - ambang batas 110",
      items: [
        "1. Bahasa",
        "2. Hitungan",
        "3. Pengetahuan Umum",
        "4. Pola Gambar",
        "5. Abstraksi Ruang",
        "6. Menentukan Bentuk"
      ]
    },
    {
      title: "Tes Manajemen Koperasi",
      subtitle: "20 soal pilihan ganda",
      items: [
        "1. Pemahaman dan Penerapan Prinsip Manajemen Koperasi",
        "2. Tata Kelola Koperasi",
        "3. Pengelolaan Usaha",
        "4. Pengelolaan Keuangan Koperasi",
        "5. Pelayanan Anggota Koperasi",
        "6. Pengembangan Kelembagaan Koperasi"
      ]
    },
    {
      title: "Tes Manajemen Kampung Nelayan",
      subtitle: "20 soal pilihan ganda",
      items: [
        "1. Tata Kelola Usaha di Bidang Kelautan dan Perikanan",
        "2. Pengelolaan Sumber Daya di Bidang Kelautan dan Perikanan",
        "3. Operasional Usaha di Bidang Kelautan dan Perikanan",
        "4. Pemberdayaan Masyarakat pada Usaha Kelautan dan Perikanan",
        "5. Aspek Kelembagaan di Bidang Kelautan dan Perikanan"
      ]
    }
  ];

  return (
    <section className="py-20 bg-[#e4f0ff] overflow-hidden">
      <div className="max-w-4xl mx-auto px-6">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-black text-slate-900 mb-4">
            KISI-KISI DARI PEMERINTAH
          </h2>
        </div>

        <div className="space-y-6">
          {syllabusData.map((section, idx) => (
            <div key={idx} className="bg-white rounded-2xl overflow-hidden shadow-lg shadow-blue-900/5 border border-white">
              {/* Header Card */}
              <div className="bg-[#2a68e8] px-6 py-5 flex items-center gap-5">
                <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shrink-0">
                  <BookOpen className="w-6 h-6 text-[#2a68e8]" strokeWidth={2.5} />
                </div>
                <div>
                  <h3 className="text-xl md:text-2xl font-bold text-white mb-0.5">
                    {section.title}
                  </h3>
                  <p className="text-blue-100 text-sm md:text-base italic">
                    {section.subtitle}
                  </p>
                </div>
              </div>
              
              {/* Body Card */}
              <div className="p-6 md:p-8">
                <div className="flex flex-wrap gap-3">
                  {section.items.map((item, itemIdx) => (
                    <div 
                      key={itemIdx}
                      className="px-4 py-2 rounded-full border border-slate-800 text-sm font-medium text-slate-800 bg-white"
                    >
                      {item}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
