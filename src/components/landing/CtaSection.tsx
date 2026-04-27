import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export default function CtaSection() {
  return (
    <section className="py-20 md:py-32 bg-white px-6">
      <div className="max-w-6xl mx-auto rounded-3xl bg-gradient-to-br from-blue-700 to-indigo-900 p-8 md:p-16 relative overflow-hidden text-center md:text-left">
        {/* Background decorations */}
        <div className="absolute top-0 right-0 -translate-y-1/4 translate-x-1/4 w-[400px] h-[400px] border-[40px] border-white/5 rounded-full" />
        <div className="absolute -bottom-24 -left-16 w-[300px] h-[300px] border-[30px] border-white/5 rounded-full" />
        <div className="absolute top-12 left-1/3 w-16 h-16 bg-white/10 rounded-full" />
        <div className="absolute bottom-1/4 right-1/4 w-8 h-8 bg-amber-400/20 rounded-full" />

        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-10">
          <div className="max-w-2xl">
            <h2 className="text-3xl md:text-5xl font-black text-white leading-tight">
              Tes Dimulai <span className="text-amber-400">3 Mei 2026</span>. Mau Latihan Sekarang, atau <span className="text-amber-400">Menyesal Nanti?</span>
            </h2>
          </div>
          
          <div className="shrink-0 w-full md:w-auto">
            <Link 
              href="/login"
              className="px-8 py-5 bg-white text-blue-800 rounded-2xl text-base font-bold shadow-2xl hover:bg-slate-50 hover:scale-105 hover:shadow-white/20 transition-all flex items-center justify-center gap-3 w-full md:w-auto"
            >
              Mulai Tryout Sekarang <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
