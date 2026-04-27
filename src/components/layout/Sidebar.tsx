'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Logo from '@/components/ui/Logo';
import { usePathname } from 'next/navigation';
import { doc, onSnapshot } from 'firebase/firestore';
import { getFirestoreClient } from '@/lib/firebase/firebaseClient';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Gem,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Package,
  Receipt,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type { DemoUser } from '@/data/dummy';

interface SidebarProps {
  user: DemoUser | null;
  onLogout: () => void;
}

const navItems = [
  {
    id: 'dashboard',
    label: 'Progres Belajar',
    href: '/dashboard',
    icon: LayoutDashboard,
    isActive: (pathname: string) => pathname === '/dashboard',
  },
  {
    id: 'paket',
    label: 'Tryout Saya',
    href: '/tryout-saya',
    icon: Package,
    isActive: (pathname: string) => pathname === '/tryout-saya',
  },
  {
    id: 'mandiri',
    label: 'Katalog Tryout',
    href: '/katalog-tryout',
    icon: BookOpen,
    isActive: (pathname: string) => pathname === '/katalog-tryout',
  },

  {
    id: 'kompetisi',
    label: 'Kompetisi',
    href: '/kompetisi',
    icon: Trophy,
    isActive: (pathname: string) => pathname === '/kompetisi',
  },
];

