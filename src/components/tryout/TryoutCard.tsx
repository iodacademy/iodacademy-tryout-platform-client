'use client';

import Link from 'next/link';
import { CheckCircle2, ClipboardList, Clock } from 'lucide-react';
import type { TryoutItem } from '@/data/dummy';

interface TryoutCardProps {
  tryout: TryoutItem;
  isLast: boolean;
}

export default function TryoutCard({ tryout, isLast }: { tryout: any, isLast: boolean }) {
  const hasResult = tryout.bestScore !== undefined && tryout.bestScore !== null;
  
  return (
    <li
      className={`flex items-center gap-4 p-5 hover:bg-slate-50 transition ${
        !isLast ? 'border-b border-slate-100' : ''
      }`}
    >
      <div
        className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
          hasResult ? 'bg-emerald-100 text-emerald-600' : 'bg-blue-100 text-blue-600'
        }`}
      >
        {hasResult ? <CheckCircle2 className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold text-slate-900 truncate">{tryout.name || 'Paket Tryout'}</p>
        <p className="text-xs font-normal text-slate-500 mt-0.5">{tryout.category || 'Mandiri'}</p>
      </div>
      
      <div className="flex items-center gap-4 shrink-0">
        {hasResult && (
          <div className="text-right mr-2">
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">Skor Terbaik</p>
            <p className="text-lg font-bold text-emerald-600">
              {tryout.bestScore}
            </p>
          </div>
        )}
        
        <Link
          href={`/dashboard/paket-saya/${tryout.id}`}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition shadow-sm flex items-center gap-2 ${
            hasResult 
              ? 'bg-slate-100 text-slate-700 hover:bg-slate-200' 
              : 'bg-blue-700 text-white hover:bg-blue-800 shadow-blue-700/20'
          }`}
        >
          <ClipboardList className="w-3.5 h-3.5" /> 
          {tryout.status || 'Mulai'}
        </Link>
      </div>
    </li>
  );
}