'use client';

import { useState, useEffect } from 'react';
import { Check, Gem, Star, Zap, Loader2, CreditCard, Clock } from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import PageHeader from '@/components/ui/PageHeader';
import { getFirestoreClient } from '@/lib/firebase/firebaseClient';
import { getClientIdToken, waitForFirebaseUser } from '@/lib/auth/sessionClient';
import { collection, getDocs, query, where } from 'firebase/firestore';
import Swal from 'sweetalert2';
import { escapeHtml } from '@/lib/swal';
import { loadMidtransSnap } from '@/lib/midtrans/loadSnap';
import { promptMayarRedirect } from '@/lib/payment/mayarRedirect';

export default function BeliKuotaPage() {
  const [packages, setPackages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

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
        const pkgList: any[] = snapshot.docs.map(d => ({
          id: d.id,
          ...d.data()
        }));

        // Sorting (Silver -> Gold -> Diamond)
        const sortOrder: any = { "Silver": 1, "Gold": 2, "Diamond": 3 };
        pkgList.sort((a, b) => (sortOrder[a.name] || 99) - (sortOrder[b.name] || 99));

        setPackages(pkgList);
      } catch (err) {
        console.error("Error fetching packages:", err);
        setFetchError('Gagal memuat daftar paket Diamond. Silakan coba lagi.');
      } finally {
        setLoading(false);
      }
    };

    fetchPackages();
  }, []);

  const handleBuy = async (p: any) => {
    const firebaseUser = await waitForFirebaseUser();
    const idToken = firebaseUser ? await getClientIdToken() : null;

    if (!firebaseUser || !idToken) {
      Swal.fire('Akses Ditolak', 'Sesi Anda telah habis. Silakan login kembali.', 'error');
      return;
    }

    const email = firebaseUser.email || '';

    try {
      Swal.fire({
        title: 'Memproses...',
        text: 'Menyiapkan gerbang pembayaran',
        allowOutsideClick: false,
        didOpen: () => {
          Swal.showLoading();
        }
      });

      const res = await fetch('/api/payment/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        credentials: 'include',
        body: JSON.stringify({
          packageId: p.id,
          userEmail: email,
          userName: firebaseUser.displayName || email.split('@')[0] || 'Siswa'
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat pembayaran');

      if (data.type === 'popup' && data.gateway === 'midtrans') {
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
                title: '🎉 Pembayaran Berhasil!',
                html: `
                  <div style="text-align:center; padding: 8px 0">
                    <p style="font-size:15px; color:#334155; margin-bottom:8px">
                      Selamat, kamu telah membeli <strong>${escapeHtml(p.name)}</strong>!
                    </p>
                    <p style="color:#475569; font-size:14px; margin-bottom:10px">
                      Kamu mendapatkan <strong style="color:#1d4ed8; font-size:18px">${escapeHtml(p.quotaAmount || '?')} Diamond 💎</strong>.
                    </p>
                    <p style="color:#64748b; font-size:13px; line-height:1.5; margin-bottom:20px; font-style:italic">
                      Yuk, segera tukarkan Diamond kamu dengan Tryout pilihanmu dan mulai belajar sekarang! 🚀
                    </p>
                  </div>
                `,
                icon: 'success',
                confirmButtonText: 'Lihat Dashboard',
                confirmButtonColor: '#1d4ed8',
                allowOutsideClick: false,
              }).then(() => {
                window.location.href = '/dashboard';
              });
            },
            onPending: function() {
              Swal.fire('Menunggu Pembayaran', 'Silakan selesaikan pembayaran sesuai instruksi. Diamond akan otomatis ditambahkan setelah konfirmasi.', 'info')
                .then(() => {
                  window.location.href = '/dashboard/riwayat-transaksi';
                });
            },
            onError: function() {
              Swal.fire('Pembayaran Gagal', 'Maaf, pembayaran kamu tidak berhasil diproses. Silakan coba lagi.', 'error');
            }
          });
        } else {
          Swal.fire('Error', 'Sistem pembayaran belum siap, mohon refresh halaman.', 'error');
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

  const getThemeClasses = (colorName: string, isFeatured: boolean) => {
    const baseColor = (colorName || '').toLowerCase();
    
    // Konfigurasi warna berdasar nama
    switch(baseColor) {
      case 'yellow':
      case 'gold':
      case 'amber':
        return {
          border: isFeatured ? 'border-amber-500' : 'border-amber-200 hover:border-amber-300',
          shadow: isFeatured ? 'shadow-amber-500/20' : '',
          bg: 'bg-amber-50',
          text: 'text-amber-600',
          button: 'bg-amber-500 text-white hover:bg-amber-600 shadow-amber-500/20',
          badge: 'from-amber-400 to-amber-500',
          iconBg: isFeatured ? 'from-amber-400 to-amber-600' : 'from-amber-100 to-amber-200',
          iconColor: isFeatured ? 'text-white' : 'text-amber-600'
        };
      case 'slate':
      case 'silver':
        return {
          border: isFeatured ? 'border-slate-500' : 'border-slate-200 hover:border-slate-300',
          shadow: isFeatured ? 'shadow-slate-500/20' : '',
          bg: 'bg-slate-50',
          text: 'text-slate-600',
          button: 'bg-slate-700 text-white hover:bg-slate-800 shadow-slate-700/20',
          badge: 'from-slate-500 to-slate-600',
          iconBg: isFeatured ? 'from-slate-600 to-slate-800' : 'from-slate-100 to-slate-200',
          iconColor: isFeatured ? 'text-white' : 'text-slate-500'
        };
      case 'green':
      case 'emerald':
        return {
          border: isFeatured ? 'border-emerald-500' : 'border-emerald-200 hover:border-emerald-300',
          shadow: isFeatured ? 'shadow-emerald-500/20' : '',
          bg: 'bg-emerald-50',
          text: 'text-emerald-600',
          button: 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-emerald-500/20',
          badge: 'from-emerald-400 to-emerald-500',
          iconBg: isFeatured ? 'from-emerald-500 to-emerald-700' : 'from-emerald-100 to-emerald-200',
          iconColor: isFeatured ? 'text-white' : 'text-emerald-600'
        };
      case 'red':
      case 'rose':
        return {
          border: isFeatured ? 'border-rose-500' : 'border-rose-200 hover:border-rose-300',
          shadow: isFeatured ? 'shadow-rose-500/20' : '',
          bg: 'bg-rose-50',
          text: 'text-rose-600',
          button: 'bg-rose-600 text-white hover:bg-rose-700 shadow-rose-500/20',
          badge: 'from-rose-500 to-rose-600',
          iconBg: isFeatured ? 'from-rose-500 to-rose-700' : 'from-rose-100 to-rose-200',
          iconColor: isFeatured ? 'text-white' : 'text-rose-600'
        };
      case 'purple':
        return {
          border: isFeatured ? 'border-purple-500' : 'border-purple-200 hover:border-purple-300',
          shadow: isFeatured ? 'shadow-purple-500/20' : '',
          bg: 'bg-purple-50',
          text: 'text-purple-600',
          button: 'bg-purple-600 text-white hover:bg-purple-700 shadow-purple-500/20',
          badge: 'from-purple-500 to-purple-600',
          iconBg: isFeatured ? 'from-purple-500 to-purple-700' : 'from-purple-100 to-purple-200',
          iconColor: isFeatured ? 'text-white' : 'text-purple-600'
        };
      case 'fuchsia':
        return {
          border: isFeatured ? 'border-fuchsia-500' : 'border-fuchsia-200 hover:border-fuchsia-300',
          shadow: isFeatured ? 'shadow-fuchsia-500/20' : '',
          bg: 'bg-fuchsia-50',
          text: 'text-fuchsia-600',
          button: 'bg-fuchsia-600 text-white hover:bg-fuchsia-700 shadow-fuchsia-500/20',
          badge: 'from-fuchsia-500 to-fuchsia-600',
          iconBg: isFeatured ? 'from-fuchsia-500 to-fuchsia-700' : 'from-fuchsia-100 to-fuchsia-200',
          iconColor: isFeatured ? 'text-white' : 'text-fuchsia-600'
        };
      case 'indigo':
        return {
          border: isFeatured ? 'border-indigo-500' : 'border-indigo-200 hover:border-indigo-300',
          shadow: isFeatured ? 'shadow-indigo-500/20' : '',
          bg: 'bg-indigo-50',
          text: 'text-indigo-600',
          button: 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-500/20',
          badge: 'from-indigo-500 to-indigo-600',
          iconBg: isFeatured ? 'from-indigo-500 to-indigo-700' : 'from-indigo-100 to-indigo-200',
          iconColor: isFeatured ? 'text-white' : 'text-indigo-600'
        };
      case 'sky':
        return {
          border: isFeatured ? 'border-sky-500' : 'border-sky-200 hover:border-sky-300',
          shadow: isFeatured ? 'shadow-sky-500/20' : '',
          bg: 'bg-sky-50',
          text: 'text-sky-600',
          button: 'bg-sky-600 text-white hover:bg-sky-700 shadow-sky-500/20',
          badge: 'from-sky-500 to-sky-600',
          iconBg: isFeatured ? 'from-sky-500 to-sky-700' : 'from-sky-100 to-sky-200',
          iconColor: isFeatured ? 'text-white' : 'text-sky-600'
        };
      case 'blue':
      case 'diamond':
      default:
        return {
          border: isFeatured ? 'border-blue-600' : 'border-blue-200 hover:border-blue-300',
          shadow: isFeatured ? 'shadow-blue-700/20' : '',
          bg: 'bg-blue-50',
          text: 'text-blue-700',
          button: 'bg-blue-700 text-white hover:bg-blue-800 shadow-blue-700/20',
          badge: 'from-blue-500 to-blue-600',
          iconBg: isFeatured ? 'from-blue-600 to-blue-800' : 'from-blue-100 to-blue-200',
          iconColor: isFeatured ? 'text-white' : 'text-blue-600'
        };
    }
  };

  return (
    <AppShell>
      <div className="p-6 md:p-10 max-w-6xl mx-auto">
        <PageHeader 
          eyebrow="Top-Up Diamond" 
          title="Top-Up Diamond"
          subtitle="Pilih penawaran yang sesuai untuk menambah Diamond kamu." 
        />

        {loading ? (
          <div className="py-24 flex flex-col items-center justify-center text-slate-400">
            <Loader2 className="w-10 h-10 animate-spin mb-4 text-blue-700" />
            <p className="text-sm font-medium tracking-wide">Memuat daftar paket...</p>
          </div>
        ) : fetchError ? (
          <div className="mt-8 bg-red-50 border border-red-200 rounded-2xl p-8 text-center">
            <p className="text-sm font-semibold text-red-700">{fetchError}</p>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-8">
            {packages.map(p => {
              const discount = p.originalPrice && p.originalPrice > p.price 
                ? Math.round((1 - p.price / p.originalPrice) * 100) 
                : 0;
              const theme = getThemeClasses(p.color || p.name, !!p.isFeatured);
              const validity = p.validityDays ? `${p.validityDays} Hari` : (p.activePeriod || p.duration || p.masaAktif);

              return (
                <div key={p.id} className={`relative bg-white rounded-3xl border-2 px-5 pt-5 pb-3 md:px-6 md:pt-6 md:pb-4 transition-all flex flex-col group hover:-translate-y-1 hover:shadow-xl ${theme.border} ${p.isFeatured ? `shadow-xl ${theme.shadow}` : 'hover:shadow-lg'}`}>
                  {/* Badges */}
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 flex gap-2 w-max z-10">
                    {discount > 0 && (
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-gradient-to-r from-red-500 to-red-600 text-white text-[10px] font-bold shadow-sm">
                        <Zap className="w-3 h-3 fill-white" strokeWidth={0} /> Hemat {discount}%
                      </span>
                    )}
                    {p.isFeatured && (
                      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-gradient-to-r ${theme.badge} text-white text-[10px] font-bold shadow-sm`}>
                        <Star className="w-3 h-3 fill-white" strokeWidth={0} /> Populer
                      </span>
                    )}
                  </div>

                  {/* Icon */}
                  <div className="flex justify-center mt-3 mb-4">
                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-110 bg-gradient-to-br ${theme.iconBg} ${p.isFeatured ? 'shadow-inner' : ''}`}>
                      <Gem className={`w-7 h-7 ${theme.iconColor}`} strokeWidth={1.5} />
                    </div>
                  </div>

                  {/* Content */}
                  <div className="flex-1 flex flex-col text-center min-w-0">
                    {p.badgeLabel && (
                      <p className={`text-[10px] font-bold uppercase tracking-widest mb-1 ${theme.text}`}>
                        {p.badgeLabel}
                      </p>
                    )}
                    <h3 className="text-xl font-extrabold text-slate-900 mb-3">
                      {p.name}
                    </h3>
                    
                    <div className="flex flex-col items-center justify-center gap-0.5 mb-4">
                      {p.originalPrice && p.originalPrice > p.price && (
                        <span className="text-xs line-through text-slate-400 font-semibold">
                          Rp{p.originalPrice.toLocaleString('id-ID')}
                        </span>
                      )}
                      <span className="text-3xl font-black text-slate-900 tracking-tight leading-none">
                        Rp{p.price.toLocaleString('id-ID')}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-2 mb-5">
                      {validity && (
                        <div className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold ${theme.bg} ${theme.text}`}>
                          <Clock className="w-3 h-3" /> Berlaku: {validity}
                        </div>
                      )}
                      {p.quotaAmount !== undefined && (
                        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-700 text-xs font-bold rounded-lg border border-blue-100">
                          <Gem className="w-3 h-3 fill-blue-700" /> +{p.quotaAmount} Diamond
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col gap-2 text-left w-full mb-5">
                      {p.features?.map((f: string, i: number) => (
                        <div key={i} className="flex items-start gap-2.5 text-xs text-slate-700 font-medium">
                          <div className="w-4 h-4 rounded-full bg-emerald-100 flex items-center justify-center shrink-0 mt-0.5">
                            <Check className="w-2.5 h-2.5 text-emerald-600" strokeWidth={3} />
                          </div>
                          <span className="leading-tight">{f}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Action */}
                  <div className="mt-auto pt-4 flex flex-col gap-2 w-full border-t border-slate-100">
                    <button 
                      onClick={() => handleBuy(p)} 
                      className={`w-full py-3 rounded-2xl font-bold text-sm transition flex items-center justify-center gap-2 shadow-lg active:scale-95 ${theme.button}`}
                    >
                      <CreditCard className="w-4 h-4" /> Top Up
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
