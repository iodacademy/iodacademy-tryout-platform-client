'use client';

import { useState, type FormEvent } from 'react';
import { Mail, GraduationCap, ArrowUpRight, AlertCircle } from 'lucide-react';
import { getFirestoreClient } from '@/lib/firebase/firebaseClient';
import { collection, query, where, getDocs, limit } from 'firebase/firestore';
import { loginWithGoogle } from '@/lib/firebase/authService';
import { showLoading, stopLoading, showError as showSwalError } from '@/lib/swal';

interface LoginScreenProps {
  onLogin: (user: { uid: string; name: string; email: string }) => void;
}

export default function LoginScreen({ onLogin }: LoginScreenProps) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError('');
    try {
      showLoading('Masuk dengan Google', 'Sedang memverifikasi akun Anda...');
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
      stopLoading();
      setLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      setError('Masukkan email Anda');
      return;
    }
    
    setLoading(true);
    try {
      showLoading('Masuk...', 'Sedang memvalidasi email Anda');
      const db = getFirestoreClient();
      
      // Validasi Manual: Pastikan db benar-benar instance Firestore
      if (!db || typeof db !== 'object' || (db as any).type !== 'firestore') {
        throw new Error("Koneksi Database tidak valid. Pastikan file .env.local sudah berisi API Key yang benar dari Firebase Console.");
      }

      const q = query(collection(db, 'users'), where('email', '==', normalizedEmail), limit(1));
      const snap = await getDocs(q);

      if (snap.empty) {
        throw new Error('Email tidak terdaftar. Silakan hubungi admin.');
      }

      const userDoc = snap.docs[0];
      const userData = userDoc.data();

      onLogin({
        uid: userDoc.id,
        name: userData.name || 'Peserta',
        email: normalizedEmail,
      });
    } catch (err: any) {
      console.error(err);
      showSwalError('Gagal Masuk', err.message);
    } finally {
      stopLoading();
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 p-8 lg:p-12">
        <div className="flex items-center gap-3 mb-8 justify-center">
          <div className="w-12 h-12 rounded-xl bg-blue-700 flex items-center justify-center">
            <GraduationCap className="w-7 h-7 text-white" strokeWidth={2.5} />
          </div>
          <div className="text-left">
            <p className="text-lg font-bold text-slate-900 leading-none">TO Kopdes</p>
            <p className="text-[10px] font-bold text-red-600 uppercase tracking-widest mt-1">Manual Access</p>
          </div>
        </div>

        <h2 className="text-2xl font-bold text-slate-900 text-center mb-2">Masuk ke Akun</h2>
        <p className="text-slate-500 text-center text-sm mb-8">Masukkan email yang sudah didaftarkan oleh Admin.</p>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="text-sm font-semibold text-slate-700 mb-1.5 block">Email Terdaftar</label>
            <div className="relative">
              <Mail className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="contoh@gmail.com"
                className="w-full pl-12 pr-4 py-3.5 rounded-2xl border border-slate-200 bg-slate-50/50 focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100 transition text-sm font-medium"
                required
              />
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 p-4 rounded-2xl bg-red-50 border border-red-100 text-red-700">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <p className="text-sm font-medium">{error}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 rounded-2xl bg-blue-700 text-white font-bold text-sm hover:bg-blue-800 transition-all shadow-lg shadow-blue-700/20 disabled:opacity-70 flex items-center justify-center gap-2"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                Masuk Sekarang
                <ArrowUpRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-100"></div>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Atau</span>
          <div className="h-px flex-1 bg-slate-100"></div>
        </div>

        <button
          onClick={handleGoogleLogin}
          disabled={loading}
          className="mt-6 w-full py-3.5 rounded-2xl border-2 border-slate-100 bg-white text-slate-700 font-bold text-sm hover:bg-slate-50 transition-all flex items-center justify-center gap-3 disabled:opacity-70"
        >
          <img src="https://www.google.com/favicon.ico" className="w-5 h-5" alt="Google" />
          Lanjutkan dengan Google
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