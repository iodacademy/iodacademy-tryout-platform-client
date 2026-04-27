import React from 'react';

export default function TrustBarSection() {
  const stats = [
    { value: "10,000+", label: "Peserta Aktif" },
    { value: "1000+", label: "Soal HOTS Potensi Kognitif" },
    { value: "600+", label: "Soal HOTS Manajemen Koperasi/Perikanan dan Kelautan" },
    { value: "95%", label: "Standar BKN dan BUMN" },
  ];

  return (
    <section className="py-12 border-y border-slate-200 bg-white">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-4 divide-x-0 md:divide-x divide-slate-200">
          {stats.map((stat, i) => (
            <div key={i} className="text-center px-4 flex flex-col items-center justify-center">
              <div className="text-3xl sm:text-4xl font-black text-blue-700 mb-2">
                {stat.value}
              </div>
              <div className="text-sm font-bold text-slate-600 max-w-[200px]">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
