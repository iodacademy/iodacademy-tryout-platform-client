'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, LayoutDashboard, LogIn, Package, Trophy } from 'lucide-react';

const navItems = [
  {
    id: 'dashboard',
    label: 'Progres',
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
];

export default function BottomNav() {
  const pathname = usePathname();
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    setIsLoggedIn(localStorage.getItem('isLoggedIn') === 'true');
  }, []);

  const items = [...navItems];

  return (
    <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="grid grid-cols-3 gap-2 px-3 py-2">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = item.isActive(pathname);

          return (
            <Link
              key={item.id}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-1 rounded-xl px-3 py-2.5 transition ${
                isActive ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-premium' : 'text-slate-500 hover:bg-slate-100 hover:text-blue-700'
              }`}
            >
              <Icon className="w-5 h-5" strokeWidth={2.2} />
              <span className="text-[11px] font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
