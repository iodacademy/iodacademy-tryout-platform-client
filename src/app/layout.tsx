import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { GoogleTagManager } from '@next/third-parties/google';
import './globals.css';

export const metadata: Metadata = {
  title: 'TryoutIn by Ioda Academy',
  description: 'Platform tryout online untuk pengurus koperasi desa.',
};

interface RootLayoutProps {
  children: ReactNode;
}
import AnnouncementManager from '@/components/ui/AnnouncementManager';

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="id" suppressHydrationWarning>
      <GoogleTagManager gtmId="GTM-NR8V3QTD" />
      <body suppressHydrationWarning>
        {children}
        <AnnouncementManager />
      </body>
    </html>
  );
}