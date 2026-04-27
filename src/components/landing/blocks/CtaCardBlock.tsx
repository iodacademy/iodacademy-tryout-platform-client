import { ArrowRight } from 'lucide-react';

export default function CtaCardBlock({ config, theme, onLoginClick }: any) {
  return (
    <section className="py-12 md:py-20 bg-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className={`p-8 md:p-12 lg:p-16 rounded-[2rem] ${theme.primary} relative overflow-hidden shadow-2xl`}>
          
          {/* Gradient Overlay for "shade ke gelap" */}
          <div className="absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-black/40" />
          
          {/* Ornamen Bulat-Bulat */}
          <div className="absolute -top-24 -right-12 w-64 h-64 rounded-full border-[40px] border-white/5 pointer-events-none" />
          <div className="absolute top-1/2 -right-32 w-80 h-80 rounded-full border-[60px] border-black/10 -translate-y-1/2 pointer-events-none" />
          <div className="absolute -bottom-24 left-12 w-48 h-48 rounded-full bg-white/5 pointer-events-none" />
          <div className="absolute top-12 left-1/2 w-24 h-24 rounded-full bg-black/5 pointer-events-none" />
          
          <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8 md:gap-12 text-left">
            <div className="flex-1">
              <h2 className={`text-3xl md:text-4xl lg:text-5xl font-black text-white leading-tight ${config.subtitle !== "" ? 'mb-4' : ''}`}>
                {config.title || "Siap untuk Mencapai Skor Terbaikmu?"}
              </h2>
              {config.subtitle !== "" && (
                <p className="text-white/90 text-sm md:text-lg max-w-2xl leading-relaxed">
                  {config.subtitle ?? "Bergabunglah sekarang dengan ratusan peserta lainnya dan mulailah pengalaman Tryout tercanggih. Langkah pertamamu menuju kelulusan dimulai di sini."}
                </p>
              )}
            </div>
            
            <div className="shrink-0 w-full md:w-auto">
              <button 
                onClick={onLoginClick}
                className={`w-full md:w-auto px-8 py-4 bg-white ${theme.primaryText} hover:bg-slate-50 hover:scale-105 rounded-xl md:rounded-2xl font-bold text-base md:text-lg shadow-xl transition-all duration-300 flex items-center justify-center gap-3`}
              >
                {config.ctaText || "Daftar Sekarang"}
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
