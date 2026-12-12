'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { GraduationCap, Menu, X } from 'lucide-react';
import { useState } from 'react';
import {
  useUser,
  useWorkspace,
  displayName,
  signOutAndResetSession,
  resolveCollegeIdFromName,
} from '@/lib/db';
import { colleges as demoColleges } from '@/lib/data';
import {
  ALL_ROLES,
  ROLE_META,
  getRoleHomeRoute,
  getTopNavLinksForRole,
  type UserRole,
} from '@/lib/roles';
import { clearPreviewRole, useActiveRole } from '@/lib/role-store';

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const { user, ready } = useUser();
  const workspace = useWorkspace();
  const { role, canSwitchPreview, setRole } = useActiveRole();

  const activeCollegeId = resolveCollegeIdFromName(
    workspace.profile.college,
    [...workspace.customColleges, ...demoColleges]
  );
  const navLinks = getTopNavLinksForRole(role, activeCollegeId);
  const authTransitioning = !ready || (signingOut && (Boolean(user) || pathname !== '/'));

  const handleRoleSwitch = (nextRole: UserRole) => {
    setRole(nextRole);
    setMobileMenuOpen(false);
    router.push(getRoleHomeRoute(nextRole));
  };

  const signOut = async () => {
    setSigningOut(true);
    setMobileMenuOpen(false);
    try {
      clearPreviewRole();
      await signOutAndResetSession();
      router.replace('/');
      router.refresh();
    } finally {
      window.setTimeout(() => setSigningOut(false), 500);
    }
  };

  const isActive = (path: string) => {
    if (path.startsWith('/college/')) return pathname.startsWith('/college/');
    if (path === '/dashboard') {
      const studentSubRoutes = [
        '/dashboard',
        '/academics',
        '/placements',
        '/projects',
        '/clubs',
        '/learn-and-earn',
        '/marketplace',
        '/services',
        '/profile',
        ...(role === 'student' ? ['/voice', '/forms', '/documents', '/notifications'] : []),
        ...(role === 'prospective' ? ['/notifications'] : []),
      ];
      return studentSubRoutes.some((p) => pathname.startsWith(p));
    }
    return pathname.startsWith(path);
  };

  return (
    <header className="bg-white/95 backdrop-blur border-b border-slate-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-6 h-16">
          {/* Zone 1: Brand wordmark */}
          <Link href="/" className="flex items-center gap-2 whitespace-nowrap shrink-0 group">
            <GraduationCap className="h-7 w-7 text-blue-600 transition-transform group-hover:scale-105" />
            <span className="font-bold text-lg tracking-tight text-slate-900">SmartNexus</span>
          </Link>

          {/* Zone 2: Clean role-aware single-line text nav links */}
          <nav className="hidden lg:flex items-center gap-6" aria-label="Primary">
            {navLinks.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={`${role}-${link.name}`}
                  href={link.href}
                  className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    active
                      ? 'border-blue-600 text-slate-900'
                      : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Role context + Sign in / Sign out */}
          <div className="hidden lg:flex items-center gap-2.5 shrink-0 min-w-[200px] justify-end">
            {authTransitioning ? (
              <div
                aria-busy="true"
                aria-label="Updating session"
                className="flex items-center gap-2"
              >
                <span className="h-8 w-24 rounded-lg bg-slate-100 animate-pulse" />
                <span className="h-8 w-24 rounded-lg bg-slate-200 animate-pulse" />
              </div>
            ) : (
              <>
                {canSwitchPreview ? (
                  <select
                    aria-label="Switch active role view"
                    value={role}
                    onChange={(e) => handleRoleSwitch(e.target.value as UserRole)}
                    className="text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg px-2.5 py-2 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {ALL_ROLES.map((r) => (
                      <option key={r} value={r}>
                        Role: {ROLE_META[r].shortLabel}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 border border-slate-200 whitespace-nowrap">
                    {ROLE_META[role].shortLabel}
                  </span>
                )}

                {user ? (
                  <button
                    type="button"
                    onClick={signOut}
                    title={user.email ?? ''}
                    className="cursor-pointer px-3.5 py-2 text-sm font-medium rounded-lg text-white bg-slate-900 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                  >
                    Sign out ({displayName(user)})
                  </button>
                ) : (
                  <Link
                    href="/login"
                    className="px-4 py-2 text-sm font-medium rounded-lg text-white bg-blue-600 hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
                  >
                    Sign in
                  </Link>
                )}
              </>
            )}
          </div>

          <div className="flex items-center lg:hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              className="inline-flex items-center justify-center p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="lg:hidden bg-white border-b border-slate-200 px-4 py-3 space-y-2">
          {canSwitchPreview && (
            <div className="pb-2 border-b border-slate-100">
              <label htmlFor="mobile-role-select" className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Active Role View
              </label>
              <select
                id="mobile-role-select"
                value={role}
                onChange={(e) => handleRoleSwitch(e.target.value as UserRole)}
                className="w-full text-sm font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
              >
                {ALL_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_META[r].label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-1">
            {navLinks.map((link) => (
              <Link
                key={`${role}-${link.name}`}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive(link.href)
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {link.name}
              </Link>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-100">
            {user ? (
              <button
                type="button"
                onClick={signOut}
                className="w-full px-4 py-2.5 rounded-lg text-sm font-medium text-white bg-slate-900 hover:bg-slate-800"
              >
                Sign out ({displayName(user)} · {ROLE_META[role].shortLabel})
              </button>
            ) : (
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="block text-center w-full px-4 py-2.5 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
              >
                Sign in / Switch Portal
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
