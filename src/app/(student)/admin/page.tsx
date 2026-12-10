'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BarChart3,
  Building2,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  XCircle,
  Download,
  Send,
  ArrowRight,
  ScrollText,
  Search,
} from 'lucide-react';
import {
  useCampusOps,
  updateWorkflowStatus,
  toggleInstitutionFlag,
  broadcastNotification,
} from '@/lib/campus-store';
import {
  calculateFeeSummary,
  calculateNoDuesProgress,
  computeWorkflowMetrics,
  FUTURE_SCOPE_ROADMAP,
} from '@/lib/campus-ops';
import { colleges as demoColleges } from '@/lib/data';
import { getColleges, useQuery, useWorkspace } from '@/lib/db';
import { sanitizeCsvCell } from '@/lib/helpers';
import { MAHARASHTRA_REGIONS } from '@/lib/maharashtra-colleges';
import { canManageSuperAdmin } from '@/lib/roles';
import { useActiveRole } from '@/lib/role-store';

type AdminTab = 'analytics' | 'college' | 'superadmin' | 'roadmap';

const BASE_DEPT_STATS = [
  { dept: 'CS', branchMatch: 'computer', placement: 95, attendance: 84, students: 420 },
  { dept: 'IT', branchMatch: 'information', placement: 93, attendance: 82, students: 360 },
  { dept: 'E&TC', branchMatch: 'electronics', placement: 86, attendance: 79, students: 310 },
  { dept: 'Mech', branchMatch: 'mechanical', placement: 78, attendance: 81, students: 280 },
  { dept: 'Civil', branchMatch: 'civil', placement: 72, attendance: 77, students: 190 },
];

const FUTURE_LINKS: Record<string, { href: string; cta: string }> = {
  'fs-ai': { href: '/academics', cta: 'Open AI Risk Predictor' },
  'fs-att': { href: '/academics', cta: 'Open Smart QR Check-In' },
  'fs-ver': { href: '/documents', cta: 'Open Credential Verifier' },
  'fs-comm': { href: '/notifications', cta: 'Open Omnichannel Broadcast' },
  'fs-parent': { href: '/guardian', cta: 'Open Guardian Portal' },
  'fs-smart': { href: '/services', cta: 'Open Smart Campus IoT' },
  'fs-mkt': { href: '/marketplace', cta: 'Open Campus Marketplace' },
  'fs-health': { href: '/services', cta: 'Open Health & Welfare' },
  'fs-plat': { href: '/admin', cta: 'Manage Multi-Tenant Platform' },
};

