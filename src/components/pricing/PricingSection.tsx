'use client';

import { useState, useEffect } from 'react';
import { 
  Check, Gem, Star, Target, Zap, 
  ChevronRight, ArrowUpRight, Loader2
} from 'lucide-react';
import Link from 'next/link';
import PageHeader from '@/components/ui/PageHeader';
import { getFirestoreClient } from '@/lib/firebase/firebaseClient';
import { collection, getDocs, query, where } from 'firebase/firestore';
import Swal from 'sweetalert2';

type PackageData = {
  id: string;
  name: string;
  badgeLabel?: string;
  originalPrice: number;
  price: number;
  quotaAmount: number;
  isFeatured?: boolean;
  features?: string[];
};

export default function PricingSection({ isDashboard = false }: { isDashboard?: boolean }) {
  const [packages, setPackages] = useState<PackageData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPackages = async () => {
      const db = getFirestoreClient();
      if (!db) return;

      try {
        const q = query(collection(db, 'packages'), where('isActive', '==', true));
        const snapshot = await getDocs(q);
        const pkgList = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<PackageData, 'id'>),
        }));

        // Sorting (Silver -> Gold -> Diamond)
        const sortOrder: Record<string, number> = { Silver: 1, Gold: 2, Diamond: 3 };
        pkgList.sort((a, b) => (sortOrder[a.name] || 99) - (sortOrder[b.name] || 99));

        setPackages(pkgList);
      } catch (err) {
        console.error("Error fetching packages:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchPackages();
  }, []);

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-slate-400">
        <Loader2 className="w-10 h-10 animate-spin mb-4" />
        <p className="text-sm font-medium tracking-wide uppercase">Memuat Paket Belajar...</p>
      </div>
    );
  }
  return (
    <div className="p-10 max-w-6xl mx-auto">
      <PageHeader eyebrow="Paket Belajar" title="Tryout Mandiri"
        subtitle="Akses tryout berkualitas kapan saja untuk persiapan sertifikasi pengurus koperasi desa." />

      <div className="mt-8 relative rounded-3xl bg-gradient-to-br from-blue-700 via-blue-600 to-blue-800 p-8 overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/4" />
        <div className="absolute bottom-0 left-1/3 w-64 h-64 bg-red-500/10 rounded-full translate-y-1/2" />
        <div className="relative grid md:grid-cols-2 gap-6 items-center">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm text-white text-xs font-semibold mb-4">
              <Zap className="w-3.5 h-3.5" /> Flash Sale — berakhir 48 jam lagi
            </div>
            <h2 className="text-3xl font-extrabold text-white leading-tight mb-3">
              Diskon 50% untuk semua<br />paket Diamond
            </h2>
            <p className="text-blue-100 text-sm mb-5 leading-relaxed">
              Bonus akses ke leaderboard nasional dan analisis pintar untuk mengukur progress belajarmu.
            </p>
            <div className="flex gap-3">
              {[{ v: '23', l: 'Jam' }, { v: '47', l: 'Menit' }, { v: '12', l: 'Detik' }].map((t, i) => (
                <div key={i} className="bg-white/10 backdrop-blur rounded-lg px-4 py-2 border border-white/20">
                  <div className="text-2xl font-extrabold text-white">{t.v}</div>
                  <div className="text-xs text-blue-100">{t.l}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="hidden md:flex items-center justify-center">
            <div className="relative">
              <div className="w-40 h-40 rounded-full bg-gradient-to-br from-amber-300 to-amber-500 flex items-center justify-center shadow-2xl">
                <Gem className="w-20 h-20 text-white" strokeWidth={1.5} />
              </div>
              <div className="absolute -top-2 -right-2 w-14 h-14 rounded-full bg-red-500 text-white font-extrabold flex flex-col items-center justify-center shadow-lg">
                <span className="text-sm leading-none">-50</span>
                <span className="text-xs leading-none">%</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-10">
        <h2 className="text-xl font-bold text-slate-900 mb-1">Paket Diamond</h2>
        <p className="text-sm text-slate-500 mb-6">Pilih paket yang sesuai dengan kebutuhan belajarmu.</p>
        <div className="space-y-4">
          {packages.map(p => (
            <PackageCard 
              key={p.id} 
              id={p.id}
              name={p.name === 'Diamond' ? p.quotaAmount + 'x TryOut Premium' : p.name}
              subtitle={p.badgeLabel || `Paket ${p.name}`}
              originalPrice={p.originalPrice}
              price={p.price}
              perTryout={Math.round(p.price / (p.quotaAmount || 1))}
              discount={Math.round((1 - p.price / p.originalPrice) * 100)}
              favorite={p.isFeatured}
              features={p.features}
              isDashboard={isDashboard}
            />
          ))}
        </div>
        <p className="text-xs text-slate-400 text-center mt-8">
          Pembayaran aman melalui QRIS, bank transfer, e-wallet. Akses permanen, tidak ada biaya berlangganan.
        </p>
      </div>
    </div>
  );
}

import { getAuthClient } from '@/lib/firebase/firebaseClient';
import { getSessionUser } from '@/lib/auth/sessionClient';

function PackageCard({ id, name, subtitle, originalPrice, price, perTryout, discount, favorite, features, isDashboard }: any) {
  const handleBuy = async () => {
    if (!isDashboard) return;
    
    const auth = getAuthClient();
    const firebaseUser = auth?.currentUser;
    const sessionUser = getSessionUser();

    const uid = firebaseUser?.uid || sessionUser?.uid;
    const email = firebaseUser?.email || sessionUser?.email;

    if (!uid) {
      Swal.fire('Akses Ditolak', 'Silakan login terlebih dahulu untuk membeli paket.', 'error');
      return;
    }

    try {
      Swal.fire({
        title: 'Memproses...',
        text: 'Menyiapkan gerbang pembayaran',
        allowOutsideClick: false,
        didOpen: () => {
          Swal.showLoading();
        }
      });

      const res = await fetch('/api/midtrans/snap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          packageId: id,
          uid: uid,
          userEmail: email,
          userName: firebaseUser?.displayName || email?.split('@')[0] || 'Siswa'
        })
      });

      const data = await res.json();
      Swal.close();

      if (!res.ok) throw new Error(data.error || 'Gagal memuat pembayaran');

      // @ts-ignore
      if (window.snap) {
        // @ts-ignore
        window.snap.pay(data.token, {
          onSuccess: function() {
            Swal.fire({
              title: 'Berhasil!',
              text: 'Pembayaran sukses. Kuota kamu segera ditambahkan.',
              icon: 'success',
              confirmButtonColor: '#1d4ed8'
            }).then(() => {
              window.location.reload();
            });
          },
          onPending: function() {
            Swal.fire('Menunggu', 'Selesaikan pembayaranmu sesuai petunjuk.', 'info');
          },
          onError: function() {
            Swal.fire('Gagal', 'Pembayaran gagal diproses.', 'error');
          }
        });
      } else {
        Swal.fire('Error', 'Sistem pembayaran belum siap, coba lagi nanti.', 'error');
      }
    } catch (err: any) {
      Swal.fire('Gagal', err.message, 'error');
    }
  };

  return (
    <div className={`relative bg-white rounded-2xl border-2 p-6 transition-all ${
      favorite ? 'border-blue-600 shadow-xl shadow-blue-700/10' : 'border-slate-200 hover:border-slate-300'
    }`}>
      <div className="absolute top-4 right-4 flex gap-2">
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-gradient-to-r from-red-500 to-red-600 text-white text-xs font-bold shadow-sm">
          <Zap className="w-3 h-3 fill-white" strokeWidth={0} /> Diskon {discount}%
        </span>
        {favorite && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-gradient-to-r from-amber-400 to-amber-500 text-white text-xs font-bold shadow-sm">
            <Star className="w-3 h-3 fill-white" strokeWidth={0} /> Terfavorit
          </span>
        )}
      </div>

      <div className="grid md:grid-cols-[auto_1fr_auto] gap-6 items-start">
        <div className="shrink-0">
          <div className={`w-20 h-20 rounded-2xl flex items-center justify-center ${
            favorite ? 'bg-gradient-to-br from-blue-500 to-blue-700' : 'bg-gradient-to-br from-slate-100 to-slate-200'
          }`}>
            <Gem className={`w-10 h-10 ${favorite ? 'text-white' : 'text-slate-500'}`} strokeWidth={1.5} />
          </div>
        </div>

        <div className="min-w-0">
          <p className="text-xs font-bold text-blue-700 uppercase tracking-wider mb-1">{subtitle}</p>
          <h3 className="text-xl font-extrabold text-slate-900 mb-2">{name}</h3>
          <div className="flex items-baseline gap-2 mb-4">
            <span className="text-sm line-through text-slate-400">Rp{originalPrice.toLocaleString('id-ID')}</span>
            <span className="text-3xl font-extrabold text-red-600">Rp{price.toLocaleString('id-ID')}</span>
          </div>

          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 text-xs font-semibold mb-4">
            <Target className="w-3.5 h-3.5" /> Hanya Rp{perTryout.toLocaleString('id-ID')}/tryout
          </div>

          <ul className="space-y-2">
            {features.map((f: string, i: number) => (
              <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                <div className="w-4 h-4 rounded-full bg-blue-100 flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="w-2.5 h-2.5 text-blue-700" strokeWidth={3} />
                </div>
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="md:w-48 shrink-0 flex md:flex-col gap-2 md:self-end">
          <button className="flex-1 md:w-full px-4 py-3 rounded-xl border-2 border-blue-600 text-blue-700 font-bold text-sm hover:bg-blue-50 transition">
            Selengkapnya
          </button>
          {isDashboard ? (
            <button onClick={handleBuy} className={`flex-1 md:w-full px-4 py-3 rounded-xl font-bold text-sm transition shadow-md flex items-center justify-center ${
              favorite ? 'bg-blue-700 text-white hover:bg-blue-800 shadow-blue-700/20' : 'bg-slate-900 text-white hover:bg-slate-800 shadow-slate-900/10'
            }`}>
              Beli Sekarang
            </button>
          ) : (
            <Link href="/login" className={`flex-1 md:w-full px-4 py-3 rounded-xl font-bold text-sm transition shadow-md flex items-center justify-center ${
              favorite ? 'bg-blue-700 text-white hover:bg-blue-800 shadow-blue-700/20' : 'bg-slate-900 text-white hover:bg-slate-800 shadow-slate-900/10'
            }`}>
              Beli Sekarang
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
