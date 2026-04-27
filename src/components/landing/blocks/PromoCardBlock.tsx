import { Tag } from 'lucide-react';

export default function PromoCardBlock({ config, theme, onLoginClick }: any) {
  return (
    <section className="py-8 md:py-12 bg-slate-50 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto">
        <div className={`bg-white rounded-2xl md:rounded-3xl border-2 border-dashed ${theme.primaryText.replace('text', 'border')} p-6 md:p-8 text-center relative shadow-xl shadow-slate-200/50`}>
          <div className={`absolute -top-3.5 md:-top-4 left-1/2 -translate-x-1/2 px-3 md:px-4 py-1 md:py-1.5 rounded-full ${theme.primary} text-white font-bold text-[10px] md:text-sm shadow-md flex items-center gap-1.5 md:gap-2 uppercase tracking-widest whitespace-nowrap`}>
            <Tag className="w-3 h-3 md:w-4 md:h-4" />
            {config.badge || "Promo Spesial"}
          </div>
          
          <h2 className="text-xl md:text-2xl lg:text-3xl font-black text-slate-800 mt-3 md:mt-4 mb-2 md:mb-3">{config.title || "Diskon Terbatas"}</h2>
          <p className="text-sm md:text-base text-slate-600 mb-5 md:mb-6">{config.subtitle || "Gunakan kesempatan ini untuk mendapatkan paket dengan harga terbaik."}</p>
          
          <button 
            onClick={onLoginClick}
            className={`w-full sm:w-auto px-6 py-3 md:px-8 md:py-3 ${theme.cta} text-white rounded-xl font-bold shadow-lg hover:opacity-90 transition-opacity text-sm md:text-base`}
          >
            {config.ctaText || "Ambil Promo"}
          </button>
        </div>
      </div>
    </section>
  );
}
