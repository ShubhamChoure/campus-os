'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Users, Flag, Award, UserCircle } from 'lucide-react';

const links = [
  { name: 'Overview', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Clubs', href: '/clubs', icon: Users },
  { name: 'Campus Voice', href: '/voice', icon: Flag },
  { name: 'Learn & Earn', href: '/learn-and-earn', icon: Award },
  { name: 'Profile', href: '/profile', icon: UserCircle },
];

export default function StudentSidebar() {
  const pathname = usePathname();

  return (
    <>
      {/* Desktop */}
      <aside className="hidden md:flex w-60 shrink-0 flex-col bg-slate-900 text-slate-300 sticky top-16 h-[calc(100vh-4rem)]">
        <div className="px-6 py-5 text-xs font-semibold uppercase tracking-wider text-slate-500">Student Portal</div>
        <nav className="flex-1 px-3 space-y-1">
          {links.map(({ name, href, icon: Icon }) => {
            const active = pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                  active ? 'bg-blue-600 text-white' : 'hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="h-5 w-5" /> {name}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Mobile: horizontal tab strip */}
      <nav className="md:hidden flex gap-1 overflow-x-auto bg-slate-900 px-2 py-2 sticky top-16 z-40">
        {links.map(({ name, href, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={`flex shrink-0 items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md ${
              pathname.startsWith(href) ? 'bg-blue-600 text-white' : 'text-slate-300'
            }`}
          >
            <Icon className="h-4 w-4" /> {name}
          </Link>
        ))}
      </nav>
    </>
  );
}
