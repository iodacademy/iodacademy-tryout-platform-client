import { Image as ImageIcon } from 'lucide-react';

export default function ImageUploadBlock({ config, theme }: any) {
  return (
    <section className="py-12 md:py-20 bg-white">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center">
        <h2 className="text-2xl md:text-3xl lg:text-4xl font-black text-slate-900 mb-3 md:mb-4">{config.title || "Kisi-Kisi Ujian"}</h2>
        <p className="text-sm md:text-base text-slate-600 mb-6 md:mb-10 max-w-2xl mx-auto px-2">{config.subtitle || "Pelajari materi yang akan diujikan agar persiapanmu lebih matang."}</p>
        
        {config.imageUrl ? (
          <div className="relative rounded-2xl md:rounded-3xl overflow-hidden shadow-lg md:shadow-2xl border-2 md:border-4 border-white mx-auto">
            <img src={config.imageUrl} alt="Kisi-kisi" className="w-full h-auto object-cover" />
          </div>
        ) : (
          <div className="bg-slate-50 border-2 border-dashed border-slate-300 rounded-2xl md:rounded-3xl p-10 md:p-20 flex flex-col items-center justify-center text-slate-400">
            <ImageIcon className="w-10 h-10 md:w-16 md:h-16 mb-3 md:mb-4 opacity-50" />
            <p className="text-sm md:text-base">Gambar kisi-kisi belum diunggah.</p>
          </div>
        )}
      </div>
    </section>
  );
}
