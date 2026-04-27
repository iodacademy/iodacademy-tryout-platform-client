'use client';

import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { getFirestoreClient } from '@/lib/firebase/firebaseClient';
import { doc, getDoc } from 'firebase/firestore';
import DynamicLandingPage from '@/components/landing/DynamicLandingPage';
import { hasClientAuthSession } from '@/lib/auth/sessionClient';

export default function PromoPage({ params }: { params: { slug: string } }) {
  const router = useRouter();
  const { slug } = params;
  
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const fetchLandingPage = async () => {
      try {
        const db = getFirestoreClient();
        if (!db) return;
        const docRef = doc(db, 'landing_pages', slug);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          const data = docSnap.data();
          const isPublished = data.status === 'published' || (!data.status && data.isActive !== false);
          
          if (isPublished) {
            setData(data);
          } else {
            setError(true);
          }
        } else {
          setError(true);
        }
      } catch (err) {
        console.error("Failed to load promo page", err);
        setError(true);
      } finally {
        setLoading(false);
      }
    };

    fetchLandingPage();
  }, [slug]);

  const handleLoginClick = () => {
    if (data?.targetTryoutId) {
      sessionStorage.setItem('targetTryoutId', data.targetTryoutId);
    }
    router.push('/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="w-12 h-12 border-4 border-blue-700 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-6 text-center">
        <h1 className="text-4xl font-black text-slate-800 mb-4">404</h1>
        <p className="text-slate-600 mb-8">Halaman promosi tidak ditemukan atau sudah tidak aktif.</p>
        <button onClick={() => router.push('/')} className="px-6 py-3 bg-blue-600 text-white font-bold rounded-xl shadow-lg">
          Kembali ke Beranda
        </button>
      </div>
    );
  }

  return <DynamicLandingPage data={data} onLoginClick={handleLoginClick} />;
}
