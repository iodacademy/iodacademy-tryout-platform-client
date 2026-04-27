import Link from 'next/link';
import { ArrowRight, Sparkles, CheckCircle2 } from 'lucide-react';

export default function HeroSection() {
  return (
    <section className="relative pt-20 pb-20 md:pt-28 md:pb-32 overflow-hidden">
      {/* Background Ornaments */}
      <div className="absolute inset-0 bg-slate-50 -z-10" />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-blue-600/10 blur-[100px] rounded-full -z-10" />
      <div className="absolute top-20 -right-20 w-[400px] h-[400px] bg-purple-500/10 blur-[80px] rounded-full -z-10 hidden md:block" />

      <div className="max-w-7xl mx-auto px-6">
        <div className="flex flex-col items-center text-center">
          
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-100 text-blue-700 text-[10px] sm:text-xs font-bold uppercase tracking-widest mb-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <Sparkles className="w-3.5 h-3.5" />
            <span className="mt-0.5">Tryout Kopdes Terpercaya</span>
          </div>

          <h1 className="text-4xl md:text-5xl lg:text-7xl font-black text-slate-900 tracking-tight leading-[1.1] mb-6 max-w-4xl animate-in fade-in slide-in-from-bottom-6 duration-700 delay-150">
            Tryout Kopdes & KNMP <br className="hidden sm:block" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-700 to-purple-600">
              Merah Putih 2026
            </span>
            <br className="hidden sm:block" />
            Mulai dari 5 Ribuan!
          </h1>

          <p className="text-base sm:text-lg md:text-xl text-slate-500 mb-10 max-w-2xl leading-relaxed animate-in fade-in slide-in-from-bottom-8 duration-700 delay-300">
            Sudah diikuti hingga ribuan peserta!!!
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 w-full sm:w-auto animate-in fade-in slide-in-from-bottom-10 duration-700 delay-500">
            <Link 
              href="/login"
              className="px-8 py-4 bg-blue-700 text-white rounded-2xl text-sm sm:text-base font-bold shadow-xl shadow-blue-700/20 hover:bg-blue-800 hover:-translate-y-1 transition-all flex items-center justify-center gap-2"
            >
              Mulai Tryout Sekarang <ArrowRight className="w-5 h-5" />
            </Link>
            <Link 
              href="#pricing"
              className="px-8 py-4 bg-white text-slate-700 border-2 border-slate-200 rounded-2xl text-sm sm:text-base font-bold hover:bg-slate-50 hover:border-slate-300 transition-all flex items-center justify-center"
            >
              Lihat Paket Harga
            </Link>
          </div>

        </div>
      </div>
    </section>
  );
}
