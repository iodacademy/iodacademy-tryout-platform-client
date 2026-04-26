'use client';

import type { ComponentType } from 'react';
import type { AccentColor } from '@/data/dummy';

interface StatCardProps {
  icon: ComponentType<{ className?: string; strokeWidth?: string | number }>;
  label: string;
  value: string;
  accent: AccentColor;
}

const colors: Record<AccentColor, string> = {
  blue: 'bg-blue-50 text-blue-700',
  amber: 'bg-amber-100 text-amber-600',
  emerald: 'bg-emerald-100 text-emerald-600',
};

export default function StatCard({ icon: Icon, label, value, accent }: StatCardProps) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center gap-4">
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${colors[accent]}`}>
        <Icon className="w-5 h-5" strokeWidth={2.5} />
      </div>
      <div>
        <p className="text-xs text-slate-500 font-medium">{label}</p>
        <p className="text-2xl font-bold text-slate-900 leading-tight">{value}</p>
      </div>
    </div>
  );
}