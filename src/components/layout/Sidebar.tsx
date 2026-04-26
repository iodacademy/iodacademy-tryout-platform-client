'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BookOpen,
  ChevronRight,
  Gem,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Package,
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
    href: '/dashboard/tryout-saya',
    icon: Package,
    isActive: (pathname: string) => pathname === '/dashboard/tryout-saya',
  },
  {
    id: 'mandiri',
    label: 'Tryout Mandiri',
    href: '/tryout-mandiri',
    icon: BookOpen,
    isActive: (pathname: string) => pathname === '/tryout-mandiri',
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

  return (
    <aside className="w-72 bg-white border-r border-slate-200 flex flex-col shrink-0 min-h-screen">
      <div className="p-6 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-11 h-11 rounded-xl bg-blue-700 flex items-center justify-center shadow-md shadow-blue-700/20">
              <GraduationCap className="w-6 h-6 text-white" strokeWidth={2.5} />
            </div>
            <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-red-500 rounded-md border-2 border-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 leading-tight tracking-tight">TO Kopdes</h1>
            <p className="text-xs text-slate-500 font-medium">Koperasi Desa Merah Putih</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        <p className="text-xs font-medium text-slate-400 uppercase tracking-wider px-3 mb-3">Menu Utama</p>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = item.isActive(pathname);

          return (
            <Link
              key={item.id}
              href={item.href}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all text-left group ${
                isActive
                  ? 'bg-blue-700 text-white shadow-md shadow-blue-700/20'
                  : 'text-slate-500 hover:bg-blue-50 hover:text-blue-700'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" strokeWidth={2} />
              <span className="text-sm font-medium">{item.label}</span>
              {isActive && <ChevronRight className="w-4 h-4 ml-auto" />}
            </Link>
          );
        })}

        <div className="mt-8 mx-3 p-4 rounded-xl bg-gradient-to-br from-blue-700 to-blue-800 text-white relative overflow-hidden backdrop-blur-sm">
          <div className="absolute -top-6 -right-6 w-24 h-24 bg-white/10 rounded-full" />
          <div className="absolute -bottom-8 -left-4 w-20 h-20 bg-white/5 rounded-full" />
          <div className="relative">
            <Sparkles className="w-5 h-5 mb-2" />
            <p className="text-sm font-bold leading-snug">Tingkatkan peluang lulus sertifikasi</p>
            <p className="text-xs font-normal text-blue-100 mt-1 mb-3">Upgrade ke Paket Diamond</p>
            <Link
              href="/?view=pricing#pricing"
              className="inline-flex text-xs font-semibold bg-white text-blue-700 px-3 py-1.5 rounded-xl hover:bg-blue-50 transition"
            >
              Beli Kuota
            </Link>
          </div>
        </div>
      </nav>

      <div className="p-4 border-t border-slate-100">
        {user ? (
          <div className="flex items-center gap-3 p-3 mb-2 rounded-lg bg-slate-50">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white font-semibold text-sm shrink-0">
              {user.initials}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-slate-900 truncate">{user.nama}</p>
              <p className="text-xs font-normal text-slate-500 truncate">{user.unit}</p>
            </div>
          </div>
        ) : (
          <div className="p-3 mb-2 rounded-lg bg-slate-50">
            <div className="flex items-center gap-3 animate-pulse">
              <div className="w-9 h-9 rounded-full bg-slate-200 shrink-0" />
              <div className="flex-1 min-w-0 space-y-2">
                <div className="h-3.5 w-28 rounded bg-slate-200" />
                <div className="h-3 w-20 rounded bg-slate-200" />
              </div>
            </div>
          </div>
        )}
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-500 hover:bg-red-50 hover:text-red-600 transition-colors"
        >
          <LogOut className="w-5 h-5" strokeWidth={2} />
          <span className="text-sm font-medium">Log Out</span>
        </button>
      </div>
    </aside>
  );
}