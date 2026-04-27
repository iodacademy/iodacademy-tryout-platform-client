'use client';

/**
 * Dynamically loads the correct Midtrans Snap.js based on the mode (sandbox/production).
 * This avoids the build-time NEXT_PUBLIC_* env variable issue where the script URL
 * gets hardcoded during `npm run build` and doesn't reflect runtime env changes.
 */

let loadedMode: string | null = null;

export function loadMidtransSnap(mode: 'sandbox' | 'production', clientKey: string): Promise<void> {
  return new Promise((resolve, reject) => {
    // Already loaded for this mode
    if (loadedMode === mode && (window as any).snap) {
      resolve();
      return;
    }

    // Remove any previously loaded Midtrans script
    const existingScript = document.getElementById('midtrans-snap-js');
    if (existingScript) {
      existingScript.remove();
      delete (window as any).snap;
    }

    const isProduction = mode === 'production';
    const snapUrl = isProduction
      ? 'https://app.midtrans.com/snap/snap.js'
      : 'https://app.sandbox.midtrans.com/snap/snap.js';

    const script = document.createElement('script');
    script.id = 'midtrans-snap-js';
    script.src = snapUrl;
    script.setAttribute('data-client-key', clientKey);
    script.onload = () => {
      loadedMode = mode;
      resolve();
    };
    script.onerror = () => {
      reject(new Error(`Gagal memuat Midtrans Snap.js (${mode})`));
    };

    document.body.appendChild(script);
  });
}
