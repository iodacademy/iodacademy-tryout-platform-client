import { Star } from 'lucide-react';

export default function TestimonialsBlock({ config, theme }: any) {
  const items = config.items || [];
  
  return (
    <section className="py-12 md:py-20 bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-10 md:mb-16">
          <h2 className="text-2xl md:text-3xl lg:text-4xl font-black text-slate-900 mb-3 md:mb-4">{config.title || "Apa Kata Mereka?"}</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
          {items.map((t: any, i: number) => (
            <div key={i} className="bg-white p-6 md:p-8 rounded-2xl md:rounded-3xl shadow-lg shadow-slate-200/50 border border-slate-100">
              <div className="flex gap-1 mb-3 md:mb-4">
                {[...Array(5)].map((_, idx) => (
                  <Star key={idx} className="w-4 h-4 md:w-5 md:h-5 fill-amber-400 text-amber-400" />
                ))}
              </div>
              <p className="text-sm md:text-base text-slate-700 italic mb-6 md:mb-8 leading-relaxed">"{t.quote}"</p>
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 md:w-12 md:h-12 rounded-full ${theme.primaryLight} flex items-center justify-center font-bold ${theme.primaryText} text-lg md:text-xl shrink-0`}>
                  {t.name?.charAt(0)}
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm md:text-base">{t.name}</h4>
                  <p className="text-[11px] md:text-xs text-slate-500">{t.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
