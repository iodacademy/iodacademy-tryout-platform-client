'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Logo from '@/components/ui/Logo';
import { ShieldCheck, Zap, Sparkles } from 'lucide-react';
import PricingSection from '@/components/pricing/PricingSection';

import HeroBlock from './blocks/HeroBlock';
import FeaturesBlock from './blocks/FeaturesBlock';
import StatsBlock from './blocks/StatsBlock';
import TestimonialsBlock from './blocks/TestimonialsBlock';
import PricingBlock from './blocks/PricingBlock';
import CtaCardBlock from './blocks/CtaCardBlock';
import PromoCardBlock from './blocks/PromoCardBlock';
import UvpBlock from './blocks/UvpBlock';
import CountdownBlock from './blocks/CountdownBlock';
import ImageUploadBlock from './blocks/ImageUploadBlock';

interface DynamicLandingPageProps {
  data: any;
  onLoginClick: () => void;
}

export const THEMES: Record<string, any> = {
  bumn: {
    name: 'BUMN',
    primary: 'bg-blue-700',
    primaryHover: 'hover:bg-blue-800',
    primaryText: 'text-blue-700',
    primaryLight: 'bg-blue-50',
    cta: 'bg-orange-500',
    ctaHover: 'hover:bg-orange-600',
    gradient: 'from-blue-700 to-blue-400',
    font: 'font-sans'
  },
  sma: {
    name: 'SMA',
    primary: 'bg-sky-500',
    primaryHover: 'hover:bg-sky-600',
    primaryText: 'text-sky-600',
    primaryLight: 'bg-sky-50',
    cta: 'bg-emerald-500',
    ctaHover: 'hover:bg-emerald-600',
    gradient: 'from-sky-500 to-teal-400',
    font: 'font-sans'
  },
  cpns: {
    name: 'CPNS / Kedinasan',
    primary: 'bg-slate-800',
    primaryHover: 'hover:bg-slate-900',
    primaryText: 'text-slate-800',
    primaryLight: 'bg-slate-100',
    cta: 'bg-amber-500',
    ctaHover: 'hover:bg-amber-600',
    gradient: 'from-slate-800 to-slate-500',
    font: 'font-sans'
  },
  merah: {
    name: 'Merah Putih',
    primary: 'bg-[#DC2626]', // red-600
    primaryHover: 'hover:bg-[#B91C1C]', // red-700
    primaryText: 'text-[#DC2626]',
    primaryLight: 'bg-red-50',
    cta: 'bg-slate-900',
    ctaHover: 'hover:bg-slate-800',
    gradient: 'from-[#EF4444] to-[#DC2626]', // red-500 to red-600
    font: 'font-sans'
  }
};

const BLOCK_MAP: Record<string, any> = {
  hero: HeroBlock,
  features: FeaturesBlock,
  stats: StatsBlock,
  testimonials: TestimonialsBlock,
  pricing: PricingBlock,
  cta_card: CtaCardBlock,
  promo_card: PromoCardBlock,
  uvp: UvpBlock,
  countdown: CountdownBlock,
  image_upload: ImageUploadBlock
};

export default function DynamicLandingPage({ data, onLoginClick }: DynamicLandingPageProps) {
  const theme = THEMES[data.theme] || THEMES.bumn;
  const sections = data.sections || [];

  return (
    <div className={`min-h-screen bg-white ${theme.font} selection:bg-slate-200 overflow-x-hidden`}>
      {/* Navigation */}
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-100 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-1 flex items-center justify-between">
          <div className="flex flex-col">
            <Logo variant="default" className="w-28 sm:w-32 h-auto" />
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <button onClick={onLoginClick} className={`hidden sm:block text-xs font-bold text-slate-600 ${theme.primaryText.replace('text-', 'hover:text-')} transition`}>Masuk</button>
            <button onClick={onLoginClick} className={`px-3 sm:px-4 py-1.5 sm:py-2 ${theme.cta} text-white rounded-lg text-[10px] sm:text-xs font-bold shadow-md ${theme.ctaHover} transition`}>
              Daftar <span className="hidden sm:inline">Sekarang</span>
            </button>
          </div>
        </div>
      </header>

      <main className="animate-in fade-in duration-1000">
        {sections.map((section: any, index: number) => {
          const BlockComponent = BLOCK_MAP[section.type];
          if (!BlockComponent) return null;
          return (
            <BlockComponent 
              key={section.id || index} 
              config={section.config || {}} 
              theme={theme} 
              onLoginClick={onLoginClick} 
            />
          );
        })}
        {sections.length === 0 && (
          <div className="py-20 text-center text-slate-500">Belum ada section yang ditambahkan.</div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-100 py-8 sm:py-12 bg-slate-50 mt-10 sm:mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-center justify-between gap-4 sm:gap-6 text-center md:text-left">
          <Logo variant="default" className="w-40 sm:w-48 h-auto opacity-80 hover:opacity-100 transition-opacity" />
          <p className="text-slate-400 text-xs sm:text-sm">© 2026 IODA Academy. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
