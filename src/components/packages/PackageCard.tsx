'use client';

import { Check, Gem, Star, Target, Zap } from 'lucide-react';

interface PackageCardProps {
  name: string;
  subtitle: string;
  originalPrice: number;
  price: number;
  perTryout: number;
  discount: number;
  favorite?: boolean;
  features: string[];
}

export default function PackageCard({
  name,
  subtitle,
  originalPrice,
  price,
  perTryout,
  discount,
  favorite,
  features,
}: PackageCardProps) {
  return (
    <div
      className={`relative bg-white rounded-2xl border border-slate-200 p-6 transition-all ${
        favorite ? 'shadow-md shadow-blue-700/20' : 'hover:border-slate-300'
      }`}
    >
      <div className="absolute top-4 right-4 flex gap-2">
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-gradient-to-r from-red-500 to-red-600 text-white text-xs font-bold shadow-sm">
          <Zap className="w-3 h-3 fill-white" strokeWidth={0} /> Diskon {discount}%
        </span>
        {favorite && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-gradient-to-r from-red-500 to-red-600 text-white text-xs font-bold shadow-sm">
            <Star className="w-3 h-3 fill-white" strokeWidth={0} /> Terfavorit
          </span>
        )}
      </div>

      <div className="grid md:grid-cols-[auto_1fr_auto] gap-6 items-start">
        <div className="shrink-0">
          <div
            className={`w-20 h-20 rounded-2xl flex items-center justify-center ${
              favorite ? 'bg-gradient-to-br from-blue-500 to-blue-700' : 'bg-gradient-to-br from-slate-100 to-slate-200'
            }`}
          >
            <Gem className={`w-10 h-10 ${favorite ? 'text-white' : 'text-slate-500'}`} strokeWidth={1.5} />
          </div>
        </div>

        <div className="min-w-0">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">{subtitle}</p>
          <h3 className="text-xl font-bold text-slate-900 mb-2">{name}</h3>
          <div className="flex items-baseline gap-2 mb-4">
            <span className="text-sm line-through text-slate-400">Rp{originalPrice.toLocaleString('id-ID')}</span>
            <span className="text-3xl font-bold text-red-600">Rp{price.toLocaleString('id-ID')}</span>
          </div>

          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 text-xs font-semibold mb-4">
            <Target className="w-3.5 h-3.5" /> Hanya Rp{perTryout.toLocaleString('id-ID')}/tryout
          </div>

          <ul className="space-y-2">
            {features.map((feature) => (
              <li key={feature} className="flex items-start gap-2 text-sm font-normal text-slate-700">
                <div className="w-4 h-4 rounded-full bg-blue-100 flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="w-2.5 h-2.5 text-blue-700" strokeWidth={3} />
                </div>
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="md:w-48 shrink-0 flex md:flex-col gap-2 md:self-end">
          <button className="flex-1 md:w-full px-4 py-3 rounded-xl border border-slate-200 text-slate-700 font-semibold text-sm hover:bg-slate-50 transition">
            Selengkapnya
          </button>
          <button
            className={`flex-1 md:w-full px-4 py-3 rounded-xl font-bold text-sm transition shadow-md ${
              favorite
                ? 'bg-blue-700 text-white hover:bg-blue-800 shadow-blue-700/20'
                : 'bg-blue-700 text-white hover:bg-blue-800 shadow-blue-700/20'
            }`}
          >
            Beli Sekarang
          </button>
        </div>
      </div>
    </div>
  );
}