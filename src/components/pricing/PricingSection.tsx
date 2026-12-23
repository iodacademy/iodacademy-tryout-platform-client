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
import { loadMidtransSnap } from '@/lib/midtrans/loadSnap';
import { promptMayarRedirect } from '@/lib/payment/mayarRedirect';

type PackageData = {
  id: string;
  name: string;
  badgeLabel?: string;
  originalPrice: number;
  price: number;
  quotaAmount: number;
  isFeatured?: boolean;
  features?: string[];
  color?: string;
};

export default function PricingSection({ isDashboard = false }: { isDashboard?: boolean }) {
  const [packages, setPackages] = useState<PackageData[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState({ hours: 10, minutes: 30, seconds: 16 });

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        let { hours, minutes, seconds } = prev;
        if (seconds > 0) {
          seconds--;
        } else {
          seconds = 59;
          if (minutes > 0) {
            minutes--;
          } else {
            minutes = 59;
            if (hours > 0) {
              hours--;
            } else {
              // Reset if hit 0
              hours = 10;
              minutes = 30;
              seconds = 16;
            }
          }
        }
        return { hours, minutes, seconds };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const fetchPackages = async () => {
      const db = getFirestoreClient();
      if (!db) {
        setFetchError('Koneksi database belum tersedia. Silakan muat ulang halaman.');
        setLoading(false);
        return;
      }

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
        setFetchError('Gagal memuat paket belajar. Silakan coba lagi.');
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

  if (fetchError) {
    return (
      <div className="p-10 max-w-4xl mx-auto">
        <div className="bg-red-50 border border-red-200 rounded-2xl p-8 text-center">
          <p className="text-sm font-semibold text-red-700">{fetchError}</p>
        </div>
      </div>
    );
  }
  return (
    <div className={`p-10 max-w-6xl mx-auto ${!isDashboard ? 'bg-white' : ''}`}>
      {isDashboard ? (
        <PageHeader eyebrow="Top-Up" title="Top-Up Diamond 💎"
          subtitle="Dapatkan diamond untuk mengakses Tryout Premium kapan saja demi persiapan terbaikmu." />
      ) : (
        <div className="text-center mb-10">
          <h2 className="text-3xl md:text-4xl font-black text-slate-900 mb-4">
            TOP-UP DIAMOND
          </h2>
        </div>
      )}

      <div className="mt-8 relative rounded-3xl bg-gradient-to-br from-blue-700 via-blue-600 to-blue-800 p-8 overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/4" />
        <div className="absolute bottom-0 left-1/3 w-64 h-64 bg-red-500/10 rounded-full translate-y-1/2" />
        <div className="relative grid md:grid-cols-2 gap-6 items-center">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm text-white text-xs font-semibold mb-4">
              <Zap className="w-3.5 h-3.5" /> Promo Terbatas
            </div>
            <h2 className="text-3xl md:text-4xl font-extrabold text-white leading-tight mb-6">
              Latihan Tryout Mulai Dari 5 Ribuan!
            </h2>
            <div className="flex gap-3 mt-4">
              {[
                { v: timeLeft.hours.toString().padStart(2, '0'), l: 'Jam' }, 
                { v: timeLeft.minutes.toString().padStart(2, '0'), l: 'Menit' }, 
                { v: timeLeft.seconds.toString().padStart(2, '0'), l: 'Detik' }
              ].map((t, i) => (
                <div key={i} className="bg-white/10 backdrop-blur rounded-lg px-4 py-2 border border-white/20 text-center min-w-[70px]">
                  <div className="text-2xl font-extrabold text-white">{t.v}</div>
                  <div className="text-[10px] text-blue-100 uppercase tracking-wider font-bold">{t.l}</div>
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
              color={p.color || 'blue'}
            />
          ))}
        </div>
        <p className="text-xs text-slate-400 text-center mt-8">
          Pembayaran aman melalui QRIS, bank transfer, e-wallet.
        </p>
      </div>
    </div>
  );
}

import {
  createServerAuthSession,
  getClientIdToken,
  waitForFirebaseUser,
} from '@/lib/auth/sessionClient';

function PackageCard({ id, name, subtitle, originalPrice, price, perTryout, discount, favorite, features, isDashboard, color }: any) {
  const cColor = color || 'blue';
  
  // Safe color map to avoid Tailwind purging
  const colorMap: Record<string, any> = {
    blue: {
      border: favorite ? 'border-blue-600 shadow-xl shadow-blue-700/10' : 'border-slate-200 hover:border-blue-300',
      iconBg: favorite ? 'bg-gradient-to-br from-blue-500 to-blue-700' : 'bg-gradient-to-br from-slate-100 to-slate-200',
      text: 'text-blue-700',
      badgeBg: 'bg-blue-50 text-blue-700',
      checkBg: 'bg-blue-100',
      checkIcon: 'text-blue-700',
      btnBg: favorite ? 'bg-blue-700 text-white hover:bg-blue-800 shadow-blue-700/20' : 'bg-slate-900 text-white hover:bg-slate-800 shadow-slate-900/10'
    },
    emerald: {
      border: favorite ? 'border-emerald-500 shadow-xl shadow-emerald-500/10' : 'border-slate-200 hover:border-emerald-300',
      iconBg: favorite ? 'bg-gradient-to-br from-emerald-400 to-emerald-600' : 'bg-gradient-to-br from-slate-100 to-slate-200',
      text: 'text-emerald-600',
      badgeBg: 'bg-emerald-50 text-emerald-700',
      checkBg: 'bg-emerald-100',
      checkIcon: 'text-emerald-600',
      btnBg: favorite ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-emerald-600/20' : 'bg-slate-900 text-white hover:bg-slate-800 shadow-slate-900/10'
    },
    amber: {
      border: favorite ? 'border-amber-500 shadow-xl shadow-amber-500/10' : 'border-slate-200 hover:border-amber-300',
      iconBg: favorite ? 'bg-gradient-to-br from-amber-400 to-amber-500' : 'bg-gradient-to-br from-slate-100 to-slate-200',
      text: 'text-amber-600',
      badgeBg: 'bg-amber-50 text-amber-700',
      checkBg: 'bg-amber-100',
      checkIcon: 'text-amber-600',
      btnBg: favorite ? 'bg-amber-500 text-white hover:bg-amber-600 shadow-amber-500/20' : 'bg-slate-900 text-white hover:bg-slate-800 shadow-slate-900/10'
    },
    slate: {
      border: favorite ? 'border-slate-600 shadow-xl shadow-slate-600/10' : 'border-slate-200 hover:border-slate-300',
      iconBg: favorite ? 'bg-gradient-to-br from-slate-500 to-slate-700' : 'bg-gradient-to-br from-slate-100 to-slate-200',
      text: 'text-slate-700',
      badgeBg: 'bg-slate-100 text-slate-700',
      checkBg: 'bg-slate-200',
      checkIcon: 'text-slate-700',
      btnBg: favorite ? 'bg-slate-800 text-white hover:bg-slate-900 shadow-slate-800/20' : 'bg-slate-900 text-white hover:bg-slate-800 shadow-slate-900/10'
    },
    purple: {
      border: favorite ? 'border-purple-600 shadow-xl shadow-purple-600/10' : 'border-slate-200 hover:border-purple-300',
      iconBg: favorite ? 'bg-gradient-to-br from-purple-500 to-purple-700' : 'bg-gradient-to-br from-slate-100 to-slate-200',
      text: 'text-purple-700',
      badgeBg: 'bg-purple-50 text-purple-700',
      checkBg: 'bg-purple-100',
      checkIcon: 'text-purple-700',
      btnBg: favorite ? 'bg-purple-600 text-white hover:bg-purple-700 shadow-purple-600/20' : 'bg-slate-900 text-white hover:bg-slate-800 shadow-slate-900/10'
    },
    rose: {
      border: favorite ? 'border-rose-500 shadow-xl shadow-rose-500/10' : 'border-slate-200 hover:border-rose-300',
      iconBg: favorite ? 'bg-gradient-to-br from-rose-400 to-rose-600' : 'bg-gradient-to-br from-slate-100 to-slate-200',
      text: 'text-rose-600',
      badgeBg: 'bg-rose-50 text-rose-700',
      checkBg: 'bg-rose-100',
      checkIcon: 'text-rose-600',
      btnBg: favorite ? 'bg-rose-600 text-white hover:bg-rose-700 shadow-rose-600/20' : 'bg-slate-900 text-white hover:bg-slate-800 shadow-slate-900/10'
    },
    indigo: {
      border: favorite ? 'border-indigo-600 shadow-xl shadow-indigo-600/10' : 'border-slate-200 hover:border-indigo-300',
      iconBg: favorite ? 'bg-gradient-to-br from-indigo-500 to-indigo-700' : 'bg-gradient-to-br from-slate-100 to-slate-200',
      text: 'text-indigo-700',
      badgeBg: 'bg-indigo-50 text-indigo-700',
      checkBg: 'bg-indigo-100',
      checkIcon: 'text-indigo-700',
      btnBg: favorite ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-600/20' : 'bg-slate-900 text-white hover:bg-slate-800 shadow-slate-900/10'
    },
    sky: {
      border: favorite ? 'border-sky-500 shadow-xl shadow-sky-500/10' : 'border-slate-200 hover:border-sky-300',
      iconBg: favorite ? 'bg-gradient-to-br from-sky-400 to-sky-600' : 'bg-gradient-to-br from-slate-100 to-slate-200',
      text: 'text-sky-600',
      badgeBg: 'bg-sky-50 text-sky-700',
      checkBg: 'bg-sky-100',
      checkIcon: 'text-sky-600',
      btnBg: favorite ? 'bg-sky-500 text-white hover:bg-sky-600 shadow-sky-500/20' : 'bg-slate-900 text-white hover:bg-slate-800 shadow-slate-900/10'
    },
    fuchsia: {
      border: favorite ? 'border-fuchsia-500 shadow-xl shadow-fuchsia-500/10' : 'border-slate-200 hover:border-fuchsia-300',
      iconBg: favorite ? 'bg-gradient-to-br from-fuchsia-400 to-fuchsia-600' : 'bg-gradient-to-br from-slate-100 to-slate-200',
      text: 'text-fuchsia-600',
      badgeBg: 'bg-fuchsia-50 text-fuchsia-700',
      checkBg: 'bg-fuchsia-100',
      checkIcon: 'text-fuchsia-600',
      btnBg: favorite ? 'bg-fuchsia-500 text-white hover:bg-fuchsia-600 shadow-fuchsia-500/20' : 'bg-slate-900 text-white hover:bg-slate-800 shadow-slate-900/10'
    }
  };

  const map = colorMap[cColor] || colorMap.blue;

  const handleBuy = async () => {
    let firebaseUser = await waitForFirebaseUser();
    let email = firebaseUser?.email || '';
    let userName = firebaseUser?.displayName || email.split('@')[0] || 'Siswa';

    if (!firebaseUser) {
      try {
        const { loginWithGoogle } = await import('@/lib/firebase/authService');

        const profile = await loginWithGoogle();
        if (profile) {
          await createServerAuthSession();
          firebaseUser = await waitForFirebaseUser();
          email = profile.email || firebaseUser?.email || '';
          userName = profile.name || firebaseUser?.displayName || email.split('@')[0] || 'Siswa';
        } else {
          throw new Error('Gagal login.');
        }
      } catch (err: any) {
        Swal.fire('Login Dibatalkan', 'Silakan login terlebih dahulu untuk melakukan Top-Up.', 'warning');
        return;
      }
    }

    const idToken = await getClientIdToken();
    if (!idToken) {
      Swal.fire('Akses Ditolak', 'Sesi login tidak valid. Silakan login ulang.', 'error');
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

      // Call the unified checkout API with verified Firebase ID token
      const res = await fetch('/api/payment/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        credentials: 'include',
        body: JSON.stringify({
          packageId: id,
          userEmail: email,
          userName: userName,
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat pembayaran');

      // ---- Handle based on gateway type ----
      if (data.type === 'popup' && data.gateway === 'midtrans') {
        // Midtrans Snap popup flow
        const midtransMode = data.midtransMode || 'sandbox';
        const clientKey = midtransMode === 'production'
          ? (process.env.NEXT_PUBLIC_MIDTRANS_PRODUCTION_CLIENT_KEY || '')
          : (process.env.NEXT_PUBLIC_MIDTRANS_SANDBOX_CLIENT_KEY || '');

        await loadMidtransSnap(midtransMode, clientKey);
        Swal.close();

        // @ts-ignore
        if (window.snap) {
          // @ts-ignore
          window.snap.pay(data.token, {
            onSuccess: function() {
              Swal.fire({
                title: 'Berhasil!',
                text: 'Pembayaran sukses. Diamond kamu segera ditambahkan.',
                icon: 'success',
                confirmButtonColor: '#1d4ed8'
              }).then(() => {
                const targetTryoutId = sessionStorage.getItem('targetTryoutId');
                if (targetTryoutId) {
                  window.location.href = `/katalog-tryout/${targetTryoutId}`;
                } else if (isDashboard) {
                  window.location.reload();
                } else {
                  window.location.href = '/dashboard';
                }
              });
            },
            onPending: function() {
              Swal.fire('Menunggu', 'Selesaikan pembayaranmu sesuai petunjuk.', 'info')
                .then(() => {
                  if (!isDashboard) window.location.href = '/dashboard/riwayat-transaksi';
                });
            },
            onError: function() {
              Swal.fire('Gagal', 'Pembayaran gagal diproses.', 'error');
            }
          });
        } else {
          Swal.fire('Error', 'Sistem pembayaran belum siap, coba lagi nanti.', 'error');
        }

      } else if (data.type === 'redirect' && data.gateway === 'mayar') {
        promptMayarRedirect(data.invoiceUrl);
      } else {
        Swal.fire('Error', 'Tipe pembayaran tidak dikenali.', 'error');
      }

    } catch (err: any) {
      Swal.fire('Gagal', err.message, 'error');
    }
  };

  return (
    <div className={`relative bg-white rounded-2xl border-2 p-6 transition-all ${map.border}`}>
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
          <div className={`w-20 h-20 rounded-2xl flex items-center justify-center ${map.iconBg}`}>
            <Gem className={`w-10 h-10 ${favorite ? 'text-white' : 'text-slate-500'}`} strokeWidth={1.5} />
          </div>
        </div>

        <div className="min-w-0">
          <p className={`text-xs font-bold uppercase tracking-wider mb-1 ${map.text}`}>{subtitle}</p>
          <h3 className="text-xl font-extrabold text-slate-900 mb-2">{name}</h3>
          <div className="flex items-baseline gap-2 mb-4">
            <span className="text-sm line-through text-slate-400">Rp{originalPrice.toLocaleString('id-ID')}</span>
            <span className="text-3xl font-extrabold text-red-600">Rp{price.toLocaleString('id-ID')}</span>
          </div>

          <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold mb-4 ${map.badgeBg}`}>
            <Target className="w-3.5 h-3.5" /> Hanya Rp{perTryout.toLocaleString('id-ID')}/tryout
          </div>

          <ul className="space-y-2">
            {features?.map((f: string, i: number) => (
              <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                <div className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${map.checkBg}`}>
                  <Check className={`w-2.5 h-2.5 ${map.checkIcon}`} strokeWidth={3} />
                </div>
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="md:w-48 shrink-0 flex md:flex-col gap-2 md:self-end">
          <button onClick={handleBuy} className={`flex-1 md:w-full px-4 py-3 rounded-xl font-bold text-sm transition shadow-md flex items-center justify-center ${map.btnBg}`}>
            Beli Sekarang
          </button>
        </div>
      </div>
    </div>
  );
}
