'use client';

import { useState, useEffect } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { getFirestoreClient } from '@/lib/firebase/firebaseClient';
import { loginWithGoogle, handleRedirectResult } from '@/lib/firebase/authService';
import Logo from '@/components/ui/Logo';
import { showLoading, stopLoading, showError as showSwalError } from '@/lib/swal';

// Key untuk menyimpan nextPath di sessionStorage agar tidak hilang saat redirect iOS
const REDIRECT_NEXT_KEY = 'login_redirect_next';

interface LoginScreenProps {
  onLogin: (user: { uid: string; name: string; email: string; nextPath?: string }) => Promise<void> | void;
  // nextPath dioper dari luar agar bisa disimpan sebelum redirect iOS
  nextPath?: string;
}

export default function LoginScreen({ onLogin, nextPath = '/dashboard' }: LoginScreenProps) {
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [checkingRedirect, setCheckingRedirect] = useState(true);

  // Cek apakah ada hasil redirect dari Google (khusus iPhone/iPad/Safari).
  // Dipanggil otomatis setelah user kembali dari halaman Google.
  useEffect(() => {
    const checkRedirect = async () => {
      try {
        const db = getFirestoreClient();
        if (!db) { 
          setCheckingRedirect(false); 
          return; 
        }
        const result = await handleRedirectResult();
        if (result) {
          // Ambil nextPath yang disimpan sebelum redirect — agar tidak hilang saat halaman di-reload
          const savedNext = (typeof sessionStorage !== 'undefined'
            ? sessionStorage.getItem(REDIRECT_NEXT_KEY)
            : null) || nextPath;
          if (typeof sessionStorage !== 'undefined') {
            sessionStorage.removeItem(REDIRECT_NEXT_KEY);
          }

          await onLogin({
            uid: result.uid || '',
            name: result.name || 'Peserta',
            email: result.email,
            nextPath: savedNext,
          });
        }
      } catch (err: any) {
        console.error('Redirect result error:', err);
        // Jangan tampilkan error jika hanya "tidak ada redirect" — itu normal
        if (err.code && err.code !== 'auth/no-auth-event') {
          setError('Gagal menyelesaikan login: ' + (err.message || 'Coba lagi.'));
        }
      } finally {
        setCheckingRedirect(false);
      }
    };

    checkRedirect();
  }, [onLogin, nextPath]);

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError('');
    try {
      const db = getFirestoreClient();
      if (!db || typeof db !== 'object' || (db as any).type !== 'firestore') {
        throw new Error("Koneksi Database tidak valid. Periksa file .env.local.");
      }

      const result = await loginWithGoogle();
      
      // Jika null → sedang proses redirect (iOS/Safari).
      // Simpan nextPath ke sessionStorage SEBELUM halaman berganti,
      // supaya setelah kembali dari Google, tahu harus redirect ke mana.
      if (result === null) {
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.setItem(REDIRECT_NEXT_KEY, nextPath);
        }
        // Loading tetap aktif karena halaman akan di-redirect ke Google
        return;
      }

      if (result) {
        await onLogin({
          uid: result.uid || '',
          name: result.name || 'Peserta',
          email: result.email,
        });
      }
    } catch (err: any) {
      console.error(err);
      showSwalError('Gagal Masuk', err.message);
      setLoading(false);
    }
  };

  // Tampilkan loading spinner saat mengecek hasil redirect dari Google
  if (checkingRedirect) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="text-center">
          <Loader2 className="w-10 h-10 text-blue-700 animate-spin mx-auto mb-4" />
          <p className="text-sm text-slate-500 font-medium">Memverifikasi akun...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 p-8 lg:p-12">
        <div className="flex justify-center mb-8">
          <Logo variant="default" className="w-56 h-auto" />
        </div>

        <h2 className="text-2xl font-bold text-slate-900 text-center mb-2">Masuk ke Akun</h2>
        <p className="text-slate-500 text-center text-sm mb-8">Gunakan akun Google untuk mengakses Tryoutin.</p>

        {error && (
          <div className="flex items-start gap-2 p-4 rounded-2xl bg-red-50 border border-red-100 text-red-700 mb-6">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <p className="text-sm font-medium">{error}</p>
          </div>
        )}

        <button
          onClick={handleGoogleLogin}
          disabled={loading}
          className="w-full py-4 rounded-2xl bg-blue-700 text-white font-bold text-sm hover:bg-blue-800 transition-all shadow-lg shadow-blue-700/20 disabled:opacity-70 flex items-center justify-center gap-3"
        >
          {loading ? (
            <>
              <div className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              <span>Menghubungkan ke Google...</span>
            </>
          ) : (
            <>
              <img src="https://www.google.com/favicon.ico" className="w-5 h-5 bg-white rounded-full p-0.5" alt="Google" />
              Lanjutkan dengan Google
            </>
          )}
        </button>

        <div className="mt-8 pt-8 border-t border-slate-100 text-center">
          <p className="text-xs text-slate-400">
            Butuh bantuan? <span className="text-blue-700 font-bold cursor-pointer hover:underline">Hubungi Admin</span>
          </p>
        </div>
      </div>
    </div>
  );
}