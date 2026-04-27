import { Sparkles, ArrowRight } from 'lucide-react';

export default function HeroBlock({ config, theme, onLoginClick }: any) {
  return (
    <section className="relative pt-12 pb-16 md:pt-24 md:pb-20 lg:pt-32 lg:pb-28 overflow-hidden px-4">
      <div className={`absolute top-0 right-0 w-[400px] h-[400px] md:w-[800px] md:h-[800px] ${theme.primaryLight} rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 opacity-50`} />
      <div className={`absolute bottom-0 left-0 w-[300px] h-[300px] md:w-[600px] md:h-[600px] ${theme.primaryLight} rounded-full blur-3xl translate-y-1/3 -translate-x-1/3 opacity-50`} />
      
      <div className="max-w-7xl mx-auto relative z-10">
        <div className="text-center max-w-4xl mx-auto">
          {config.badge && (
            <div className={`inline-flex items-center gap-1.5 md:gap-2 px-3 py-1 md:py-1.5 rounded-full ${theme.primaryLight} ${theme.primaryText} text-[10px] md:text-sm font-bold mb-4 md:mb-8 border border-slate-200/50 shadow-sm`}>
              <Sparkles className="w-3 h-3 md:w-4 md:h-4" />
              <span>{config.badge}</span>
            </div>
          )}
          
          <h1 className={`text-3xl sm:text-4xl md:text-5xl lg:text-7xl font-black text-slate-900 tracking-tight leading-[1.2] md:leading-[1.1] mb-4 md:mb-8`}>
            {config.title || "Judul Utama Hero"}
          </h1>
          
          <p className="text-sm md:text-lg lg:text-xl text-slate-600 mb-8 md:mb-12 max-w-2xl mx-auto leading-relaxed px-2">
            {config.subtitle || "Deskripsi singkat yang menjelaskan nilai dari platform."}
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 md:gap-4 px-4 sm:px-0">
            <button 
              onClick={onLoginClick}
              className={`w-full sm:w-auto px-6 py-3.5 md:px-8 md:py-4 ${theme.cta} ${theme.ctaHover} text-white rounded-xl md:rounded-2xl font-bold text-base md:text-lg shadow-xl shadow-black/5 hover:-translate-y-1 transition-all duration-300 flex items-center justify-center gap-2`}
            >
              {config.ctaText || "Daftar Sekarang"}
              <ArrowRight className="w-4 h-4 md:w-5 md:h-5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
