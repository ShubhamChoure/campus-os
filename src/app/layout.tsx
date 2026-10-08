import type { Metadata } from 'next';
import './globals.css';
import Navbar from '@/components/Navbar';
import CampusAssistant from '@/components/CampusAssistant';

export const metadata: Metadata = {
  title: 'CampusOS — Smart College Discovery & Campus Platform',
  description: 'Discover, Verify, Engage, and Grow your college experience with AI-powered insights.',
};

import { Suspense } from 'react';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-slate-50 min-h-screen flex flex-col antialiased">
        <Suspense fallback={<nav className="h-16 bg-white border-b border-slate-200" />}>
          <Navbar />
        </Suspense>
        <main className="flex-1 flex flex-col">
          {children}
        </main>
        <CampusAssistant />
      </body>
    </html>
  );
}
