export type UserRole =
  | 'prospective'
  | 'student'
  | 'guardian'
  | 'college_admin'
  | 'super_admin';

export interface RoleMeta {
  id: UserRole;
  label: string;
  shortLabel: string;
  tagline: string;
  description: string;
  homeRoute: string;
  portalTitle: string;
  accentBg: string;
  accentText: string;
  accentBorder: string;
}

export const ALL_ROLES: UserRole[] = [
  'prospective',
  'student',
  'guardian',
  'college_admin',
  'super_admin',
];

export const ROLE_META: Record<UserRole, RoleMeta> = {
  prospective: {
    id: 'prospective',
    label: 'Prospective Student',
    shortLabel: 'Aspirant',
    tagline: 'MHT-CET admissions, CAP predictor & college ROI',
    description:
      'Match your CET percentile with AI, build and export your CAP Option Form, compare campuses side-by-side, and verify placement claims.',
    homeRoute: '/discover',
    portalTitle: 'Admissions Explorer',
    accentBg: 'bg-blue-50',
    accentText: 'text-blue-700',
    accentBorder: 'border-blue-200',
  },
  student: {
    id: 'student',
    label: 'Current Student',
    shortLabel: 'Student',
    tagline: 'Academics, Smart QR attendance, placements & campus life',
    description:
      'Track SPPU SGPA/CGPA, 75% attendance guard, placement drives, verified certificates, No-Dues, fees, capstone, clubs, and your Skill Passport.',
    homeRoute: '/dashboard',
    portalTitle: 'Student Portal',
    accentBg: 'bg-emerald-50',
    accentText: 'text-emerald-700',
    accentBorder: 'border-emerald-200',
  },
  guardian: {
    id: 'guardian',
    label: 'Parent / Guardian',
    shortLabel: 'Guardian',
    tagline: 'Live CGPA, 75% attendance alerts, fees & mentor booking',
    description:
      'Monitor your ward’s real-time academic progress, attendance compliance alerts, tuition/scholarship balance, and schedule faculty mentor meetings.',
    homeRoute: '/guardian',
    portalTitle: 'Guardian Portal',
    accentBg: 'bg-amber-50',
    accentText: 'text-amber-700',
    accentBorder: 'border-amber-200',
  },
  college_admin: {
    id: 'college_admin',
    label: 'Faculty / College Admin',
    shortLabel: 'College Admin',
    tagline: 'Approvals, dynamic forms, circulars & dept analytics',
    description:
      'Process student workflow approvals, publish custom campus forms, triage Campus Voice tickets, broadcast circulars, and export department CSV audits.',
    homeRoute: '/admin',
    portalTitle: 'College Administration',
    accentBg: 'bg-violet-50',
    accentText: 'text-violet-700',
    accentBorder: 'border-violet-200',
  },
  super_admin: {
    id: 'super_admin',
    label: 'Super Admin',
    shortLabel: 'Super Admin',
    tagline: 'Multi-campus governance, feature flags & audit logs',
    description:
      'Verify onboarded Maharashtra engineering institutions, toggle platform-wide feature flags, inspect compliance audit trails, and export governance snapshots.',
    homeRoute: '/admin',
    portalTitle: 'Platform Governance',
    accentBg: 'bg-slate-100',
    accentText: 'text-slate-900',
    accentBorder: 'border-slate-300',
  },
};

export function isValidRole(value: unknown): value is UserRole {
  return typeof value === 'string' && ALL_ROLES.includes(value as UserRole);
}

export function normalizeRole(value: unknown, fallback: UserRole = 'student'): UserRole {
  if (isValidRole(value)) return value;
  if (value === 'admin' || value === 'faculty') return 'college_admin';
  if (value === 'parent') return 'guardian';
  return fallback;
}

export function getRoleHomeRoute(role: UserRole): string {
  return ROLE_META[role].homeRoute;
}

export interface NavItemSpec {
  name: string;
  href: string;
  iconKey:
    | 'dashboard'
    | 'academics'
    | 'placements'
    | 'documents'
    | 'projects'
    | 'clubs'
    | 'voice'
    | 'skills'
    | 'marketplace'
    | 'services'
    | 'forms'
    | 'notifications'
    | 'guardian'
    | 'profile'
    | 'admin'
    | 'discover'
    | 'cap'
    | 'compare';
  badge?: boolean;
}

export interface NavGroupSpec {
  label: string;
  items: NavItemSpec[];
}

