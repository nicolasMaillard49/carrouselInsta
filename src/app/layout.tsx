import type { Metadata } from 'next';
import { DM_Sans, Cormorant_Garamond, JetBrains_Mono } from 'next/font/google';
import { Sidebar } from '@/components/sidebar';
import { NotificationProvider } from '@/components/notification-center';
import './globals.css';

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  variable: '--font-display',
  weight: ['400', '700'],
  style: ['normal', 'italic'],
  display: 'swap',
});

const mono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  weight: ['400'],
  display: 'swap',
  preload: false,
});

export const metadata: Metadata = {
  title: 'Carousels Insta — NMF Agence',
  description: "Dashboard éditorial Instagram NMF Agence — 12 semaines, 36 posts, 17 carousels.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${dmSans.variable} ${cormorant.variable} ${mono.variable}`} suppressHydrationWarning>
      <body className="antialiased min-h-screen" suppressHydrationWarning>
        <NotificationProvider>
          <div className="flex min-h-screen">
            <Sidebar />
            <main className="flex-1 transition-[margin] duration-200" style={{ marginLeft: 'var(--sidebar-w, 0px)' }}>
              {children}
            </main>
          </div>
        </NotificationProvider>
      </body>
    </html>
  );
}
