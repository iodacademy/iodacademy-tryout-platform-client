'use client';

import type { TryoutItem } from '@/data/dummy';
import TryoutCard from './TryoutCard';

interface TryoutListProps {
  tryouts: TryoutItem[];
  title?: string;
  subtitle?: string;
}

export default function TryoutList({
  tryouts,
  title = 'Daftar Tryout Saya',
  subtitle = 'Klik "Mulai Kerjakan" untuk memulai tryout atau lihat hasilnya.',
}: TryoutListProps) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      <div className="p-6 border-b border-slate-100">
        <h3 className="text-lg font-bold text-slate-900">{title}</h3>
        <p className="text-sm font-normal text-slate-500 mt-0.5">{subtitle}</p>
      </div>
      <ul>
        {tryouts.map((tryout, index) => (
          <TryoutCard key={tryout.id} tryout={tryout} isLast={index === tryouts.length - 1} />
        ))}
      </ul>
    </div>
  );
}