export function getSidebarGroupsForRole(role: UserRole): NavGroupSpec[] {
  switch (role) {
    case 'prospective':
      return [
        {
          label: 'Admissions Toolkit',
          items: [
            { name: 'AI College Matcher', href: '/discover', iconKey: 'discover' },
            { name: 'CAP Option Builder', href: '/cap-predictor', iconKey: 'cap' },
            { name: 'Compare Colleges', href: '/compare', iconKey: 'compare' },
          ],
        },
        {
          label: 'Saved Workspace',
          items: [
            { name: 'My Shortlist & Events', href: '/dashboard', iconKey: 'dashboard' },
            { name: 'Admission Alerts', href: '/notifications', iconKey: 'notifications', badge: true },
            { name: 'My Profile', href: '/profile', iconKey: 'profile' },
          ],
        },
      ];
    case 'student':
      return [
        {
          label: 'Academics & Career',
          items: [
            { name: 'Overview', href: '/dashboard', iconKey: 'dashboard' },
            { name: 'Academics & QR', href: '/academics', iconKey: 'academics' },
            { name: 'Placements', href: '/placements', iconKey: 'placements' },
            { name: 'Docs, Dues & Fees', href: '/documents', iconKey: 'documents' },
            { name: 'Capstone & Internships', href: '/projects', iconKey: 'projects' },
          ],
        },
        {
          label: 'Campus Life',
          items: [
            { name: 'Clubs & Events', href: '/clubs', iconKey: 'clubs' },
            { name: 'Campus Voice', href: '/voice', iconKey: 'voice' },
            { name: 'Learn & Earn', href: '/learn-and-earn', iconKey: 'skills' },
            { name: 'Marketplace & Teams', href: '/marketplace', iconKey: 'marketplace' },
            { name: 'Services & Welfare', href: '/services', iconKey: 'services' },
          ],
        },
        {
          label: 'Requests & Identity',
          items: [
            { name: 'Forms & Requests', href: '/forms', iconKey: 'forms' },
            { name: 'Notifications', href: '/notifications', iconKey: 'notifications', badge: true },
            { name: 'Skill Passport', href: '/profile', iconKey: 'profile' },
          ],
        },
      ];
    case 'guardian':
      return [
        {
          label: 'Guardian Portal',
          items: [
            { name: 'Ward Progress & Fees', href: '/guardian', iconKey: 'guardian' },
            { name: 'Circulars & Alerts', href: '/notifications', iconKey: 'notifications', badge: true },
            { name: 'Documents & Fees', href: '/documents', iconKey: 'documents' },
          ],
        },
        {
          label: 'Campus Reference',
          items: [
            { name: 'Explore Colleges', href: '/discover', iconKey: 'discover' },
            { name: 'Compare Campuses', href: '/compare', iconKey: 'compare' },
          ],
        },
      ];
    case 'college_admin':
      return [
        {
          label: 'College Administration',
          items: [
            { name: 'Admin Console & Queue', href: '/admin', iconKey: 'admin' },
            { name: 'Form Builder & Approvals', href: '/forms', iconKey: 'forms' },
            { name: 'Broadcast Circulars', href: '/notifications', iconKey: 'notifications', badge: true },
            { name: 'Campus Voice Triage', href: '/voice', iconKey: 'voice' },
          ],
        },
        {
          label: 'Institutional Operations',
          items: [
            { name: 'Overview Dashboard', href: '/dashboard', iconKey: 'dashboard' },
            { name: 'Academics & Smart QR', href: '/academics', iconKey: 'academics' },
            { name: 'Docs, Dues & Fees', href: '/documents', iconKey: 'documents' },
            { name: 'Placements Overview', href: '/placements', iconKey: 'placements' },
            { name: 'Capstone & Internships', href: '/projects', iconKey: 'projects' },
            { name: 'Clubs & Events', href: '/clubs', iconKey: 'clubs' },
            { name: 'Learn & Earn', href: '/learn-and-earn', iconKey: 'skills' },
            { name: 'Marketplace & Teams', href: '/marketplace', iconKey: 'marketplace' },
            { name: 'Services & Welfare', href: '/services', iconKey: 'services' },
            { name: 'Guardian Digest View', href: '/guardian', iconKey: 'guardian' },
          ],
        },
      ];
    case 'super_admin':
      return [
        {
          label: 'Platform Governance',
          items: [
            { name: 'Super Admin Console', href: '/admin', iconKey: 'admin' },
            { name: 'Forms & Workflow Engine', href: '/forms', iconKey: 'forms' },
            { name: 'Global Broadcasts', href: '/notifications', iconKey: 'notifications', badge: true },
            { name: 'Campus Voice Audit', href: '/voice', iconKey: 'voice' },
          ],
        },
        {
          label: 'Portal Inspection',
          items: [
            { name: 'Student Overview', href: '/dashboard', iconKey: 'dashboard' },
            { name: 'Academics & Smart QR', href: '/academics', iconKey: 'academics' },
            { name: 'Placements', href: '/placements', iconKey: 'placements' },
            { name: 'Docs & Verifier', href: '/documents', iconKey: 'documents' },
            { name: 'Capstone & Projects', href: '/projects', iconKey: 'projects' },
            { name: 'Clubs & Events', href: '/clubs', iconKey: 'clubs' },
            { name: 'Learn & Earn', href: '/learn-and-earn', iconKey: 'skills' },
            { name: 'Marketplace & Teams', href: '/marketplace', iconKey: 'marketplace' },
            { name: 'Guardian Portal', href: '/guardian', iconKey: 'guardian' },
            { name: 'Services & Smart IoT', href: '/services', iconKey: 'services' },
          ],
        },
      ];
  }
}

export interface TopNavLink {
  name: string;
  href: string;
}

