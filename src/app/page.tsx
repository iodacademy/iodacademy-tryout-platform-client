'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { hasClientAuthSession } from '@/lib/auth/sessionClient';
import { GraduationCap, ArrowRight, ShieldCheck, Zap, Sparkles } from 'lucide-react';
import PricingSection from '@/components/pricing/PricingSection';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Suspense } from 'react';

function RootPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null);

  useEffect(() => {
    const checkAuth = () => {
      const logged = hasClientAuthSession();
      setIsLoggedIn(logged);
      
      const view = searchParams.get('view');
      // Jika sudah login dan TIDAK sedang ingin melihat pricing, lempar ke dashboard
      if (logged && view !== 'pricing') {
        router.push('/dashboard');
      }
    };

    checkAuth();
  }, [router, searchParams]);

  // Loading state
  if (isLoggedIn === null || (isLoggedIn === true && searchParams.get('view') !== 'pricing')) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="w-12 h-12 border-4 border-blue-700 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white font-sans selection:bg-blue-100 selection:text-blue-700">
      {/* Navigation Minimalis */}
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-100 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-700 flex items-center justify-center shadow-lg shadow-blue-700/20">
              <GraduationCap className="w-6 h-6 text-white" strokeWidth={2.5} />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 leading-tight">TO Kopdes</h1>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Merah Putih</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/login" className="text-sm font-bold text-slate-600 hover:text-blue-700 transition">Masuk</Link>
            <Link href="/login" className="px-6 py-2.5 bg-blue-700 text-white rounded-xl text-sm font-bold shadow-md shadow-blue-700/20 hover:bg-blue-800 transition">Daftar Sekarang</Link>
          </div>
        </div>
      </header>

      <main className="animate-in fade-in duration-1000">
        <PricingSection />
      </main>

      {/* Footer Minimalis */}
      <footer className="border-t border-slate-100 py-12 bg-slate-50 mt-20">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-700 flex items-center justify-center">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-slate-900">Iodacademy Tryout</span>
          </div>
          <p className="text-slate-400 text-sm">© 2026 Koperasi Desa Merah Putih. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

export default function RootPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="w-12 h-12 border-4 border-blue-700 border-t-transparent rounded-full animate-spin"></div>
      </div>
    }>
      <RootPageContent />
    </Suspense>
  );
}