'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { 
  BarChart3, 
  CheckCircle2, 
  Gem, 
  LayoutDashboard,
  Package,
  Trophy
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import AppShell from '@/components/layout/AppShell';
import PageHeader from '@/components/ui/PageHeader';
import { getAuthClient, getFirestoreClient } from '@/lib/firebase/firebaseClient';
import { getSessionUser } from '@/lib/auth/sessionClient';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, getDocs, doc, onSnapshot } from 'firebase/firestore';

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [activeTryoutsCount, setActiveTryoutsCount] = useState(0);
  const [sessions, setSessions] = useState<any[]>([]);

  useEffect(() => {
    const auth = getAuthClient();
    const db = getFirestoreClient();
    if (!db) return;

    let unsubProfile: (() => void) | null = null;
    let unsubActive: (() => void) | null = null;

    const setupListeners = (uid: string) => {
      // 1. Real-time listener untuk profil user (termasuk tryoutQuota)
      unsubProfile = onSnapshot(doc(db, 'users', uid), (snap) => {
        if (snap.exists()) {
          setUserProfile({ id: snap.id, ...snap.data() });
        }
        setLoading(false);
      }, (err) => {
        console.error('Profile listener error:', err);
        setLoading(false);
      });

      // 2. Real-time listener untuk jumlah tryout aktif
      unsubActive = onSnapshot(collection(db, 'users', uid, 'activeTryouts'), (snap) => {
        setActiveTryoutsCount(snap.size);
      });

      // 3. One-time fetch untuk sesi tryout (tidak perlu real-time)
      getDocs(collection(db, 'users', uid, 'tryoutSessions')).then((sessionsSnap) => {
        const sessionData = sessionsSnap.docs
          .map(d => ({ ...d.data(), date: (d.data() as any).finishedAt?.toDate().toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }) || '' }))
          .sort((a: any, b: any) => (a.finishedAt?.seconds || 0) - (b.finishedAt?.seconds || 0));
        setSessions(sessionData);
      }).catch(console.error);
    };

    if (auth) {
      const unsubscribe = onAuthStateChanged(auth, (user) => {
        if (user) setupListeners(user.uid);
        else {
          const localUser = getSessionUser();
          if (localUser) setupListeners(localUser.uid);
          else setLoading(false);
        }
      });
      return () => {
        unsubscribe();
        unsubProfile?.();
        unsubActive?.();
      };
    } else {
      const localUser = getSessionUser();
      if (localUser) setupListeners(localUser.uid);
      else setLoading(false);
      return () => {
        unsubProfile?.();
        unsubActive?.();
      };
    }
  }, []);

  const chartData = sessions.map(s => ({
    name: s.date,
    'Skor': s.totalScore,
  }));

  const averageScore = sessions.length > 0 
    ? Math.round(sessions.reduce((acc, s) => acc + s.totalScore, 0) / sessions.length) 
    : 0;

  return (
    <AppShell>
      <div className="p-10 max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <PageHeader
            eyebrow="Dashboard"
            title={`Halo, ${userProfile?.name || 'Peserta'}`}
            subtitle="Pantau statistik pengerjaan tryout kamu di sini."
          />
          
          <div className="flex bg-slate-100 p-1 rounded-2xl border border-slate-200">
            <div className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold bg-white text-blue-700 shadow-sm">
              <LayoutDashboard className="w-4 h-4" /> Progres
            </div>
            <Link
              href="/dashboard/tryout-saya"
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold text-slate-500 hover:text-slate-700 transition-all"
            >
              <Package className="w-4 h-4" /> Tryout Saya
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="py-20 text-center text-slate-500">Memuat data progres...</div>
        ) : (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <div className="flex items-center gap-2 text-slate-500 text-[10px] font-bold uppercase tracking-widest mb-2">
                  <BarChart3 className="w-4 h-4 text-blue-600" /> Rata-rata Skor
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-bold text-slate-900">{averageScore}</span>
                  <span className="text-sm text-slate-400">pts</span>
                </div>
              </div>
              
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <div className="flex items-center gap-2 text-slate-500 text-[10px] font-bold uppercase tracking-widest mb-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" /> TO Selesai
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-bold text-slate-900">{sessions.length}</span>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <div className="flex items-center gap-2 text-slate-500 text-[10px] font-bold uppercase tracking-widest mb-2">
                  <Trophy className="w-4 h-4 text-amber-500" /> Tryout Aktif
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-bold text-slate-900">{activeTryoutsCount}</span>
                </div>
              </div>

              <div className="bg-gradient-to-br from-blue-700 to-blue-900 rounded-2xl p-5 text-white relative overflow-hidden">
                <div className="absolute -top-4 -right-4 w-20 h-20 bg-white/10 rounded-full" />
                <div className="relative">
                  <div className="flex items-center gap-2 text-blue-100 text-[10px] font-bold uppercase tracking-widest mb-2">
                    <Gem className="w-4 h-4" /> Sisa Kuota
                  </div>
                  <div className="text-3xl font-bold">{userProfile?.tryoutQuota || 0}</div>
                </div>
              </div>
            </div>

            {/* Info Paket Aktif */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 mb-1">Status Berlangganan</h3>
                {userProfile?.tryoutQuota > 0 ? (
                  <p className="text-sm text-slate-500">
                    Status: <span className="font-bold text-emerald-600">Aktif</span>. Kamu memiliki <span className="font-bold text-slate-700">{userProfile?.tryoutQuota} kuota</span> tersisa dari total {userProfile?.totalQuotaEarned || userProfile?.tryoutQuota || 0} kuota yang pernah didapatkan.
                  </p>
                ) : (
                  <p className="text-sm text-slate-500">
                    Status: <span className="font-bold text-slate-400">Tidak Aktif</span>. Kuota kamu kosong. Silakan beli paket langganan baru untuk mengerjakan tryout.
                  </p>
                )}
              </div>
              <Link 
                href="/dashboard/beli-kuota" 
                className={`px-5 py-2.5 font-bold text-sm rounded-xl transition shrink-0 ${
                  userProfile?.tryoutQuota > 0 
                    ? 'bg-slate-100 text-slate-700 hover:bg-slate-200' 
                    : 'bg-blue-700 text-white hover:bg-blue-800 shadow-md shadow-blue-700/20'
                }`}
              >
                {userProfile?.tryoutQuota > 0 ? 'Tambah Kuota' : 'Beli Kuota Sekarang'}
              </Link>
            </div>

            {sessions.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-6">
                <h3 className="text-lg font-bold text-slate-900 mb-6">Grafik Perkembangan</h3>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                      <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }} />
                      <Line type="monotone" dataKey="Skor" stroke="#1d4ed8" strokeWidth={3} dot={{ r: 4 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}