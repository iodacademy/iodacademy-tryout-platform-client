'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle, Loader2, AlertCircle, Clock } from 'lucide-react';

function PaymentSuccessContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderId = searchParams.get('orderId');

  const [status, setStatus] = useState<'verifying' | 'success' | 'already_done' | 'pending' | 'error'>('verifying');
  const [countdown, setCountdown] = useState(5);
  const [errorMsg, setErrorMsg] = useState('');

  // Step 1: Verify & process payment as soon as page loads
  useEffect(() => {
    if (!orderId) {
      setStatus('error');
      setErrorMsg('Order ID tidak ditemukan.');
      return;
    }

    let isCancelled = false;

    const verify = async () => {
      try {
        const res = await fetch('/api/payment/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orderId }),
        });

        const data = await res.json().catch(() => ({}));
        if (isCancelled) return;

        if (!res.ok) {
          throw new Error(data.error || 'Pembayaran belum dapat diverifikasi.');
        }

        if (data.status === 'ok') {
          setStatus('success');
        } else if (data.status === 'already_settled') {
          setStatus('already_done');
        } else if (data.status === 'skipped' && data.reason === 'not_mayar') {
          setStatus('pending');
        } else {
          throw new Error(data.error || `Transaksi belum berstatus berhasil (${data.reason || 'belum lunas'}).`);
        }
      } catch (err: any) {
        if (isCancelled) return;
        console.error('[payment-success] Verify error:', err?.message);
        setStatus('error');
        setErrorMsg(err?.message || 'Gagal memverifikasi pembayaran. Silakan periksa Riwayat Transaksi.');
      }
    };

    verify();

    return () => {
      isCancelled = true;
    };
  }, [orderId]);

  // Step 2: Countdown redirect only when verification actually succeeded
  useEffect(() => {
    if (status !== 'success' && status !== 'already_done') return;

    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          const targetTryoutId = sessionStorage.getItem('targetTryoutId');
          if (targetTryoutId) {
            router.push(`/katalog-tryout/${targetTryoutId}`);
          } else {
            router.push('/dashboard');
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [status, router]);

  return (
    <div className="max-w-md w-full text-center">
      {status === 'verifying' ? (
        <>
          <div className="w-24 h-24 mx-auto mb-6 flex items-center justify-center">
            <Loader2 className="w-16 h-16 text-blue-500 animate-spin" />
          </div>
          <h1 className="text-xl font-bold text-slate-700 mb-2">Memverifikasi Pembayaran...</h1>
          <p className="text-slate-400 text-sm">Mohon tunggu sebentar</p>
        </>
      ) : status === 'pending' ? (
        <>
          <div className="w-24 h-24 mx-auto mb-6 flex items-center justify-center">
            <Clock className="w-16 h-16 text-amber-500" />
          </div>
          <h1 className="text-xl font-bold text-slate-800 mb-2">Menunggu Konfirmasi Pembayaran</h1>
          <p className="text-slate-500 text-sm mb-6">
            Pembayaran Anda sedang diproses. Diamond akan otomatis bertambah setelah konfirmasi diterima.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button onClick={() => router.push('/dashboard/riwayat-transaksi')} className="px-5 py-2.5 bg-blue-700 text-white rounded-xl text-sm font-bold hover:bg-blue-800 transition-all">
              Cek Riwayat Transaksi
            </button>
            <button onClick={() => router.push('/dashboard')} className="px-5 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-slate-800 transition-all">
              Ke Dashboard
            </button>
          </div>
        </>
      ) : status === 'error' ? (
        <>
          <div className="w-24 h-24 mx-auto mb-6 flex items-center justify-center">
            <AlertCircle className="w-16 h-16 text-red-400" />
          </div>
          <h1 className="text-xl font-bold text-red-600 mb-2">Verifikasi Belum Berhasil</h1>
          <p className="text-slate-500 text-sm mb-6">{errorMsg}</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button onClick={() => router.push('/dashboard/riwayat-transaksi')} className="px-5 py-2.5 bg-blue-700 text-white rounded-xl text-sm font-bold hover:bg-blue-800 transition-all">
              Cek Riwayat Transaksi
            </button>
            <button onClick={() => router.push('/dashboard')} className="px-5 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-slate-800 transition-all">
              Ke Dashboard
            </button>
          </div>
        </>
      ) : (
        <>
          {/* Success Icon */}
          <div className="relative mx-auto w-24 h-24 mb-6">
            <div className="absolute inset-0 bg-emerald-400/20 rounded-full animate-ping" />
            <div className="relative w-24 h-24 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-full flex items-center justify-center shadow-xl shadow-emerald-500/30">
              <CheckCircle className="w-12 h-12 text-white" strokeWidth={2} />
            </div>
          </div>

          <h1 className="text-2xl font-extrabold text-slate-900 mb-2">
            Pembayaran Berhasil! 🎉
          </h1>
          <p className="text-slate-500 mb-1">
            {status === 'already_done'
              ? 'Diamond kamu sudah ditambahkan sebelumnya.'
              : 'Diamond kamu sudah berhasil ditambahkan!'}
          </p>

          {orderId && (
            <p className="text-xs text-slate-400 font-mono mb-6">
              Order: {orderId}
            </p>
          )}

          <div className="flex items-center justify-center gap-2 text-sm text-slate-400">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Mengarahkan ke dashboard dalam {countdown} detik...</span>
          </div>

          <button
            onClick={() => router.push('/dashboard')}
            className="mt-6 px-6 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-slate-800 transition-all"
          >
            Ke Dashboard Sekarang
          </button>
        </>
      )}
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-blue-50 flex items-center justify-center p-4">
      <Suspense fallback={
        <div className="flex items-center gap-2 text-slate-400">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Memuat...</span>
        </div>
      }>
        <PaymentSuccessContent />
      </Suspense>
    </div>
  );
}
