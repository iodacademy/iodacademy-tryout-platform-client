'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { hasClientAuthSession } from '@/lib/auth/sessionClient';
import { GraduationCap, ArrowRight, ShieldCheck, Zap, Sparkles } from 'lucide-react';
import PricingSection from '@/components/pricing/PricingSection';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Suspense } from 'react';
import Logo from '@/components/ui/Logo';

import HeroSection from '@/components/landing/HeroSection';
import TrustBarSection from '@/components/landing/TrustBarSection';
import ScreenshotsSection from '@/components/landing/ScreenshotsSection';
import SyllabusSection from '@/components/landing/SyllabusSection';
import CtaSection from '@/components/landing/CtaSection';

import DynamicLandingPage from '@/components/landing/DynamicLandingPage';
import { getFirestoreClient } from '@/lib/firebase/firebaseClient';
import { collection, query, where, getDocs, limit } from 'firebase/firestore';

function RootPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null);
  const [dynamicLP, setDynamicLP] = useState<any>(null);
  const [loadingLP, setLoadingLP] = useState(true);

  useEffect(() => {
    const checkAuth = () => {
      const logged = hasClientAuthSession();
      setIsLoggedIn(logged);
      
      const view = searchParams.get('view');
      if (logged && view !== 'pricing') {
        router.push('/dashboard');
      }
    };

    const fetchMainLandingPage = async () => {
      try {
        const db = getFirestoreClient();
        if (!db) return;
        const q = query(collection(db, 'landing_pages'), where('isMain', '==', true), limit(1));
        const snap = await getDocs(q);
        if (!snap.empty) {
          const data = snap.docs[0].data();
          const isPublished = data.status === 'published' || (!data.status && data.isActive !== false);
          if (isPublished) {
            setDynamicLP(data);
          }
        }
      } catch (err) {
        console.error("Failed to load main landing page", err);
      } finally {
        setLoadingLP(false);
      }
    };

    checkAuth();
    fetchMainLandingPage();
  }, [router, searchParams]);

  const handleLoginClick = () => {
    if (dynamicLP?.targetTryoutId) {
      sessionStorage.setItem('targetTryoutId', dynamicLP.targetTryoutId);
    }
    router.push('/login');
  };

  // Loading state
  if (isLoggedIn === null || loadingLP || (isLoggedIn === true && searchParams.get('view') !== 'pricing')) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="w-12 h-12 border-4 border-blue-700 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  // If there's a dynamic main landing page, use it
  if (dynamicLP) {
    return <DynamicLandingPage data={dynamicLP} onLoginClick={handleLoginClick} />;
  }

  // Fallback to default landing page
  return (
    <div className="min-h-screen bg-white font-sans selection:bg-blue-100 selection:text-blue-700 overflow-x-hidden">
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-100 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-1 flex items-center justify-between">
          <div className="flex flex-col">
            <Logo variant="default" className="w-28 sm:w-32 h-auto" />
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <Link href="/login" className="hidden sm:block text-xs font-bold text-slate-600 hover:text-blue-700 transition">Masuk</Link>
            <Link href="/login" className="px-3 sm:px-4 py-1.5 sm:py-2 bg-blue-700 text-white rounded-lg text-[10px] sm:text-xs font-bold shadow-md shadow-blue-700/20 hover:bg-blue-800 transition">
              Daftar <span className="hidden sm:inline">Sekarang</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="animate-in fade-in duration-1000">
        <HeroSection />
        <TrustBarSection />
        <ScreenshotsSection />
        <SyllabusSection />
        <div id="pricing">
          <PricingSection />
        </div>
        <CtaSection />
      </main>

      {/* Footer Minimalis */}
      <footer className="border-t border-slate-100 py-8 sm:py-12 bg-slate-50 mt-10 sm:mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-center justify-between gap-4 sm:gap-6 text-center md:text-left">
            <Logo variant="default" className="w-40 sm:w-48 h-auto opacity-80 hover:opacity-100 transition-opacity" />
          <p className="text-slate-400 text-xs sm:text-sm">© 2026 IODA Academy. All rights reserved.</p>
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