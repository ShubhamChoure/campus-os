import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Plus_Jakarta_Sans, DM_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import Navbar from '@/components/Navbar';
import CampusAssistant from '@/components/CampusAssistant';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-jakarta',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
  display: 'swap',
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'SmartNexus — Smart College Discovery & Campus Platform',
  description: 'Discover, Verify, Engage, and Grow your college experience with AI-powered insights.',
  openGraph: {
    title: 'SmartNexus — Smart College Discovery & Campus Platform',
    description: 'Discover, Verify, Engage, and Grow your college experience with AI-powered insights.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${jakarta.variable} ${dmSans.variable} ${jetbrains.variable}`}
    >
      <body className="bg-slate-50 text-slate-900 min-h-screen flex flex-col antialiased font-sans">
        <Suspense fallback={<nav className="h-16 bg-white border-b border-slate-200" />}>
          <Navbar />
        </Suspense>
        <main className="flex-1 flex flex-col pb-24">
          {children}
        </main>
        <CampusAssistant />
      </body>
    </html>
  );
}
