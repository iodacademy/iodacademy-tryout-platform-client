import React from 'react';
import Image from 'next/image';

export default function ScreenshotsSection() {
  const screenshots = [
    { src: '/images/ss-1.png', alt: 'Screenshot Halaman yang menampilkan subtes' },
    { src: '/images/ss-2.png', alt: 'Screenshot halaman soal yang ada gambar' },
    { src: '/images/ss-3.png', alt: 'Screenshot soal terkait manajemen koperasi' }
  ];

  return (
    <section className="py-20 bg-slate-50 overflow-hidden">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-black text-slate-900 mb-4">
            SOAL MIRIP DAN SESUAI JUKNIS PANSELNAS
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
          {screenshots.map((ss, i) => (
            <div key={i} className="relative aspect-[4/3] rounded-2xl overflow-hidden shadow-xl shadow-slate-200/50 bg-white border border-slate-200 group hover:-translate-y-2 transition-transform duration-300">
              <div className="absolute inset-0 flex items-center justify-center bg-slate-100/50">
                <span className="text-slate-400 font-medium text-sm flex flex-col items-center gap-2">
                  <span className="material-symbols-outlined text-3xl">image</span>
                  {ss.src}
                </span>
              </div>
              <Image 
                src={ss.src} 
                alt={ss.alt}
                fill
                className="object-cover relative z-10 opacity-0 transition-opacity duration-300 on-load-fade-in"
                onLoadingComplete={(img) => img.classList.remove('opacity-0')}
                onError={(e) => {
                  // Hide image if it fails to load so the placeholder shows
                  (e.target as HTMLImageElement).style.display = 'none';
                }}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
