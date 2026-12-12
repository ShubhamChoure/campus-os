'use client';

import { useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ShieldAlert, ArrowRight, RefreshCw } from 'lucide-react';
import { ROLE_META, checkRouteAccess, getRoleHomeRoute } from '@/lib/roles';
import { useActiveRole } from '@/lib/role-store';

const subscribeNoop = () => () => {};

export default function RoleGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isClient = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const { role, ready, canSwitchPreview, setRole } = useActiveRole();
  const access = checkRouteAccess(role, pathname);

  if (!isClient || !ready) {
    return (
      <div className="flex-1 flex items-center justify-center px-4 py-16" aria-busy="true">
        <div className="w-full max-w-md space-y-3 animate-pulse">
          <div className="h-5 w-40 bg-slate-200 rounded mx-auto" />
          <div className="h-3 w-64 bg-slate-100 rounded mx-auto" />
        </div>
      </div>
    );
  }

  if (access.allowed) {
    return <>{children}</>;
  }

  const currentMeta = ROLE_META[role];
  const primaryAllowedRole = access.allowedRoles[0] ?? 'student';
  const primaryAllowedMeta = ROLE_META[primaryAllowedRole];

  return (
    <div className="flex-1 flex items-center justify-center px-4 py-16 sm:px-6">
      <div className="max-w-lg w-full bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-xs space-y-5">
        <div className="w-12 h-12 mx-auto rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
          <ShieldAlert className="w-6 h-6" />
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">
            Role-Restricted Workspace
          </p>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">{access.sectionTitle}</h1>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed">
            You are currently viewing SmartNexus as{' '}
            <span className="font-semibold text-slate-900">{currentMeta.label}</span>. This
            workspace is reserved for{' '}
            <span className="font-semibold text-slate-900">
              {access.allowedRoles.map((r) => ROLE_META[r].label).join(' or ')}
            </span>
            .
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link
            href={getRoleHomeRoute(role)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors"
          >
            Back to {currentMeta.portalTitle}
            <ArrowRight className="w-4 h-4" />
          </Link>

          {canSwitchPreview ? (
            <button
              type="button"
              onClick={() => setRole(primaryAllowedRole)}
              className="w-full sm:w-auto cursor-pointer inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Preview as {primaryAllowedMeta.shortLabel}
            </button>
          ) : (
            <Link
              href="/login"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors"
            >
              Sign in with another account
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
