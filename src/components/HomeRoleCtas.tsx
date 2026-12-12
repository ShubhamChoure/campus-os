'use client';

import Link from 'next/link';
import { Search, ShieldCheck, Users, TrendingUp, ChevronRight } from 'lucide-react';
import { useActiveRole } from '@/lib/role-store';
import { getRoleHomeRoute, ROLE_META } from '@/lib/roles';
import { resolveCollegeIdFromName, useWorkspace } from '@/lib/db';
import { colleges as demoColleges } from '@/lib/data';

export function HomeHeroActions() {
  const { role } = useActiveRole();

  const primaryCta =
    role === 'guardian'
      ? { href: '/guardian', label: 'Open Guardian Portal' }
      : role === 'college_admin' || role === 'super_admin'
        ? { href: '/admin', label: `Open ${ROLE_META[role].shortLabel} Console` }
        : { href: '/discover', label: 'Find My College' };

  const secondaryCta =
    role === 'prospective'
      ? { href: '/cap-predictor', label: 'Build CAP Option Form' }
      : role === 'guardian'
        ? { href: '/documents', label: 'View Fees & Documents' }
        : role === 'college_admin' || role === 'super_admin'
          ? { href: '/forms', label: 'Forms & Approval Queue' }
          : { href: '/dashboard', label: 'Open Student Dashboard' };

  return (
    <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
      <Link
        href={primaryCta.href}
        className="w-full sm:w-auto inline-flex justify-center items-center px-7 py-3.5 text-sm font-semibold rounded-lg text-white bg-blue-600 hover:bg-blue-700 transition-colors whitespace-nowrap"
      >
        {primaryCta.label}
        <ChevronRight className="ml-1.5 h-4 w-4" />
      </Link>
      <Link
        href={secondaryCta.href}
        className="w-full sm:w-auto inline-flex justify-center items-center px-7 py-3.5 text-sm font-semibold rounded-lg text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 transition-colors whitespace-nowrap"
      >
        {secondaryCta.label}
      </Link>
    </div>
  );
}

export function HomeCorePillars() {
  const { role } = useActiveRole();
  const workspace = useWorkspace();
  const realityCollegeId = resolveCollegeIdFromName(
    workspace.profile.college,
    [...workspace.customColleges, ...demoColleges]
  );

  const pillar3 =
    role === 'prospective'
      ? {
          href: '/cap-predictor',
          title: '03. Predict CAP',
          body: 'Estimate MHT-CET DTE CAP round chances by category and export your ordered Option Form CSV.',
          cta: 'Open CAP predictor',
        }
      : role === 'guardian'
        ? {
            href: '/guardian',
            title: '03. Monitor Ward',
            body: 'Track real-time CGPA, 75% attendance alerts, fee ledger status, and mentor meeting schedules.',
            cta: 'Open Guardian Portal',
          }
        : {
            href: '/clubs',
            title: '03. Engage',
            body: 'Join technical and cultural clubs, RSVP for campus events, and vote on priority Campus Voice issues.',
            cta: 'Browse clubs',
          };

  const pillar4 =
    role === 'prospective'
      ? {
          href: '/compare',
          title: '04. Compare ROI',
          body: 'Compare up to 3 Maharashtra colleges side-by-side on placements, fees, 4-year payback, and faculty ratio.',
          cta: 'Compare colleges',
        }
      : role === 'guardian'
        ? {
            href: '/documents',
            title: '04. Fees & Dues',
            body: 'Review tuition installments, scholarship disbursements, No-Dues clearances, and verified credentials.',
            cta: 'Open Fees & Docs',
          }
        : {
            href: '/learn-and-earn',
            title: '04. Grow',
            body: 'Track your technical skills, get matched with paid campus gigs, and enroll in student-led courses.',
            cta: 'View opportunities',
          };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <Link
        href="/discover"
        className="group bg-white rounded-xl p-6 border border-slate-200 hover:border-blue-300 transition-colors flex flex-col justify-between"
      >
        <div>
          <div className="h-10 w-10 bg-blue-50 rounded-lg flex items-center justify-center mb-5 text-blue-600">
            <Search className="h-5 w-5" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 mb-2">01. Discover</h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Filter by MHT-CET percentile, preferred district, branch, and annual fee bracket with instant ROI scoring.
          </p>
        </div>
        <span className="mt-5 text-sm font-semibold text-blue-600 inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
          Explore colleges <ChevronRight className="h-4 w-4" />
        </span>
      </Link>

      <Link
        href={`/college/${realityCollegeId}/reality-check`}
        className="group bg-white rounded-xl p-6 border border-slate-200 hover:border-blue-300 transition-colors flex flex-col justify-between"
      >
        <div>
          <div className="h-10 w-10 bg-emerald-50 rounded-lg flex items-center justify-center mb-5 text-emerald-600">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 mb-2">02. Verify</h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Audit placement claims, student-faculty ratios, and verified peer reviews across every listed campus.
          </p>
        </div>
        <span className="mt-5 text-sm font-semibold text-blue-600 inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
          Run reality check <ChevronRight className="h-4 w-4" />
        </span>
      </Link>

      <Link
        href={pillar3.href}
        className="group bg-white rounded-xl p-6 border border-slate-200 hover:border-blue-300 transition-colors flex flex-col justify-between"
      >
        <div>
          <div className="h-10 w-10 bg-slate-100 rounded-lg flex items-center justify-center mb-5 text-slate-700">
            <Users className="h-5 w-5" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 mb-2">{pillar3.title}</h3>
          <p className="text-sm text-slate-600 leading-relaxed">{pillar3.body}</p>
        </div>
        <span className="mt-5 text-sm font-semibold text-blue-600 inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
          {pillar3.cta} <ChevronRight className="h-4 w-4" />
        </span>
      </Link>

      <Link
        href={pillar4.href}
        className="group bg-white rounded-xl p-6 border border-slate-200 hover:border-blue-300 transition-colors flex flex-col justify-between"
      >
        <div>
          <div className="h-10 w-10 bg-amber-50 rounded-lg flex items-center justify-center mb-5 text-amber-600">
            <TrendingUp className="h-5 w-5" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 mb-2">{pillar4.title}</h3>
          <p className="text-sm text-slate-600 leading-relaxed">{pillar4.body}</p>
        </div>
        <span className="mt-5 text-sm font-semibold text-blue-600 inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
          {pillar4.cta} <ChevronRight className="h-4 w-4" />
        </span>
      </Link>
    </div>
  );
}

export function HomeFooterLinks() {
  const { role } = useActiveRole();
  const portalHref = getRoleHomeRoute(role);
  const portalLabel = ROLE_META[role].portalTitle;

  return (
    <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
      <Link href="/discover" className="hover:text-slate-900">Explore</Link>
      <Link href="/cap-predictor" className="hover:text-slate-900">CAP Predictor</Link>
      <Link href="/compare" className="hover:text-slate-900">Compare</Link>
      <Link href={portalHref} className="hover:text-slate-900">{portalLabel}</Link>
      {role !== 'prospective' && role !== 'guardian' && (
        <Link href="/voice" className="hover:text-slate-900">Campus Voice</Link>
      )}
      <a
        href="/SmartNexus-User-Guide-and-Flow-Diagram.pdf"
        target="_blank"
        rel="noopener noreferrer"
        className="text-blue-600 font-medium hover:text-blue-700"
      >
        User Guide PDF
      </a>
    </div>
  );
}
