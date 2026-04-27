'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { User, MapPin, Building2, Save, Loader2, ShieldCheck, CalendarDays, Gem, Receipt, ChevronRight } from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import PageHeader from '@/components/ui/PageHeader';
import { getAuthClient, getFirestoreClient } from '@/lib/firebase/firebaseClient';
import { getSessionUser } from '@/lib/auth/sessionClient';
import { updateUserProfile } from '@/lib/firebase/userService';
import Swal from 'sweetalert2';

const PROVINSI_INDONESIA = [
  'Aceh', 'Sumatera Utara', 'Sumatera Barat', 'Riau', 'Kepulauan Riau',
  'Jambi', 'Sumatera Selatan', 'Kepulauan Bangka Belitung', 'Bengkulu', 'Lampung',
  'DKI Jakarta', 'Jawa Barat', 'Banten', 'Jawa Tengah', 'DI Yogyakarta',
  'Jawa Timur', 'Bali', 'Nusa Tenggara Barat', 'Nusa Tenggara Timur',
  'Kalimantan Barat', 'Kalimantan Tengah', 'Kalimantan Selatan',
  'Kalimantan Timur', 'Kalimantan Utara',
  'Sulawesi Utara', 'Gorontalo', 'Sulawesi Tengah', 'Sulawesi Barat',
  'Sulawesi Selatan', 'Sulawesi Tenggara',
  'Maluku', 'Maluku Utara', 'Papua Barat', 'Papua Barat Daya',
  'Papua', 'Papua Tengah', 'Papua Pegunungan', 'Papua Selatan',
];

