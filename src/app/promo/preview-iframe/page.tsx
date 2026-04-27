'use client';

import { useEffect, useState } from 'react';
import DynamicLandingPage from '@/components/landing/DynamicLandingPage';
import { Loader2 } from 'lucide-react';

export default function PreviewIframePage() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    // Listener for messages from parent window (Admin Panel)
    const handleMessage = (event: MessageEvent) => {
      // In production, you might want to check event.origin here for security
      if (event.data?.type === 'UPDATE_PREVIEW') {
        setData(event.data.data);
      }
    };

    window.addEventListener('message', handleMessage);

    // Tell parent window we are ready to receive data
    if (window.parent) {
       window.parent.postMessage({ type: 'PREVIEW_READY' }, '*');
    }

    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const handleLoginClick = () => {
    alert("Tombol diklik! Ini hanya preview, tidak akan mengalihkan ke halaman login.");
  };

  if (!data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-6 text-center">
        <Loader2 className="animate-spin text-slate-400 w-10 h-10 mb-4" />
        <p className="text-slate-500 font-medium">Memuat Preview...</p>
      </div>
    );
  }

  return <DynamicLandingPage data={data} onLoginClick={handleLoginClick} />;
}
