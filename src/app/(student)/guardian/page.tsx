'use client';

import { useState } from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  IndianRupee,
  GraduationCap,
  HeartPulse,
  Plus,
  Lock,
} from 'lucide-react';
import { useUser, useWorkspace } from '@/lib/db';
import {
  useCampusOps,
  scheduleGuardianMeeting,
  updateGuardianMeetingStatus,
  getInstitutionFeatureFlags,
  type GuardianMeeting,
} from '@/lib/campus-store';
import { useActiveRole } from '@/lib/role-store';
import { canManageWorkflows } from '@/lib/roles';
import { calculateAttendanceSafeBuffer, calculateCgpa } from '@/lib/capstone-engine';
import { calculateFeeSummary, calculateNoDuesProgress } from '@/lib/campus-ops';
import { resolveLinkedWard } from '@/lib/helpers';

export default function GuardianPortalPage() {
  const workspace = useWorkspace();
  const { user } = useUser();
  const ops = useCampusOps();
  const { role } = useActiveRole();
  const isStaff = canManageWorkflows(role);
  const featureFlags = getInstitutionFeatureFlags(ops, workspace.profile.college);

  const cgpa = calculateCgpa(workspace.academicSubjects);
  const feeSummary = calculateFeeSummary(ops.fees, ops.scholarships);
  const noDues = calculateNoDuesProgress(ops.noDues);
  const openSafetyTickets = ops.safetyTickets.filter((t) => t.status !== 'Resolved');

  const attendanceRows = workspace.academicSubjects.map((sub) => ({
    sub,
    status: calculateAttendanceSafeBuffer(sub.attended, sub.conducted, 75),
  }));
  const lowAttendance = attendanceRows.filter((r) => !r.status.meetsThreshold);

  const linkedWard = resolveLinkedWard({
    role,
    guardianName: (user?.user_metadata?.full_name as string | undefined) || undefined,
    profileName: workspace.profile.name,
    college: workspace.profile.college,
    branch: workspace.profile.branch,
    metaWardName: user?.user_metadata?.ward_name,
    metaWardPrn: user?.user_metadata?.ward_prn,
  });

  const facultyOptions = [
    `Class Mentor — ${linkedWard.branch}`,
    `HOD — ${linkedWard.branch}`,
    `Training & Placement Officer (${linkedWard.college})`,
    `Hostel Warden (${linkedWard.college})`,
  ];

  const [faculty, setFaculty] = useState(facultyOptions[0]);
  const [topic, setTopic] = useState('');
  const [preferredDate, setPreferredDate] = useState('2026-12-22');
  const [mode, setMode] = useState<GuardianMeeting['mode']>('Video Call');

  const handleSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;
    scheduleGuardianMeeting({
      faculty,
      topic: topic.trim(),
      preferredDate,
      mode,
    });
    setTopic('');
  };

  if (!featureFlags.guardianPortalEnabled && !isStaff) {
    return (
      <div className="flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <div className="max-w-xl mx-auto bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
          <div className="w-11 h-11 rounded-full bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Guardian Portal Currently Paused</h1>
          <p className="text-sm text-slate-600">
            The institution administrator for <strong>{workspace.profile.college}</strong> has temporarily disabled parent/guardian portal access in Institutional Governance settings.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 px-4 py-8 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
              Parent &amp; Guardian Oversight
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 mt-1">
              Parent / Guardian Portal
            </h1>
            <p className="text-slate-600 mt-1 text-sm">
              Read-only transparency into academic standing, 75% attendance alerts, fee ledger, and faculty mentor meetings.
            </p>
          </div>
          <div className="bg-slate-900 text-white rounded-xl px-4 py-3 text-xs shrink-0">
            <p className="text-slate-400">Linked Ward · PRN {linkedWard.prn}</p>
            <p className="font-semibold text-sm mt-0.5">{linkedWard.name}</p>
            <p className="text-slate-300">{linkedWard.college} · {linkedWard.branch}</p>
          </div>
        </header>

        {!featureFlags.guardianPortalEnabled && isStaff && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            <strong>Governance Notice:</strong> Guardian Portal access is currently toggled OFF for {workspace.profile.college} in Admin &gt; Institutional Governance. Staff can still preview this page.
          </div>
        )}

        {/* Live Oversight KPI Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Current CGPA</span>
              <GraduationCap className="h-4 w-4 text-blue-600" />
            </div>
            <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1.5">
              {cgpa.cgpa.toFixed(2)}
            </p>
            <p className="text-xs text-slate-500 mt-1 font-mono">Univ. Eq: {cgpa.equivalentPercent.toFixed(1)}%</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Attendance Alerts</span>
              {lowAttendance.length > 0 ? (
                <AlertTriangle className="h-4 w-4 text-amber-600" />
              ) : (
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              )}
            </div>
            <p
              className={`text-2xl font-bold font-mono tabular-nums mt-1.5 ${
                lowAttendance.length > 0 ? 'text-amber-700' : 'text-emerald-700'
              }`}
            >
              {lowAttendance.length}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {lowAttendance.length > 0 ? 'Subjects below 75% rule' : 'All subjects above 75%'}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Net Fee Balance</span>
              <IndianRupee className="h-4 w-4 text-blue-600" />
            </div>
            <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1.5">
              ₹{feeSummary.netPayable.toLocaleString('en-IN')}
            </p>
            <p className="text-xs text-emerald-700 mt-1 font-mono">
              ₹{feeSummary.sanctionedScholarship.toLocaleString('en-IN')} waiver applied
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Hostel &amp; Safety</span>
              {openSafetyTickets.length > 0 ? (
                <AlertTriangle className="h-4 w-4 text-amber-600" />
              ) : (
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
              )}
            </div>
            <p
              className={`text-2xl font-bold font-mono tabular-nums mt-1.5 ${
                openSafetyTickets.length > 0 ? 'text-amber-700' : 'text-emerald-700'
              }`}
            >
              {openSafetyTickets.length > 0 ? `${openSafetyTickets.length} Open` : 'Verified'}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {openSafetyTickets.length > 0
                ? 'Active campus welfare/safety alert'
                : `No-Dues ${noDues.cleared}/${noDues.total} cleared`}
            </p>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Attendance & Welfare Summary */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">Subject Attendance Digest (75% University Rule)</h2>
                <span className="text-xs font-mono text-slate-500">Auto-synced</span>
              </div>
              <div className="divide-y divide-slate-200">
                {attendanceRows.map(({ sub, status }) => (
                  <div key={sub.id} className="px-5 py-3.5 flex items-center justify-between gap-4 text-sm">
                    <div>
                      <p className="font-semibold text-slate-900">
                        <span className="font-mono text-xs text-blue-700 mr-2">{sub.code}</span>
                        {sub.name}
                      </p>
                      <p className="text-xs text-slate-500 font-mono">
                        {sub.attended}/{sub.conducted} lectures · Grade {sub.grade}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p
                        className={`font-mono font-bold tabular-nums ${
                          status.meetsThreshold ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {status.percentage.toFixed(1)}%
                      </p>
                      <p className="text-xs text-slate-500">
                        {status.meetsThreshold
                          ? `Safe (+${status.canSkip} buffer)`
                          : `Need ${status.mustAttend} classes`}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Guardian Meetings Scheduled */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-blue-600" />
                  <h2 className="text-base font-bold text-slate-900">Mentor–Guardian Meetings</h2>
                </div>
                <span className="text-xs font-mono text-slate-500">{ops.guardianMeetings.length} scheduled</span>
              </div>
              <div className="divide-y divide-slate-200">
                {ops.guardianMeetings.map((m) => (
                  <div key={m.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{m.faculty}</p>
                      <p className="text-xs text-slate-600 mt-0.5">{m.topic}</p>
                      <p className="text-xs font-mono text-slate-500 mt-1">
                        {m.preferredDate} · {m.mode}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-xs font-semibold ${
                          m.status === 'Scheduled'
                            ? 'text-emerald-700'
                            : m.status === 'Cancelled'
                              ? 'text-rose-700'
                              : 'text-blue-700'
                        }`}
                      >
                        {m.status}
                      </span>
                      {isStaff && m.status === 'Requested' && (
                        <>
                          <button
                            type="button"
                            onClick={() => updateGuardianMeetingStatus(m.id, 'Scheduled')}
                            className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => updateGuardianMeetingStatus(m.id, 'Cancelled')}
                            className="px-2.5 py-1 rounded-md border border-slate-200 text-slate-600 hover:bg-rose-50 hover:text-rose-700 text-xs font-medium"
                          >
                            Cancel
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Schedule Mentor Meeting Form */}
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h2 className="text-base font-bold text-slate-900 mb-1">Book Faculty Mentor Call</h2>
              <p className="text-xs text-slate-600 mb-4">
                Schedule a parent–mentor review with your ward&apos;s department at {workspace.profile.college}.
              </p>
              <form onSubmit={handleSchedule} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Faculty Office</label>
                  <select
                    value={faculty}
                    onChange={(e) => setFaculty(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {facultyOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Discussion Topic</label>
                  <textarea
                    rows={3}
                    required
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="e.g. Semester 7 attendance recovery & campus placement roadmap"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Preferred Date</label>
                    <input
                      type="date"
                      required
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Mode</label>
                    <select
                      value={mode}
                      onChange={(e) => setMode(e.target.value as GuardianMeeting['mode'])}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="Video Call">Video Call</option>
                      <option value="In-Person">In-Person</option>
                    </select>
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-sm font-medium text-white transition-colors"
                >
                  <Plus className="h-4 w-4" /> Request Meeting
                </button>
              </form>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-2">
                <HeartPulse className="h-4 w-4 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-900">Student Welfare Privacy</h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Confidential counseling sessions remain private to the student. Guardians receive automated SMS digests only for attendance shortages below 75%, exam schedules, and fee due dates.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
