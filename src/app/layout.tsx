import type { Metadata, Viewport } from 'next';
import { RestroProvider } from '@/context/RestroContext';
import './globals.css';

export const metadata: Metadata = {
  title: 'RestroSoft — Restaurant POS, KOT & QR Ordering',
  description:
    'Complete restaurant billing, kitchen display (KOT), table QR ordering, inventory, staff, and analytics.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: '/icons/icon-192.png',
    apple: '/icons/icon-192.png',
  },
};

export const viewport: Viewport = {
  themeColor: '#0f1c33',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full" suppressHydrationWarning>
      <body className="min-h-full">
        <RestroProvider>{children}</RestroProvider>
      </body>
    </html>
  );
}
