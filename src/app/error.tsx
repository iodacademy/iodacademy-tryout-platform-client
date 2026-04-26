'use client';

import { useEffect } from 'react';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
      <h2 className="text-2xl font-bold text-slate-900 mb-4">Terjadi Kesalahan Sistem</h2>
      <p className="text-slate-600 mb-8 max-w-md">
        Mohon maaf, terjadi kesalahan saat memuat halaman. Silakan coba segarkan halaman atau hubungi admin.
      </p>
      <button
        onClick={() => reset()}
        className="px-6 py-3 bg-blue-700 text-white rounded-xl font-bold hover:bg-blue-800 transition"
      >
        Coba Lagi
      </button>
    </div>
  );
}
