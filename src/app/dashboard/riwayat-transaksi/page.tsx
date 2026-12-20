'use client';

import { useState, useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { getFirestoreClient, getAuthClient } from '@/lib/firebase/firebaseClient';
import { collection, query, where, orderBy, getDocs } from 'firebase/firestore';
import AppShell from '@/components/layout/AppShell';
import PageHeader from '@/components/ui/PageHeader';
import { Loader2, Receipt, Clock, CheckCircle2, XCircle, CreditCard } from 'lucide-react';
import Swal from 'sweetalert2';
import { loadMidtransSnap } from '@/lib/midtrans/loadSnap';

function isSafeHttpUrl(rawUrl: unknown): rawUrl is string {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export default function RiwayatTransaksiPage() {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  useEffect(() => {
    const auth = getAuthClient();
    const db = getFirestoreClient();

    if (!auth || !db) {
      setLoading(false);
      return;
    }

    let isCancelled = false;

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (isCancelled) return;

      if (!user) {
        setTransactions([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      setFetchError(null);

      try {
        const q = query(
          collection(db, 'transactions'),
          where('uid', '==', user.uid),
          orderBy('createdAt', 'desc')
        );
        const snapshot = await getDocs(q);
        if (isCancelled) return;
        const txList = snapshot.docs.map(d => ({
          id: d.id,
          ...d.data()
        }));
        setTransactions(txList);
      } catch (err) {
        if (isCancelled) return;
        console.error("Error fetching transactions:", err);
        setFetchError('Gagal memuat riwayat transaksi. Silakan coba muat ulang halaman.');
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    });

    return () => {
      isCancelled = true;
      unsubscribe();
    };
  }, []);

  const handleResumePayment = async (tx: { snapToken?: string; midtransMode?: string; invoiceUrl?: string }) => {
    if (isSafeHttpUrl(tx.invoiceUrl)) {
      window.location.assign(tx.invoiceUrl);
      return;
    }

    if (!tx.snapToken) {
      Swal.fire('Info', 'Tautan pembayaran tidak tersedia untuk transaksi ini.', 'info');
      return;
    }

    try {
      const mode = tx.midtransMode || 'sandbox';
      const clientKey = mode === 'production'
        ? (process.env.NEXT_PUBLIC_MIDTRANS_PRODUCTION_CLIENT_KEY || '')
        : (process.env.NEXT_PUBLIC_MIDTRANS_SANDBOX_CLIENT_KEY || '');
      
      await loadMidtransSnap(mode as 'sandbox' | 'production', clientKey);

      // @ts-ignore
      if (window.snap) {
        // @ts-ignore
        window.snap.pay(tx.snapToken, {
          onSuccess: function() {
            Swal.fire('Berhasil!', 'Pembayaran sukses. Diamond kamu akan segera bertambah.', 'success')
              .then(() => window.location.reload());
          },
          onPending: function() {
            Swal.fire('Menunggu', 'Silakan selesaikan pembayaran.', 'info');
          },
          onError: function() {
            Swal.fire('Gagal', 'Pembayaran gagal diproses.', 'error');
          }
        });
      } else {
        Swal.fire('Error', 'Sistem pembayaran belum siap, coba refresh halaman.', 'error');
      }
    } catch (err: any) {
      Swal.fire('Error', err.message || 'Gagal memuat sistem pembayaran', 'error');
    }
  };

  const getStatusBadge = (status: string) => {
    switch(status) {
      case 'settlement':
      case 'success':
      case 'capture':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-green-100 text-green-700">
            <CheckCircle2 className="w-3.5 h-3.5" /> Berhasil
          </span>
        );
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-700">
            <Clock className="w-3.5 h-3.5" /> Menunggu Pembayaran
          </span>
        );
      case 'failed':
      case 'deny':
      case 'cancel':
      case 'expire':
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700">
            <XCircle className="w-3.5 h-3.5" /> Gagal/Batal
          </span>
        );
    }
  };

  return (
    <AppShell>
      <div className="p-6 md:p-10 max-w-6xl mx-auto">
        <PageHeader 
          eyebrow="Billing" 
          title="Riwayat Pembelian"
          subtitle="Daftar semua transaksi dan Top-Up Diamond kamu." 
        />

        {loading ? (
          <div className="py-24 flex flex-col items-center justify-center text-slate-400">
            <Loader2 className="w-10 h-10 animate-spin mb-4 text-blue-700" />
            <p className="text-sm font-medium tracking-wide">Memuat riwayat...</p>
          </div>
        ) : fetchError ? (
          <div className="mt-8 bg-red-50 rounded-3xl border border-red-200 p-10 text-center">
            <p className="text-sm font-semibold text-red-700">{fetchError}</p>
          </div>
        ) : transactions.length === 0 ? (
          <div className="mt-8 bg-white rounded-3xl border border-slate-200 p-12 text-center flex flex-col items-center justify-center">
            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-4">
              <Receipt className="w-10 h-10 text-slate-400" strokeWidth={1.5} />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Belum ada transaksi</h3>
            <p className="text-slate-500 max-w-sm mb-6">Kamu belum pernah melakukan Top-Up apapun. Yuk, Top-Up Diamond sekarang!</p>
            <a href="/dashboard/top-up-diamond" className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-blue-700 text-white font-bold hover:bg-blue-800 transition">
              Top-Up Diamond
            </a>
          </div>
        ) : (
          <div className="mt-8 space-y-4">
            {transactions.map((tx) => (
              <div key={tx.id} className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 flex flex-col md:flex-row md:items-center gap-4 hover:shadow-md transition">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-2">
                    {getStatusBadge(tx.status)}
                    <span className="text-xs font-bold text-slate-400 font-mono">{tx.orderId}</span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mb-1">{tx.packageName || 'Top-Up Diamond'}</h3>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-500">
                    <span className="flex items-center gap-1.5">
                      <CreditCard className="w-4 h-4" /> Rp{(tx.amount || 0).toLocaleString('id-ID')}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-4 h-4" /> {typeof tx.createdAt?.toDate === 'function' ? new Date(tx.createdAt.toDate()).toLocaleString('id-ID') : '-'}
                    </span>
                  </div>
                </div>

                {tx.status === 'pending' && (tx.snapToken || isSafeHttpUrl(tx.invoiceUrl)) && (
                  <div className="shrink-0 mt-4 md:mt-0">
                    <button
                      onClick={() => handleResumePayment(tx)}
                      className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-white font-bold hover:from-amber-600 hover:to-amber-700 shadow-lg shadow-amber-500/20 active:scale-95 transition"
                    >
                      Bayar Sekarang
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
