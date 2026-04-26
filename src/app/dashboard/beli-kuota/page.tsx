'use client';

import { useState, useEffect } from 'react';
import { Check, Gem, Star, Zap, Loader2, CreditCard, Clock } from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import PageHeader from '@/components/ui/PageHeader';
import { getFirestoreClient, getAuthClient } from '@/lib/firebase/firebaseClient';
import { getSessionUser } from '@/lib/auth/sessionClient';
import { collection, getDocs, query, where } from 'firebase/firestore';
import Swal from 'sweetalert2';

export default function BeliKuotaPage() {
  const [packages, setPackages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPackages = async () => {
      const db = getFirestoreClient();
      if (!db) return;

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
      } finally {
        setLoading(false);
      }
    };

    fetchPackages();
  }, []);

  const handleBuy = async (p: any) => {
    const auth = getAuthClient();
    const firebaseUser = auth?.currentUser;
    const sessionUser = getSessionUser();

    const uid = firebaseUser?.uid || sessionUser?.uid;
    const email = firebaseUser?.email || sessionUser?.email;

    if (!uid) {
      Swal.fire('Akses Ditolak', 'Sesi Anda telah habis. Silakan login kembali.', 'error');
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
          packageId: p.id,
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
              text: 'Pembayaran sukses. Kuota kamu akan segera ditambahkan otomatis.',
              icon: 'success',
              confirmButtonColor: '#1d4ed8'
            }).then(() => {
              window.location.reload();
            });
          },
          onPending: function() {
            Swal.fire('Menunggu', 'Silakan selesaikan pembayaran sesuai petunjuk dari Midtrans.', 'info');
          },
          onError: function() {
            Swal.fire('Gagal', 'Maaf, pembayaran kamu gagal diproses.', 'error');
          }
        });
      } else {
        Swal.fire('Error', 'Sistem Midtrans belum termuat, mohon refresh halaman.', 'error');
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
        return {
          border: isFeatured ? 'border-red-500' : 'border-red-200 hover:border-red-300',
          shadow: isFeatured ? 'shadow-red-500/20' : '',
          bg: 'bg-red-50',
          text: 'text-red-600',
          button: 'bg-red-600 text-white hover:bg-red-700 shadow-red-500/20',
          badge: 'from-red-500 to-red-600',
          iconBg: isFeatured ? 'from-red-500 to-red-700' : 'from-red-100 to-red-200',
          iconColor: isFeatured ? 'text-white' : 'text-red-600'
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
      <div className="p-6 md:p-10 max-w-5xl mx-auto">
        <PageHeader 
          eyebrow="Topup Kuota" 
          title="Beli Kuota Tryout"
          subtitle="Pilih paket langganan yang sesuai untuk menambah kuota pengerjaan tryout kamu." 
        />

        {loading ? (
          <div className="py-24 flex flex-col items-center justify-center text-slate-400">
            <Loader2 className="w-10 h-10 animate-spin mb-4 text-blue-700" />
            <p className="text-sm font-medium tracking-wide">Memuat daftar paket...</p>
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
                <div key={p.id} className={`relative bg-white rounded-3xl border-2 p-6 md:p-8 transition-all flex flex-col group hover:-translate-y-1 hover:shadow-xl ${theme.border} ${p.isFeatured ? `shadow-xl ${theme.shadow}` : 'hover:shadow-lg'}`}>
                  {/* Badges */}
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 flex gap-2 w-max z-10">
                    {discount > 0 && (
                      <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gradient-to-r from-red-500 to-red-600 text-white text-xs font-bold shadow-sm">
                        <Zap className="w-3.5 h-3.5 fill-white" strokeWidth={0} /> Hemat {discount}%
                      </span>
                    )}
                    {p.isFeatured && (
                      <span className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gradient-to-r ${theme.badge} text-white text-xs font-bold shadow-sm`}>
                        <Star className="w-3.5 h-3.5 fill-white" strokeWidth={0} /> Populer
                      </span>
                    )}
                  </div>

                  {/* Icon */}
                  <div className="flex justify-center mt-4 mb-6">
                    <div className={`w-20 h-20 rounded-3xl flex items-center justify-center transition-transform group-hover:scale-110 bg-gradient-to-br ${theme.iconBg} ${p.isFeatured ? 'shadow-inner' : ''}`}>
                      <Gem className={`w-10 h-10 ${theme.iconColor}`} strokeWidth={1.5} />
                    </div>
                  </div>

                  {/* Content */}
                  <div className="flex-1 flex flex-col text-center min-w-0">
                    {p.badgeLabel && (
                      <p className={`text-xs font-bold uppercase tracking-widest mb-2 ${theme.text}`}>
                        {p.badgeLabel}
                      </p>
                    )}
                    <h3 className="text-2xl font-extrabold text-slate-900 mb-4">
                      {p.name}
                    </h3>
                    
                    <div className="flex flex-col items-center justify-center gap-1 mb-6">
                      {p.originalPrice && p.originalPrice > p.price && (
                        <span className="text-sm line-through text-slate-400 font-semibold">
                          Rp{p.originalPrice.toLocaleString('id-ID')}
                        </span>
                      )}
                      <span className="text-4xl font-black text-slate-900 tracking-tight">
                        Rp{p.price.toLocaleString('id-ID')}
                      </span>
                    </div>

                    {validity && (
                      <div className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold mb-6 mx-auto ${theme.bg} ${theme.text}`}>
                        <Clock className="w-3.5 h-3.5" /> Masa Berlaku: {validity}
                      </div>
                    )}

                    <div className="flex flex-col gap-3 text-left w-full mb-8">
                      {p.features?.map((f: string, i: number) => (
                        <div key={i} className="flex items-start gap-3 text-sm text-slate-700 font-medium">
                          <div className="w-5 h-5 rounded-full bg-emerald-100 flex items-center justify-center shrink-0 mt-0.5">
                            <Check className="w-3 h-3 text-emerald-600" strokeWidth={3} />
                          </div>
                          <span className="leading-tight">{f}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Action */}
                  <div className="mt-auto pt-4 flex flex-col gap-3 w-full border-t border-slate-100">
                    <button 
                      onClick={() => handleBuy(p)} 
                      className={`w-full py-4 rounded-2xl font-bold text-sm transition flex items-center justify-center gap-2 shadow-lg active:scale-95 ${theme.button}`}
                    >
                      <CreditCard className="w-4 h-4" /> Beli Paket Ini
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
