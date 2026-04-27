'use client';

import { useState } from 'react';
import { GraduationCap, AlertCircle } from 'lucide-react';
import { getFirestoreClient } from '@/lib/firebase/firebaseClient';
import { loginWithGoogle } from '@/lib/firebase/authService';
import Logo from '@/components/ui/Logo';
import { showLoading, stopLoading, showError as showSwalError } from '@/lib/swal';

interface LoginScreenProps {
  onLogin: (user: { uid: string; name: string; email: string }) => void;
}

export default function LoginScreen({ onLogin }: LoginScreenProps) {
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError('');
    try {
      const db = getFirestoreClient();
      if (!db || typeof db !== 'object' || (db as any).type !== 'firestore') {
        throw new Error("Koneksi Database tidak valid. Periksa file .env.local.");
      }

      const result = await loginWithGoogle();
      if (result) {
        onLogin({
          uid: result.uid || '',
          name: result.name || 'Peserta',
          email: result.email,
        });
      }
    } catch (err: any) {
      console.error(err);
      showSwalError('Gagal Masuk', err.message);
    } finally {
      setLoading(false);
    }
  };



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
            <div className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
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