export default function ProfilPage() {
  const router = useRouter();
  const [uid, setUid] = useState<string | null>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '',
    city: '',
    province: '',
    institution: '',
  });

  useEffect(() => {
    const auth = getAuthClient();
    const db = getFirestoreClient();
    if (!db) return;

    const setupListener = (currentUid: string) => {
      setUid(currentUid);
      const unsubscribe = onSnapshot(doc(db, 'users', currentUid), (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setProfile(data);
          setForm({
            name: data.name || '',
            city: data.city || '',
            province: data.province || '',
            institution: data.institution || '',
          });
        }
        setLoading(false);
      });
      return unsubscribe;
    };

    let unsubscribe: (() => void) | null = null;

    if (auth) {
      const unsubAuth = onAuthStateChanged(auth, (user) => {
        if (user?.uid) {
          unsubscribe = setupListener(user.uid);
        } else {
          const localUser = getSessionUser();
          if (localUser?.uid) {
            unsubscribe = setupListener(localUser.uid);
          } else {
            router.push('/login');
          }
        }
      });
      return () => { unsubAuth(); unsubscribe?.(); };
    } else {
      const localUser = getSessionUser();
      if (localUser?.uid) {
        unsubscribe = setupListener(localUser.uid);
      } else {
        router.push('/login');
      }
      return () => unsubscribe?.();
    }
  }, [router]);

  const handleSave = async () => {
    if (!uid) return;
    if (!form.name.trim()) {
      Swal.fire({ title: 'Nama wajib diisi', icon: 'warning', confirmButtonColor: '#1d4ed8' });
      return;
    }
    try {
      setSaving(true);
      await updateUserProfile(uid, {
        name: form.name.trim(),
        city: form.city,
        province: form.province,
        institution: form.institution,
      });
      Swal.fire({
        title: 'Profil disimpan!',
        text: 'Data profil kamu berhasil diperbarui.',
        icon: 'success',
        timer: 2000,
        showConfirmButton: false,
      });
    } catch (err: any) {
      Swal.fire('Gagal', err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const formatDate = (ts: any) => {
    if (!ts) return '-';
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  const initials = (name: string) =>
    name?.split(' ').slice(0, 2).map((w: string) => w[0]).join('').toUpperCase() || '?';

  if (loading) {
    return (
      <AppShell>
        <div className="flex flex-col items-center justify-center py-24 text-slate-400">
          <Loader2 className="w-10 h-10 animate-spin mb-4 text-blue-600" />
          <p className="font-medium">Memuat profil...</p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="p-6 md:p-10 max-w-6xl mx-auto">
        <PageHeader
          eyebrow="Akun Saya"
          title="Profil Siswa"
          subtitle="Kelola informasi pribadi dan data belajar kamu."
        />

        {/* Avatar & Info Singkat */}
        <div className="mt-8 flex items-center gap-5 p-6 bg-gradient-to-r from-blue-700 to-blue-800 rounded-2xl text-white">
          <div className="w-16 h-16 rounded-2xl shrink-0 overflow-hidden bg-white/20 flex items-center justify-center">
            {profile?.photoURL ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profile.photoURL} alt="Foto Profil" className="w-full h-full object-cover" />
            ) : (
              <span className="text-2xl font-black">{initials(profile?.name || '')}</span>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-lg font-bold truncate">{profile?.name || 'Nama belum diisi'}</p>
            <p className="text-sm text-blue-200 truncate">{profile?.email}</p>
          </div>
          <div className="text-right shrink-0">
            <p className="text-[10px] font-bold uppercase tracking-widest text-blue-300">Diamond</p>
            <p className="text-xl font-bold">{profile?.tryoutQuota ?? 0}</p>
          </div>
        </div>

        {/* Form Edit Profil */}
        <div className="mt-6 bg-white rounded-2xl border border-slate-200 p-6">
          <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wider mb-5 flex items-center gap-2">
            <User className="w-4 h-4" /> Data Pribadi
          </h2>

          <div className="space-y-4">
            {/* Nama — sekarang bisa diedit */}
            <div>
              <label className="block text-sm font-semibold text-slate-600 mb-1.5">Nama Lengkap</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Tulis nama lengkap kamu"
                className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-blue-500 focus:outline-none text-sm text-slate-800 transition"
              />
              <p className="text-xs text-slate-400 mt-1.5">Nama ini akan tampil di sertifikat dan leaderboard.</p>
            </div>

            {/* Kota */}
            <div>
              <label className="block text-sm font-semibold text-slate-600 mb-1.5">
                <MapPin className="w-3.5 h-3.5 inline mr-1" /> Kota / Kabupaten
              </label>
              <input
                type="text"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="Contoh: Bandung, Sidoarjo, Makassar"
                className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-blue-500 focus:outline-none text-sm text-slate-800 transition"
              />
            </div>

            {/* Provinsi */}
            <div>
              <label className="block text-sm font-semibold text-slate-600 mb-1.5">
                <MapPin className="w-3.5 h-3.5 inline mr-1" /> Provinsi
              </label>
              <select
                value={form.province}
                onChange={(e) => setForm({ ...form, province: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-blue-500 focus:outline-none text-sm text-slate-800 bg-white transition"
              >
                <option value="">-- Pilih Provinsi --</option>
                {PROVINSI_INDONESIA.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>

            {/* Institusi */}
            <div>
              <label className="block text-sm font-semibold text-slate-600 mb-1.5">
                <Building2 className="w-3.5 h-3.5 inline mr-1" /> Institusi
              </label>
              <input
                type="text"
                value={form.institution}
                onChange={(e) => setForm({ ...form, institution: e.target.value })}
                placeholder="Contoh: SMAN 1 Jakarta"
                className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-blue-500 focus:outline-none text-sm text-slate-800 transition"
              />
            </div>

            {/* Tombol Simpan */}
            <button
              onClick={handleSave}
              disabled={saving}
              className="w-full py-3.5 rounded-xl bg-blue-700 text-white font-bold text-sm flex items-center justify-center gap-2 hover:bg-blue-800 transition disabled:opacity-60 shadow-lg shadow-blue-700/20 mt-2"
            >
              {saving
                ? <><Loader2 className="w-4 h-4 animate-spin" /> Menyimpan...</>
                : <><Save className="w-4 h-4" /> Simpan Perubahan</>
              }
            </button>
          </div>
        </div>

        {/* Info Akun (read-only) */}
        <div className="mt-4 bg-white rounded-2xl border border-slate-200 p-6">
          <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wider mb-4 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4" /> Informasi Akun
          </h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between py-2.5 border-b border-slate-100 last:border-0">
              <span className="text-sm text-slate-500">Email Terdaftar</span>
              <span className="text-sm font-semibold text-slate-800">{profile?.email}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-slate-100">
              <span className="text-sm text-slate-500 flex items-center gap-1.5"><Gem className="w-3.5 h-3.5 text-blue-500" />Diamond Tersisa</span>
              <span className="text-sm font-bold text-blue-700">{profile?.tryoutQuota ?? 0} 💎</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-slate-100">
              <span className="text-sm text-slate-500">Total Diamond Diterima</span>
              <span className="text-sm font-semibold text-slate-800">{profile?.totalQuotaEarned ?? 0} 💎</span>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span className="text-sm text-slate-500 flex items-center gap-1.5"><CalendarDays className="w-3.5 h-3.5" />Bergabung Sejak</span>
              <span className="text-sm font-semibold text-slate-800">{formatDate(profile?.createdAt)}</span>
            </div>
          </div>
        </div>
        {/* Link ke Riwayat Pembelian */}
        <div 
          onClick={() => router.push('/dashboard/riwayat-transaksi')}
          className="mt-4 bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between hover:border-blue-300 hover:shadow-md transition cursor-pointer group"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition">
              <Receipt className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-[15px] font-bold text-slate-800 group-hover:text-blue-700 transition">Riwayat Pembelian</h2>
              <p className="text-xs text-slate-500 mt-0.5">Lihat semua transaksi dan status pembelian paket kamu</p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-blue-600 transition" />
        </div>
      </div>
    </AppShell>
  );
}