export function getTopNavLinksForRole(role: UserRole, realityCheckCollegeId = 'coep'): TopNavLink[] {
  const realityHref = `/college/${realityCheckCollegeId || 'coep'}/reality-check`;
  switch (role) {
    case 'prospective':
      return [
        { name: 'Explore', href: '/discover' },
        { name: 'CAP Predictor', href: '/cap-predictor' },
        { name: 'Compare', href: '/compare' },
        { name: 'Reality Check', href: realityHref },
        { name: 'My Shortlist', href: '/dashboard' },
      ];
    case 'student':
      return [
        { name: 'Dashboard', href: '/dashboard' },
        { name: 'Explore', href: '/discover' },
        { name: 'CAP Predictor', href: '/cap-predictor' },
        { name: 'Compare', href: '/compare' },
        { name: 'Reality Check', href: realityHref },
      ];
    case 'guardian':
      return [
        { name: 'Guardian Portal', href: '/guardian' },
        { name: 'Alerts & Circulars', href: '/notifications' },
        { name: 'Fees & Docs', href: '/documents' },
        { name: 'Reality Check', href: realityHref },
        { name: 'Explore Colleges', href: '/discover' },
      ];
    case 'college_admin':
      return [
        { name: 'Admin Console', href: '/admin' },
        { name: 'Forms & Approvals', href: '/forms' },
        { name: 'Campus Voice', href: '/voice' },
        { name: 'Broadcasts', href: '/notifications' },
        { name: 'Colleges', href: '/discover' },
      ];
    case 'super_admin':
      return [
        { name: 'Platform Console', href: '/admin' },
        { name: 'Forms & Engine', href: '/forms' },
        { name: 'Campus Voice', href: '/voice' },
        { name: 'Broadcasts', href: '/notifications' },
        { name: 'Explore', href: '/discover' },
      ];
  }
}

/** Route-level RBAC matrix for protected portal routes inside `(student)`. */
const ROUTE_ALLOWED_ROLES: Array<{ prefix: string; roles: UserRole[]; title: string }> = [
  { prefix: '/admin', roles: ['college_admin', 'super_admin'], title: 'Admin & Platform Console' },
  { prefix: '/guardian', roles: ['guardian', 'college_admin', 'super_admin'], title: 'Parent / Guardian Portal' },
  { prefix: '/academics', roles: ['student', 'college_admin', 'super_admin'], title: 'Academics & Smart QR Attendance' },
  { prefix: '/placements', roles: ['student', 'college_admin', 'super_admin'], title: 'Placement & Career Portal' },
  { prefix: '/projects', roles: ['student', 'college_admin', 'super_admin'], title: 'Capstone & Internship Workspace' },
  { prefix: '/documents', roles: ['student', 'guardian', 'college_admin', 'super_admin'], title: 'Certificates, No-Dues & Fees' },
  { prefix: '/clubs', roles: ['student', 'college_admin', 'super_admin'], title: 'Campus Clubs & Societies' },
  { prefix: '/voice', roles: ['student', 'college_admin', 'super_admin'], title: 'Campus Voice & Issue Triage' },
  { prefix: '/learn-and-earn', roles: ['student', 'college_admin', 'super_admin'], title: 'Learn & Earn Opportunities' },
  { prefix: '/marketplace', roles: ['student', 'college_admin', 'super_admin'], title: 'Peer Marketplace & Hackathon Teams' },
  { prefix: '/services', roles: ['student', 'college_admin', 'super_admin'], title: 'Campus Services, Alumni & Safety' },
  { prefix: '/forms', roles: ['student', 'college_admin', 'super_admin'], title: 'Dynamic Forms & Workflow Engine' },
  { prefix: '/notifications', roles: ['prospective', 'student', 'guardian', 'college_admin', 'super_admin'], title: 'Notifications & Circulars' },
  { prefix: '/profile', roles: ['prospective', 'student', 'guardian', 'college_admin', 'super_admin'], title: 'Profile & Digital Identity' },
  { prefix: '/dashboard', roles: ['prospective', 'student', 'college_admin', 'super_admin'], title: 'Student Overview Dashboard' },
];

export function checkRouteAccess(role: UserRole, pathname: string): {
  allowed: boolean;
  allowedRoles: UserRole[];
  sectionTitle: string;
} {
  const match = ROUTE_ALLOWED_ROLES.find((rule) => pathname.startsWith(rule.prefix));
  if (!match) {
    return { allowed: true, allowedRoles: ALL_ROLES, sectionTitle: 'CampusOS' };
  }
  return {
    allowed: match.roles.includes(role),
    allowedRoles: match.roles,
    sectionTitle: match.title,
  };
}

export function canManageAdminApprovals(role: UserRole): boolean {
  return role === 'college_admin' || role === 'super_admin';
}

export const canManageWorkflows = canManageAdminApprovals;

export function canManageSuperAdmin(role: UserRole): boolean {
  return role === 'super_admin';
}

export function canBroadcastCirculars(role: UserRole): boolean {
  return role === 'college_admin' || role === 'super_admin';
}

export function canBuildForms(role: UserRole): boolean {
  return role === 'college_admin' || role === 'super_admin';
}
