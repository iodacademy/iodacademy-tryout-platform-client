import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Script from 'next/script';
import './globals.css';

export const metadata: Metadata = {
  title: 'TryoutIn by Ioda Academy',
  description: 'Platform tryout online untuk pengurus koperasi desa.',
};

interface RootLayoutProps {
  children: ReactNode;
}

// Tentukan URL Midtrans Snap berdasarkan mode (sandbox / production)
const isProduction = process.env.NEXT_PUBLIC_MIDTRANS_MODE === 'production';
const snapUrl = isProduction
  ? 'https://app.midtrans.com/snap/snap.js'
  : 'https://app.sandbox.midtrans.com/snap/snap.js';
const clientKey = isProduction
  ? process.env.NEXT_PUBLIC_MIDTRANS_PRODUCTION_CLIENT_KEY
  : process.env.NEXT_PUBLIC_MIDTRANS_SANDBOX_CLIENT_KEY;

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body suppressHydrationWarning>
        {children}
        {/* Midtrans Snap.js — URL mengikuti mode (sandbox / production) */}
        <Script
          src={snapUrl}
          data-client-key={clientKey}
          strategy="lazyOnload"
        />
      </body>
    </html>
  );
}