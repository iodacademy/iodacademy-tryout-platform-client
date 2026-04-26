'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { 
  LayoutDashboard,
  Package,
  BookOpen,
  Trophy,
  RotateCcw,
  Eye,
  ShoppingBag,
  AlertCircle
} from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import PageHeader from '@/components/ui/PageHeader';
import { getAuthClient, getFirestoreClient } from '@/lib/firebase/firebaseClient';
import { getSessionUser } from '@/lib/auth/sessionClient';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, doc, getDoc, onSnapshot } from 'firebase/firestore';

interface ActiveTryout {
  id: string;
  name: string;
  categoryName?: string;
  attemptCount: number;
  maxAttempts: number;
  bestScore: number | null;
  bestSessionId: string | null;
}

function getActionConfig(tryout: ActiveTryout) {
  return { label: 'Lihat', href: `/dashboard/tryout-saya/${tryout.id}`, variant: 'primary', icon: Eye };
}

function TryoutActiveCard({ tryout }: { tryout: ActiveTryout }) {
  const action = getActionConfig(tryout);
  const Icon = action.icon;
  const attemptFull = tryout.attemptCount >= tryout.maxAttempts;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 hover:border-blue-300 hover:shadow-lg hover:shadow-blue-900/5 transition-all group">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-4 flex-1 min-w-0">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
            tryout.attemptCount > 0 ? 'bg-emerald-100 text-emerald-600' : 'bg-blue-100 text-blue-600'
          }`}>
            {tryout.attemptCount > 0 ? <Trophy className="w-6 h-6" /> : <BookOpen className="w-6 h-6" />}
          </div>
          <Link href={`/dashboard/tryout-saya/${tryout.id}`} className="flex-1 min-w-0 group-hover:cursor-pointer">
            <p className="text-sm font-bold text-slate-900 truncate group-hover:text-blue-700 transition-colors">{tryout.name}</p>
            <p className="text-xs text-slate-500 mt-0.5">{tryout.categoryName || 'Tryout Mandiri'}</p>
          </Link>
        </div>

        <div className="flex flex-col items-end gap-3 shrink-0">
          {tryout.bestScore !== null && tryout.bestScore !== undefined && (
            <div className="text-right">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Skor Terbaik</p>
              <p className="text-xl font-extrabold text-emerald-600">{tryout.bestScore}</p>
            </div>
          )}
          
          <Link
            href={action.href}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
              action.variant === 'primary'
                ? 'bg-blue-700 text-white hover:bg-blue-800 shadow-md shadow-blue-700/20'
                : action.variant === 'secondary'
                ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {action.label}
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function TryoutSayaPage() {
  const [loading, setLoading] = useState(true);
  const [activeTryouts, setActiveTryouts] = useState<ActiveTryout[]>([]);
  const [userQuota, setUserQuota] = useState<number>(0);

  useEffect(() => {
    const auth = getAuthClient();
    const db = getFirestoreClient();
    if (!db) return;

    let unsubUser: (() => void) | null = null;
    let unsubActive: (() => void) | null = null;

    const setupListeners = (uid: string) => {
      // 1. Real-time listener untuk user profile (kuota)
      unsubUser = onSnapshot(doc(db, 'users', uid), (snap) => {
        if (snap.exists()) {
          setUserQuota(snap.data().tryoutQuota || 0);
        }
      });

      // 2. Real-time listener untuk activeTryouts
      const activeRef = collection(db, 'users', uid, 'activeTryouts');
      unsubActive = onSnapshot(activeRef, async (snap) => {
        try {
          const tryouts = await Promise.all(snap.docs.map(async (d) => {
            const data = d.data();
            const tSnap = await getDoc(doc(db, 'tryouts', data.tryoutId || d.id));
            const tData = tSnap.exists() ? tSnap.data() : {};
            
            return { 
              id: data.tryoutId || d.id,
              name: tData.name || 'Paket Tryout',
              categoryName: tData.categoryName || tData.category || 'Tryout Mandiri',
              attemptCount: data.attemptCount || 0,
              maxAttempts: data.maxAttempts || 3,
              bestScore: data.bestScore ?? null,
              bestSessionId: data.bestSessionId || null,
            } as ActiveTryout;
          }));
          setActiveTryouts(tryouts);
        } catch (err) {
          console.error(err);
        } finally {
          setLoading(false);
        }
      });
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
        unsubUser?.();
        unsubActive?.();
      };
    } else {
      const localUser = getSessionUser();
      if (localUser) setupListeners(localUser.uid);
      else setLoading(false);
      return () => {
        unsubUser?.();
        unsubActive?.();
      };
    }
  }, []);

  return (
    <AppShell>
      <div className="p-6 md:p-10 max-w-4xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <PageHeader
            eyebrow="Dashboard"
            title="Tryout Saya"
            subtitle="Daftar tryout yang sudah kamu buka dan siap dikerjakan."
          />
          
          <div className="flex bg-slate-100 p-1 rounded-2xl border border-slate-200 self-start md:self-auto">
            <Link
              href="/dashboard"
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-slate-500 hover:text-slate-700 transition-all"
            >
              <LayoutDashboard className="w-4 h-4" /> Progres
            </Link>
            <div className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-white text-blue-700 shadow-sm">
              <Package className="w-4 h-4" /> Tryout Saya
            </div>
          </div>
        </div>

        {/* Kuota Banner */}
        <div className="mb-8 bg-gradient-to-br from-blue-700 to-blue-800 rounded-2xl p-5 text-white flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest opacity-80 mb-1">Sisa Kuota Tryout</p>
            <p className="text-3xl font-extrabold">{userQuota} <span className="text-base font-normal opacity-70">kuota</span></p>
          </div>
          <Link 
            href="/dashboard/beli-kuota"
            className="px-5 py-2.5 bg-white text-blue-700 rounded-xl text-sm font-bold hover:bg-blue-50 transition flex items-center gap-2 shrink-0"
          >
            <ShoppingBag className="w-4 h-4" /> Beli Kuota
          </Link>
        </div>

        {loading ? (
          <div className="py-20 text-center text-slate-500">
            <div className="w-10 h-10 border-4 border-blue-700 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            Memuat daftar tryout...
          </div>
        ) : activeTryouts.length > 0 ? (
          <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-lg font-bold text-slate-900">Tryout Aktif</h2>
              <span className="text-sm text-slate-500 font-medium">{activeTryouts.length} tryout</span>
            </div>
            {activeTryouts.map((t) => (
              <TryoutActiveCard key={t.id} tryout={t} />
            ))}
          </div>
        ) : (
          <div className="py-20 text-center bg-white rounded-3xl border border-dashed border-slate-200 animate-in fade-in duration-500">
            <AlertCircle className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-slate-900">Belum Ada Tryout</h3>
            <p className="text-slate-500 text-sm max-w-xs mx-auto mt-2">
              Kamu belum mengaktifkan tryout apapun. Pergi ke Tryout Mandiri untuk menukar kuota.
            </p>
            <Link href="/tryout-mandiri" className="mt-6 inline-flex px-6 py-2.5 bg-blue-700 text-white rounded-xl font-bold text-sm items-center gap-2">
              <BookOpen className="w-4 h-4" /> Lihat Katalog Tryout
            </Link>
          </div>
        )}
      </div>
    </AppShell>
  );
}
