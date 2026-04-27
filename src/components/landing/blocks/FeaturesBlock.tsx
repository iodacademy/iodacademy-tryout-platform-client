import { ShieldCheck, Zap, Sparkles, BookOpen, Target, Award } from 'lucide-react';

const ICON_MAP: Record<string, any> = {
  ShieldCheck,
  Zap,
  Sparkles,
  BookOpen,
  Target,
  Award,
};

export default function FeaturesBlock({ config, theme }: any) {
  const items = config.items || [];
  
  return (
    <section className={`py-12 md:py-20 ${theme.primaryLight}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-10 md:mb-16">
          <h2 className="text-2xl md:text-3xl lg:text-4xl font-black text-slate-900 mb-3 md:mb-4">{config.title || "Kenapa Memilih Kami?"}</h2>
          <p className="text-sm md:text-base text-slate-600 max-w-2xl mx-auto px-2">{config.subtitle || "Sistem yang dirancang khusus untuk memaksimalkan potensi belajarmu."}</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-8">
          {items.map((f: any, i: number) => {
            const IconComponent = ICON_MAP[f.icon] || Sparkles;
            return (
              <div key={i} className="bg-white p-6 md:p-8 rounded-2xl md:rounded-3xl shadow-lg shadow-slate-200/50 border border-slate-100 hover:-translate-y-1 md:hover:-translate-y-2 transition-transform duration-300">
                <div className={`w-12 h-12 md:w-14 md:h-14 ${theme.primaryLight} ${theme.primaryText} rounded-xl md:rounded-2xl flex items-center justify-center mb-4 md:mb-6`}>
                  <IconComponent className="w-6 h-6 md:w-7 md:h-7" />
                </div>
                <h3 className="text-lg md:text-xl font-bold text-slate-900 mb-2 md:mb-3">{f.title}</h3>
                <p className="text-sm md:text-base text-slate-600 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
