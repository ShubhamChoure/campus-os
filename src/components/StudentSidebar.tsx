'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  BookOpenCheck,
  Target,
  FileText,
  FolderKanban,
  Users,
  Flag,
  Award,
  ShoppingBag,
  HeartHandshake,
  FileSpreadsheet,
  Bell,
  ShieldCheck,
  UserCircle,
  Settings2,
  BookOpen,
  Compass,
  Calculator,
  Scale,
} from 'lucide-react';
import { filterNotificationsForRole, useCampusOps } from '@/lib/campus-store';
import {
  ALL_ROLES,
  ROLE_META,
  getRoleHomeRoute,
  getSidebarGroupsForRole,
  type NavItemSpec,
  type UserRole,
} from '@/lib/roles';
import { useActiveRole } from '@/lib/role-store';

const ICON_MAP: Record<NavItemSpec['iconKey'], typeof LayoutDashboard> = {
  dashboard: LayoutDashboard,
  academics: BookOpenCheck,
  placements: Target,
  documents: FileText,
  projects: FolderKanban,
  clubs: Users,
  voice: Flag,
  skills: Award,
  marketplace: ShoppingBag,
  services: HeartHandshake,
  forms: FileSpreadsheet,
  notifications: Bell,
  guardian: ShieldCheck,
  profile: UserCircle,
  admin: Settings2,
  discover: Compass,
  cap: Calculator,
  compare: Scale,
};

export default function StudentSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const ops = useCampusOps();
  const { role, canSwitchPreview, setRole } = useActiveRole();

  const unreadCount = filterNotificationsForRole(ops.notifications, role).filter((n) => !n.read).length;
  const navGroups = getSidebarGroupsForRole(role);
  const allLinks = navGroups.flatMap((g) => g.items);
  const meta = ROLE_META[role];

  const handleRoleChange = (nextRole: UserRole) => {
    setRole(nextRole);
    router.push(getRoleHomeRoute(nextRole));
  };

  return (
    <>
      {/* Desktop */}
      <aside className="hidden md:flex w-64 shrink-0 flex-col bg-slate-900 text-slate-300 sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto">
        <div className="px-4 py-3.5 border-b border-slate-800">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-blue-400">
            {meta.portalTitle}
          </div>
          <div className="text-xs text-slate-400 mt-0.5 truncate">{meta.label}</div>
          {canSwitchPreview && (
            <select
              aria-label="Switch portal role"
              value={role}
              onChange={(e) => handleRoleChange(e.target.value as UserRole)}
              className="mt-2.5 w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {ALL_ROLES.map((r) => (
                <option key={r} value={r}>
                  Switch to: {ROLE_META[r].label}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="px-4 py-4 space-y-5 flex-1">
          {navGroups.map((group) => (
            <div key={group.label}>
              <div className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                {group.label}
              </div>
              <nav className="space-y-0.5" aria-label={group.label}>
                {group.items.map(({ name, href, iconKey, badge }) => {
                  const Icon = ICON_MAP[iconKey];
                  const active = pathname.startsWith(href);
                  return (
                    <Link
                      key={href}
                      href={href}
                      className={`flex items-center justify-between gap-2 px-2.5 py-2 text-sm font-medium rounded-lg transition-colors ${
                        active ? 'bg-blue-600 text-white' : 'hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{name}</span>
                      </span>
                      {badge && unreadCount > 0 && (
                        <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-blue-300 shrink-0">
                          {unreadCount}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </nav>
            </div>
          ))}
        </div>

        <div className="px-4 py-3 border-t border-slate-800">
          <a
            href="/SmartNexus-User-Guide-and-Flow-Diagram.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <BookOpen className="h-4 w-4 shrink-0 text-blue-400" />
            <span className="truncate">User Guide &amp; Flow PDF</span>
          </a>
        </div>
      </aside>

      {/* Mobile: horizontal tab strip */}
      <nav className="md:hidden flex gap-1 overflow-x-auto bg-slate-900 px-2 py-2 sticky top-16 z-40">
        {allLinks.map(({ name, href, iconKey }) => {
          const Icon = ICON_MAP[iconKey];
          return (
            <Link
              key={href}
              href={href}
              className={`flex shrink-0 items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                pathname.startsWith(href) ? 'bg-blue-600 text-white' : 'text-slate-300'
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {name}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
