'use client';

import { ArrowUpRight, CheckCircle2, Clock, Flame, Sparkles, Users } from 'lucide-react';

interface CompetitionCardProps {
  day: string;
  month: string;
  year: string;
  title: string;
  description: string;
  benefits: string[];
  price: number;
  originalPrice: number;
  registrants: number;
  badge?: string;
  duration: string;
  level: string;
}

export default function CompetitionCard({
  day,
  month,
  year,
  title,
  description,
  benefits,
  price,
  originalPrice,
  registrants,
  badge,
  duration,
  level,
}: CompetitionCardProps) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 hover:border-blue-300 transition-all group">
      <div className="flex gap-6">
        <div className="shrink-0 w-20 h-24 rounded-xl bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 flex flex-col items-center justify-center">
          <span className="text-xs font-bold text-blue-700 tracking-wider">{month}</span>
          <span className="text-3xl font-bold text-slate-900 leading-none mt-1">{day}</span>
          <span className="text-xs font-medium text-slate-500 mt-1">{year}</span>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-2">
            {badge && (
              <span
                className={`text-xs font-bold px-2 py-1 rounded-md inline-flex items-center gap-1 ${
                  'bg-red-100 text-red-600'
                }`}
              >
                {badge === 'Paling Populer' ? <Flame className="w-3 h-3" /> : <Sparkles className="w-3 h-3" />}
                {badge}
              </span>
            )}
            <span className="text-xs font-semibold px-2 py-1 rounded-md bg-slate-100 text-slate-500 inline-flex items-center gap-1">
              <Clock className="w-3 h-3" /> {duration}
            </span>
            <span className="text-xs font-semibold px-2 py-1 rounded-md bg-slate-100 text-slate-500">{level}</span>
          </div>
          <h3 className="text-lg font-bold text-slate-900 mb-1.5 leading-snug group-hover:text-blue-700 transition-colors">
            {title}
          </h3>
          <p className="text-sm font-normal text-slate-700 mb-4 leading-relaxed">{description}</p>

          <div className="flex items-center gap-x-5 gap-y-2 flex-wrap mb-4">
            {benefits.map((benefit) => (
              <div key={benefit} className="flex items-center gap-1.5 text-xs text-slate-700">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" strokeWidth={2.5} />
                <span className="font-normal">{benefit}</span>
              </div>
            ))}
          </div>

          <div className="flex items-end justify-between pt-4 border-t border-slate-100">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Users className="w-4 h-4 text-emerald-600" strokeWidth={2.5} />
                <span className="text-sm font-semibold text-emerald-600">{registrants.toLocaleString('id-ID')} sudah daftar</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-xs line-through text-slate-400">Rp{originalPrice.toLocaleString('id-ID')}</span>
                <span className="text-xl font-bold text-slate-900">Rp{price.toLocaleString('id-ID')}</span>
              </div>
            </div>
            <button className="px-5 py-2.5 bg-blue-700 text-white rounded-xl font-bold text-sm hover:bg-blue-800 transition-all shadow-md shadow-blue-700/20 inline-flex items-center gap-2">
              Daftar Sekarang <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}