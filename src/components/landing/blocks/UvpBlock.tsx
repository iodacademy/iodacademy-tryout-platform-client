import { CheckCircle2 } from 'lucide-react';

export default function UvpBlock({ config, theme }: any) {
  const items = config.items || [];

  return (
    <section className="py-12 md:py-20 bg-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid lg:grid-cols-2 gap-8 md:gap-12 items-center">
          <div className="order-2 lg:order-1">
            <h2 className="text-2xl md:text-3xl lg:text-4xl font-black text-slate-900 mb-4 md:mb-6 leading-tight text-center lg:text-left">
              {config.title || "Nilai Lebih Kami"}
            </h2>
            <p className="text-sm md:text-lg text-slate-600 mb-6 md:mb-8 leading-relaxed text-center lg:text-left px-2 lg:px-0">
              {config.subtitle || "Kami tidak hanya sekadar platform tryout biasa, kami berkomitmen memberikan pengalaman belajar terbaik."}
            </p>
            <ul className="space-y-3 md:space-y-4">
              {items.map((item: string, i: number) => (
                <li key={i} className="flex items-start gap-3 bg-slate-50 lg:bg-transparent p-3 lg:p-0 rounded-xl lg:rounded-none border lg:border-none border-slate-100">
                  <CheckCircle2 className={`w-5 h-5 md:w-6 md:h-6 ${theme.primaryText} shrink-0 mt-0.5`} />
                  <span className="text-sm md:text-base text-slate-700 font-medium">{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="relative order-1 lg:order-2 mb-4 lg:mb-0 max-w-sm mx-auto lg:max-w-none w-full">
            <div className={`absolute inset-0 ${theme.primaryLight} rounded-3xl transform rotate-3 scale-105`} />
            <div className="relative bg-slate-900 rounded-3xl p-6 md:p-8 shadow-2xl aspect-[4/3] flex items-center justify-center overflow-hidden">
               <div className="absolute inset-0 bg-gradient-to-tr from-slate-900 via-slate-800 to-slate-900" />
               <div className="relative z-10 text-center">
                 <div className={`w-16 h-16 md:w-20 md:h-20 mx-auto rounded-xl md:rounded-2xl ${theme.primary} flex items-center justify-center mb-4 md:mb-6 shadow-xl transform -rotate-6`}>
                   <span className="material-symbols-outlined text-white text-3xl md:text-4xl">rocket_launch</span>
                 </div>
                 <h3 className="text-xl md:text-2xl font-bold text-white mb-1 md:mb-2">Platform Modern</h3>
                 <p className="text-xs md:text-sm text-slate-400">Teknologi terkini untuk belajarmu</p>
               </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
