'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle, Loader2 } from 'lucide-react';

function PaymentSuccessContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderId = searchParams.get('orderId');
  const [countdown, setCountdown] = useState(3);

  useEffect(() => {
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
  }, [router]);

  return (
    <div className="max-w-md w-full text-center">
      {/* Success Icon */}
      <div className="relative mx-auto w-24 h-24 mb-6">
        <div className="absolute inset-0 bg-emerald-400/20 rounded-full animate-ping" />
        <div className="relative w-24 h-24 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-full flex items-center justify-center shadow-xl shadow-emerald-500/30">
          <CheckCircle className="w-12 h-12 text-white" strokeWidth={2} />
        </div>
      </div>

      {/* Title */}
      <h1 className="text-2xl font-extrabold text-slate-900 mb-2">
        Pembayaran Berhasil! 🎉
      </h1>
      <p className="text-slate-500 mb-2">
        Terima kasih! Diamond kamu akan segera ditambahkan.
      </p>
      
      {orderId && (
        <p className="text-xs text-slate-400 font-mono mb-6">
          Order: {orderId}
        </p>
      )}

      {/* Redirect countdown */}
      <div className="flex items-center justify-center gap-2 text-sm text-slate-400">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span>Mengarahkan ke dashboard dalam {countdown} detik...</span>
      </div>

      {/* Manual link */}
      <button
        onClick={() => router.push('/dashboard')}
        className="mt-6 px-6 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-slate-800 transition-all"
      >
        Ke Dashboard Sekarang
      </button>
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