function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function AdminAndPlatformPage() {
  const ops = useCampusOps();
  const workspace = useWorkspace();
  const { data: catalogColleges } = useQuery(getColleges, demoColleges, [
    workspace.customColleges.length,
  ]);
  const { role } = useActiveRole();
  const isSuperAdmin = canManageSuperAdmin(role);
  const [selectedTab, setTab] = useState<AdminTab>(isSuperAdmin ? 'superadmin' : 'analytics');
  const tab: AdminTab = !isSuperAdmin && selectedTab === 'superadmin' ? 'analytics' : selectedTab;

  // Quick Circular Broadcast inside College Administration
  const [circTitle, setCircTitle] = useState('');
  const [circBody, setCircBody] = useState('');
  const [circSent, setCircSent] = useState(false);

  // Super Admin Institution Registry Filters
  const [instSearch, setInstSearch] = useState('');
  const [instRegion, setInstRegion] = useState<string>('All');
  const [instVisible, setInstVisible] = useState(15);

  const mergedInstitutions = useMemo(() => {
    const byId = new Map(ops.institutions.map((i) => [i.id, i]));
    const byName = new Map(ops.institutions.map((i) => [i.name.toLowerCase(), i]));
    const mapped = catalogColleges.map((c) => {
      const override = byId.get(c.id) ?? byName.get(c.name.toLowerCase());
      return {
        id: override?.id ?? c.id,
        name: c.name,
        city: c.district || c.city,
        region: c.region || 'Maharashtra',
        dteCode: c.dteCode,
        students: override?.students ?? c.studentCount,
        verified: override ? override.verified : c.realityScore >= 75,
        smartQrEnabled: override ? override.smartQrEnabled : c.tier === 'Dream',
        aiAssistantEnabled: override ? override.aiAssistantEnabled : true,
        guardianPortalEnabled: override ? override.guardianPortalEnabled : c.tier !== 'Safe',
      };
    });
    const usedIds = new Set(mapped.map((m) => m.id));
    for (const extra of ops.institutions) {
      if (!usedIds.has(extra.id) && !mapped.some((m) => m.name.toLowerCase() === extra.name.toLowerCase())) {
        mapped.unshift({
          ...extra,
          region: 'Maharashtra',
          dteCode: undefined,
        });
      }
    }
    return mapped;
  }, [catalogColleges, ops.institutions]);

  const filteredInstitutions = useMemo(() => {
    const q = instSearch.trim().toLowerCase();
    return mergedInstitutions.filter((inst) => {
      if (instRegion !== 'All' && inst.region !== instRegion) return false;
      if (!q) return true;
      return (
        inst.name.toLowerCase().includes(q) ||
        inst.city.toLowerCase().includes(q) ||
        (inst.dteCode && inst.dteCode.includes(q))
      );
    });
  }, [mergedInstitutions, instSearch, instRegion]);

  const wfMetrics = computeWorkflowMetrics(ops.workflows);
  const feeSummary = calculateFeeSummary(ops.fees, ops.scholarships);
  const noDues = calculateNoDuesProgress(ops.noDues);
  const verifiedInstitutions = mergedInstitutions.filter((i) => i.verified).length;
  const totalManagedStudents = mergedInstitutions.reduce((sum, i) => sum + i.students, 0);
  const openSafetyCount = ops.safetyTickets.filter((t) => t.status !== 'Resolved').length;
  const pendingMeetingsCount = ops.guardianMeetings.filter((m) => m.status === 'Requested').length;

  const deptStats = useMemo(() => {
    const activeBranch = workspace.profile.branch.toLowerCase();
    const totalAtt = workspace.academicSubjects.reduce((s, sub) => s + sub.attended, 0);
    const totalCond = workspace.academicSubjects.reduce((s, sub) => s + sub.conducted, 0);
    const liveAttendancePct = totalCond > 0 ? Math.round((totalAtt / totalCond) * 100) : null;
    const totalDrives = workspace.placementDrives.length;
    const activePipelinePct =
      totalDrives > 0
        ? Math.round(
            (workspace.placementDrives.filter((d) => d.status !== 'Saved').length / totalDrives) * 100
          )
        : null;

    return BASE_DEPT_STATS.map((row) => {
      const isActiveDept =
        activeBranch.includes(row.branchMatch) ||
        (row.dept === 'CS' && (activeBranch.includes('cs') || activeBranch.includes('ai')));
      return {
        ...row,
        attendance: isActiveDept && liveAttendancePct !== null ? liveAttendancePct : row.attendance,
        placement:
          isActiveDept && activePipelinePct !== null
            ? Math.min(100, Math.max(55, Math.round((row.placement + activePipelinePct) / 2)))
            : row.placement,
      };
    });
  }, [workspace.profile.branch, workspace.academicSubjects, workspace.placementDrives]);

  const handleExportAuditCsv = () => {
    const header = ['ID', 'Timestamp', 'Actor', 'Module', 'Action'].map(sanitizeCsvCell);
    const rows = ops.auditLogs.map((l) =>
      [l.id, l.timestamp, l.actor, l.module, l.action].map(sanitizeCsvCell)
    );
    downloadFile(
      'campusos-audit-report.csv',
      [header.join(','), ...rows.map((r) => r.join(','))].join('\n'),
      'text/csv'
    );
  };

  const handleExportPlatformJson = () => {
    downloadFile(
      'campusos-platform-snapshot.json',
      JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          institutions: mergedInstitutions,
          workflowMetrics: wfMetrics,
          auditLogs: ops.auditLogs,
        },
        null,
        2
      ),
      'application/json'
    );
  };

  const handleQuickCircular = (e: React.FormEvent) => {
    e.preventDefault();
    if (!circTitle.trim() || !circBody.trim()) return;
    broadcastNotification({
      category: 'Academic',
      title: circTitle.trim(),
      body: circBody.trim(),
      channels: ['In-App', 'Email', 'SMS'],
    });
    setCircTitle('');
    setCircBody('');
    setCircSent(true);
    setTimeout(() => setCircSent(false), 3500);
  };

  return (
    <div className="flex-1 px-4 py-8 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
              Institutional Governance &amp; Multi-Tenant Platform
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 mt-1">
              Admin Console &amp; Platform Analytics
            </h1>
            <p className="text-slate-600 mt-1 text-sm">
              Department analytics, college administration approvals, super-admin institution verification, and audit logs.
            </p>
          </div>

          <div className="inline-flex flex-wrap max-w-full shrink-0 rounded-lg border border-slate-200 bg-white p-1 self-start">
            {(
              [
                { id: 'analytics', label: 'Analytics' },
                { id: 'college', label: 'College Admin' },
                ...(isSuperAdmin ? [{ id: 'superadmin', label: 'Super Admin' } as const] : []),
                { id: 'roadmap', label: 'Future Scope' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`cursor-pointer px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                  tab === item.id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </header>

        {/* Global KPI Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs font-medium text-slate-500">Verified Campuses</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {verifiedInstitutions}/{mergedInstitutions.length}
            </p>
            <p className="text-xs text-slate-500 mt-1 font-mono">
              {totalManagedStudents.toLocaleString('en-IN')} enrolled students
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs font-medium text-slate-500">Workflow Approval Rate</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
              {wfMetrics.approvalRate}%
            </p>
            <p className="text-xs text-slate-500 mt-1 font-mono">{wfMetrics.pending} pending queue</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs font-medium text-slate-500">Fee Coverage Rate</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-blue-700 mt-1">
              {feeSummary.progressPercent}%
            </p>
            <p className="text-xs text-slate-500 mt-1 font-mono">
              ₹{feeSummary.totalPaid.toLocaleString('en-IN')} collected
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs font-medium text-slate-500">No-Dues Compliance</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {noDues.percent}%
            </p>
            <p className="text-xs text-slate-500 mt-1 font-mono">{ops.auditLogs.length} audit events</p>
          </div>
        </section>

        {/* TAB 1: ADMIN ANALYTICS */}
        {tab === 'analytics' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-blue-600" />
                  <div>
                    <h2 className="text-base font-bold text-slate-900">Department Placement vs Attendance (%)</h2>
                    <p className="text-xs text-slate-500">AY 2026-27 institutional cohort analytics</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-blue-600" /> Placement
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Attendance
                  </span>
                </div>
              </div>

              <svg
                viewBox="0 0 520 220"
                className="w-full h-56"
                role="img"
                aria-label="Department placement and attendance bar chart"
              >
                {[0, 25, 50, 75, 100].map((tick) => {
                  const y = 185 - (tick / 100) * 155;
                  return (
                    <g key={tick}>
                      <line x1="38" y1={y} x2="505" y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
                      <text x="30" y={y + 4} textAnchor="end" fontSize="10" fill="#64748b" fontFamily="monospace">
                        {tick}
                      </text>
                    </g>
                  );
                })}
                {deptStats.map((d, idx) => {
                  const groupX = 64 + idx * 88;
                  const pH = (d.placement / 100) * 155;
                  const aH = (d.attendance / 100) * 155;
                  return (
                    <g key={d.dept}>
                      <rect x={groupX} y={185 - pH} width="24" height={pH} rx="4" fill="#2563eb" />
                      <text x={groupX + 12} y={180 - pH} textAnchor="middle" fontSize="9.5" fill="#1e3a8a" fontFamily="monospace">
                        {d.placement}%
                      </text>
                      <rect x={groupX + 28} y={185 - aH} width="24" height={aH} rx="4" fill="#10b981" />
                      <text x={groupX + 40} y={180 - aH} textAnchor="middle" fontSize="9.5" fill="#065f46" fontFamily="monospace">
                        {d.attendance}%
                      </text>
                      <text x={groupX + 26} y="205" textAnchor="middle" fontSize="11" fontWeight="600" fill="#334155">
                        {d.dept}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </section>

            <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4">
              <div className="space-y-4">
                <h2 className="text-base font-bold text-slate-900">Operational SLA &amp; Reports</h2>
                <div className="divide-y divide-slate-100 text-sm">
                  <div className="py-2.5 flex justify-between">
                    <span className="text-slate-600">Certificates Issued / Vault</span>
                    <span className="font-mono font-bold text-slate-900">{ops.certificates.length}</span>
                  </div>
                  <div className="py-2.5 flex justify-between">
                    <span className="text-slate-600">Dynamic Forms &amp; Submissions</span>
                    <span className="font-mono font-bold text-slate-900">
                      {ops.dynamicForms.length} / {ops.formSubmissions.length}
                    </span>
                  </div>
                  <div className="py-2.5 flex justify-between">
                    <span className="text-slate-600">Active Campus Service Bookings</span>
                    <span className="font-mono font-bold text-slate-900">{ops.serviceBookings.length}</span>
                  </div>
                  <div className="py-2.5 flex justify-between items-center">
                    <Link href="/services" className="text-slate-600 hover:text-blue-600 hover:underline">
                      Open Welfare &amp; Safety Tickets
                    </Link>
                    <span className={`font-mono font-bold ${openSafetyCount > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                      {openSafetyCount} open / {ops.safetyTickets.length}
                    </span>
                  </div>
                  <div className="py-2.5 flex justify-between items-center">
                    <Link href="/guardian" className="text-slate-600 hover:text-blue-600 hover:underline">
                      Pending Guardian Meetings
                    </Link>
                    <span className="font-mono font-bold text-slate-900">
                      {pendingMeetingsCount} pending / {ops.guardianMeetings.length}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleExportAuditCsv}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 hover:bg-slate-800 px-4 py-2.5 text-sm font-medium text-white transition-colors"
              >
                <Download className="h-4 w-4" /> Export Audit Report (CSV)
              </button>
            </section>
          </div>
        )}

        {/* TAB 2: COLLEGE ADMINISTRATION */}
        {tab === 'college' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-blue-600" />
                  <h2 className="text-base font-bold text-slate-900">College Admin Approval Queue</h2>
                </div>
                <span className="text-xs font-mono text-slate-500">{wfMetrics.pending} awaiting action</span>
              </div>
              <div className="divide-y divide-slate-200">
                {ops.workflows.map((wf) => (
                  <div key={wf.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold text-blue-700">
                        {wf.module} · {wf.department}
                      </p>
                      <h3 className="text-sm font-bold text-slate-900 mt-0.5">{wf.title}</h3>
                      <p className="text-xs text-slate-600">
                        {wf.requester} · <span className="font-mono">{wf.submittedAt}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-semibold text-slate-700 mr-1">{wf.status}</span>
                      <button
                        type="button"
                        onClick={() => updateWorkflowStatus(wf.id, 'Approved', 'Dean / College Admin')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 text-xs font-semibold"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => updateWorkflowStatus(wf.id, 'Rejected', 'Dean / College Admin')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 text-xs font-semibold"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 self-start space-y-4">
              <h2 className="text-base font-bold text-slate-900">Issue Official Circular</h2>
              {circSent && (
                <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800">
                  Circular dispatched to Students &amp; Guardians.
                </div>
              )}
              <form onSubmit={handleQuickCircular} className="space-y-3">
                <input
                  type="text"
                  required
                  value={circTitle}
                  onChange={(e) => setCircTitle(e.target.value)}
                  placeholder="Circular Title (e.g. Exam Form Deadline)"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <textarea
                  rows={3}
                  required
                  value={circBody}
                  onChange={(e) => setCircBody(e.target.value)}
                  placeholder="Official instructions for departments and students..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-sm font-medium text-white"
                >
                  <Send className="h-4 w-4" /> Publish Circular
                </button>
              </form>
            </div>
          </div>
        )}

        {/* TAB 3: SUPER ADMIN & MULTI-TENANT PLATFORM MANAGEMENT */}
        {tab === 'superadmin' && (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-blue-600" />
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Multi-Institution Tenant Registry &amp; Verification ({filteredInstitutions.length} of {mergedInstitutions.length})
                    </h2>
                    <p className="text-xs text-slate-500">
                      Live Maharashtra DTE catalog governance — toggle campus verification and module flags for any onboarded institution.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleExportPlatformJson}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800"
                >
                  <Download className="h-3.5 w-3.5" /> Export Snapshot JSON
                </button>
              </div>
              <div className="px-5 py-3 bg-slate-50/70 border-b border-slate-200 flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={instSearch}
                    onChange={(e) => {
                      setInstSearch(e.target.value);
                      setInstVisible(15);
                    }}
                    placeholder="Search any Maharashtra college, city, or 4-digit DTE code…"
                    aria-label="Filter institution tenant registry"
                    className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <select
                  aria-label="Filter tenant registry by DTE region"
                  value={instRegion}
                  onChange={(e) => {
                    setInstRegion(e.target.value);
                    setInstVisible(15);
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="All">All 6 DTE Regions</option>
                  {MAHARASHTRA_REGIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-5 py-3">Institution</th>
                      <th className="px-5 py-3">Students</th>
                      <th className="px-4 py-3 text-center">Verified</th>
                      <th className="px-4 py-3 text-center">Smart QR</th>
                      <th className="px-4 py-3 text-center">Nexus AI</th>
                      <th className="px-4 py-3 text-center">Guardian</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredInstitutions.slice(0, instVisible).map((inst) => (
                      <tr key={inst.id} className="hover:bg-slate-50/60">
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-slate-900">{inst.name}</p>
                          <p className="text-xs text-slate-500">
                            {inst.dteCode ? `DTE ${inst.dteCode} · ` : ''}
                            {inst.city} · {inst.region}
                          </p>
                        </td>
                        <td className="px-5 py-3.5 font-mono text-slate-700 tabular-nums">
                          {inst.students.toLocaleString('en-IN')}
                        </td>
                        {(
                          [
                            'verified',
                            'smartQrEnabled',
                            'aiAssistantEnabled',
                            'guardianPortalEnabled',
                          ] as const
                        ).map((field) => (
                          <td key={field} className="px-4 py-3.5 text-center">
                            <button
                              type="button"
                              onClick={() =>
                                toggleInstitutionFlag(inst.id, field, {
                                  name: inst.name,
                                  city: inst.city,
                                  students: inst.students,
                                  verified: inst.verified,
                                  smartQrEnabled: inst.smartQrEnabled,
                                  aiAssistantEnabled: inst.aiAssistantEnabled,
                                  guardianPortalEnabled: inst.guardianPortalEnabled,
                                })
                              }
                              aria-pressed={inst[field]}
                              className={`cursor-pointer px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                                inst[field]
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                  : 'bg-slate-100 text-slate-500 border border-slate-200 hover:bg-slate-200'
                              }`}
                            >
                              {inst[field] ? 'ON' : 'OFF'}
                            </button>
                          </td>
                        ))}
                      </tr>
                    ))}
                    {filteredInstitutions.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-5 py-6 text-center text-sm text-slate-500">
                          No Maharashtra institutions match this filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              {filteredInstitutions.length > instVisible && (
                <div className="px-5 py-3 border-t border-slate-200 bg-slate-50/50 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setInstVisible((prev) => prev + 20)}
                    className="cursor-pointer px-4 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
                  >
                    Show more institutions ({filteredInstitutions.length - instVisible} remaining)
                  </button>
                </div>
              )}
            </div>

            {/* Immutable Audit Log */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ScrollText className="h-5 w-5 text-blue-600" />
                  <h2 className="text-base font-bold text-slate-900">SOC-2 Style Platform Audit Log</h2>
                </div>
                <span className="text-xs font-mono text-slate-500">{ops.auditLogs.length} entries</span>
              </div>
              <div className="divide-y divide-slate-200">
                {ops.auditLogs.slice(0, 10).map((log) => (
                  <div key={log.id} className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-semibold text-slate-900">{log.actor}</span>
                      <span className="text-slate-600"> — {log.action}</span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 text-slate-500">
                      <span className="font-medium text-blue-700">{log.module}</span>
                      <span className="font-mono">{log.timestamp}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: FUTURE SCOPE MODULES DIRECTORY */}
        {tab === 'roadmap' && (
          <div className="space-y-4">
            <div className="bg-slate-900 text-white rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Sparkles className="h-5 w-5 text-blue-400 shrink-0" />
                <div>
                  <h2 className="text-base font-bold">All 9 Future-Scope Domains Integrated Live</h2>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Every Part B advanced capability is available as an interactive module inside CampusOS.
                  </p>
                </div>
              </div>
              <span className="font-mono text-xs text-emerald-400 font-semibold shrink-0">9 / 9 ACTIVE</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {FUTURE_SCOPE_ROADMAP.map((item) => {
                const target = FUTURE_LINKS[item.id] ?? { href: '/dashboard', cta: 'Open Module' };
                return (
                  <div
                    key={item.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-semibold text-blue-700">{item.phase}</span>
                        <span className="font-semibold text-emerald-700">Live Prototype</span>
                      </div>
                      <h3 className="font-bold text-slate-900 text-sm">{item.category}</h3>
                      <p className="text-xs text-slate-600 leading-relaxed">{item.summary}</p>
                      <ul className="space-y-1 pt-1">
                        {item.capabilities.map((cap) => (
                          <li key={cap} className="text-xs text-slate-700 flex items-center gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" /> {cap}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <Link
                      href={target.href}
                      className="inline-flex items-center justify-between text-xs font-semibold text-blue-600 hover:text-blue-700 pt-3 border-t border-slate-100"
                    >
                      {target.cta} <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