export default function Sidebar({ user, onLogout }: SidebarProps) {
  const pathname = usePathname();
  const [isMinimized, setIsMinimized] = useState(false);
  const [hideKompetisi, setHideKompetisi] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('hideKompetisi') === 'true';
    }
    return true; // Default to true on server to avoid flash of unwanted menu
  });

  useEffect(() => {
    const db = getFirestoreClient();
    if (!db) return;

    const unsub = onSnapshot(doc(db, 'settings', 'app'), (doc) => {
      if (doc.exists()) {
        const val = doc.data().hideKompetisi || false;
        setHideKompetisi(val);
        localStorage.setItem('hideKompetisi', String(val));
      }
    });

    return () => unsub();
  }, []);

  const visibleNavItems = navItems.filter(item => !(item.id === 'kompetisi' && hideKompetisi));

  return (
    <aside className={`${isMinimized ? 'w-[88px]' : 'w-[280px]'} bg-white/80 backdrop-blur-xl border-r border-slate-200/50 shadow-2xl flex flex-col shrink-0 h-screen sticky top-0 transition-all duration-300 z-50 relative`}>
      
      {/* Toggle Button */}
      <button 
        onClick={() => setIsMinimized(!isMinimized)}
        className="absolute -right-3.5 top-9 w-7 h-7 bg-white border border-slate-200 rounded-full flex items-center justify-center text-slate-500 shadow-sm hover:bg-slate-50 hover:text-blue-600 transition-colors z-50"
      >
        {isMinimized ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
      </button>

      {/* Header */}
      <div className={`h-[88px] w-full border-b border-slate-100 flex-none flex items-center justify-center`}>
        {!isMinimized ? (
          <Link href="/dashboard" className="block w-40 hover:opacity-90 transition-opacity">
            <Logo variant="default" className="w-full h-auto" />
          </Link>
        ) : (
          <Link href="/dashboard" className="block w-10 hover:opacity-90 transition-opacity">
            <Logo variant="default" className="w-full h-auto" />
          </Link>
        )}
      </div>

      {/* Navigasi Utama */}
      <div className="flex-1 px-4 py-5 overflow-hidden flex flex-col">
        <div className="space-y-1 flex-none">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.isActive(pathname);

            return (
              <Link
                key={item.id}
                href={item.href}
                className={`w-full flex items-center gap-3 py-2.5 rounded-xl transition-all group ${
                  isMinimized ? 'px-0 justify-center' : 'px-4 text-left hover:translate-x-1'
                } ${
                  isActive
                    ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-premium'
                    : 'text-slate-500 hover:bg-blue-50 hover:text-blue-700'
                }`}
                title={isMinimized ? item.label : undefined}
              >
                <Icon className="w-5 h-5 shrink-0" strokeWidth={2.5} />
                {!isMinimized && <span className="text-sm font-semibold">{item.label}</span>}
                {!isMinimized && isActive && <ChevronRight className="w-4 h-4 ml-auto" />}
              </Link>
            );
          })}
        </div>

        {/* Promo Box akan terdorong ke bawah jika ada sisa ruang */}
        {!isMinimized && (
          <div className="mt-auto pt-4 flex-none">
            <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-700 to-blue-800 text-white relative overflow-hidden backdrop-blur-sm shadow-xl border border-blue-600/50">
              <div className="absolute -top-10 -right-10 w-32 h-32 bg-white/10 rounded-full blur-xl" />
              <div className="absolute -bottom-10 -left-10 w-24 h-24 bg-white/5 rounded-full blur-lg" />
              <div className="relative z-10">
                <Gem className="w-5 h-5 mb-2 text-blue-200 fill-blue-200/20" />
                <p className="text-[15px] font-black leading-tight tracking-tight">Dapatkan lebih banyak akses Tryout</p>
                <p className="text-[11px] font-medium text-blue-100 mt-1 mb-3 opacity-90">Selesaikan lebih banyak targetmu</p>
                <Link
                  href="/dashboard/top-up-diamond"
                  className="inline-flex items-center justify-center text-xs font-bold bg-white text-blue-700 px-4 py-2 rounded-xl hover:bg-blue-50 transition shadow-md hover:shadow-lg"
                >
                  Top-Up Diamond 💎
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer Profil */}
      <div className={`px-4 py-3 border-t border-slate-100 flex-none bg-white ${isMinimized ? 'flex flex-col items-center px-2' : ''}`}>
        {user ? (
          <Link
            href="/dashboard/profil"
            className={`flex items-center p-2 mb-1.5 rounded-xl bg-slate-50 hover:bg-blue-50 border border-transparent hover:border-blue-100 transition group ${isMinimized ? 'justify-center w-full' : 'gap-3'}`}
            title={isMinimized ? "Lihat profil" : undefined}
          >
            <div className="w-9 h-9 rounded-full shrink-0 overflow-hidden bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white font-semibold text-sm shadow-sm">
              {user.photoURL ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={user.photoURL} alt={user.nama} className="w-full h-full object-cover" />
              ) : (
                <span>{user.initials}</span>
              )}
            </div>
            {!isMinimized && (
              <>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-bold text-slate-900 leading-tight truncate group-hover:text-blue-700 transition">{user.nama}</p>
                  <p className="text-[10px] font-medium text-slate-500 mt-0.5 truncate">{user.unit}</p>
                </div>
                <span className="text-slate-300 group-hover:text-blue-500 transition">›</span>
              </>
            )}
          </Link>
        ) : (
          <div className="p-2 mb-1.5 rounded-xl bg-slate-50 w-full">
            <div className={`flex items-center animate-pulse ${isMinimized ? 'justify-center' : 'gap-3'}`}>
              <div className="w-9 h-9 rounded-full bg-slate-200 shrink-0" />
              {!isMinimized && (
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="h-2.5 w-24 rounded bg-slate-200" />
                  <div className="h-2 w-16 rounded bg-slate-200" />
                </div>
              )}
            </div>
          </div>
        )}
        <button
          onClick={onLogout}
          className={`w-full flex items-center rounded-xl text-slate-500 hover:bg-red-50 hover:text-red-600 transition-colors ${isMinimized ? 'p-2 justify-center' : 'gap-3 px-3 py-2'}`}
          title={isMinimized ? "Log Out" : undefined}
        >
          <LogOut className="w-4 h-4" strokeWidth={2.5} />
          {!isMinimized && <span className="text-[13px] font-semibold">Log Out</span>}
        </button>
      </div>
    </aside>
  );
}
