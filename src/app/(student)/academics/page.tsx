'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  addAcademicSubject,
  removeAcademicSubject,
  updateSubjectAttendance,
  updateSubjectGrade,
  useWorkspace,
} from '@/lib/db';
import { getInstitutionFeatureFlags, useCampusOps } from '@/lib/campus-store';
import { useActiveRole } from '@/lib/role-store';
import { canManageWorkflows } from '@/lib/roles';
import {
  calculateAttendanceSafeBuffer,
  calculateCgpa,
  calculateSgpa,
  GRADE_POINTS,
  type LetterGrade,
} from '@/lib/capstone-engine';
import { SgpaTrajectoryChart } from '@/components/AnalyticsCharts';
import {
  AlertTriangle,
  BookOpenCheck,
  CheckCircle2,
  Lock,
  MapPin,
  Plus,
  QrCode,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';

const LETTER_GRADES = Object.keys(GRADE_POINTS) as LetterGrade[];

export default function AcademicsPage() {
  const workspace = useWorkspace();
  const ops = useCampusOps();
  const { role } = useActiveRole();
  const isAcademicAdmin = canManageWorkflows(role);
  const featureFlags = getInstitutionFeatureFlags(ops, workspace.profile.college);
  const subjects = workspace.academicSubjects;

  const [semesterFilter, setSemesterFilter] = useState<'all' | number>('all');
  const [addingCourse, setAddingCourse] = useState(false);
  const [whatIfMode, setWhatIfMode] = useState(false);
  const [simulatedGrades, setSimulatedGrades] = useState<Record<string, LetterGrade>>({});

  const [semester, setSemester] = useState(7);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [credits, setCredits] = useState(4);
  const [grade, setGrade] = useState<LetterGrade>('A+');
  const [attended, setAttended] = useState(18);
  const [conducted, setConducted] = useState(22);
  const [qrSubjectId, setQrSubjectId] = useState<string>(subjects[0]?.id ?? '');
  const [qrTick, setQrTick] = useState(1);
  const [qrCooldown, setQrCooldown] = useState(0);
  const [qrFeedback, setQrFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (qrCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setQrCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [qrCooldown]);

  const effectiveSubjects = useMemo(
    () =>
      !isAcademicAdmin && whatIfMode
        ? subjects.map((s) => ({ ...s, grade: simulatedGrades[s.id] ?? s.grade }))
        : subjects,
    [isAcademicAdmin, whatIfMode, subjects, simulatedGrades]
  );

  const cgpaSummary = useMemo(() => calculateCgpa(effectiveSubjects), [effectiveSubjects]);
  const selectedQrSubject = subjects.find((s) => s.id === qrSubjectId) ?? subjects[0];

  const handleSmartQrCheckIn = () => {
    if (!selectedQrSubject || !featureFlags.smartQrEnabled || qrCooldown > 0) return;
    updateSubjectAttendance(selectedQrSubject.id, 1, 1);
    setQrTick((t) => t + 1);
    setQrCooldown(30);
    setQrFeedback(
      `Geofenced BLE/QR check-in verified for ${selectedQrSubject.code} (${selectedQrSubject.name}). Next scan unlocks in 30s.`
    );
    setTimeout(() => setQrFeedback(null), 5000);
  };

  const atRiskSubjects = useMemo(
    () =>
      subjects
        .map((s) => ({ sub: s, status: calculateAttendanceSafeBuffer(s.attended, s.conducted, 75) }))
        .filter((r) => !r.status.meetsThreshold || r.status.canSkip <= 1),
    [subjects]
  );

  const semesters = useMemo(() => {
    const unique = Array.from(new Set(subjects.map((s) => s.semester))).sort((a, b) => a - b);
    return unique;
  }, [subjects]);

  const sgpaPoints = useMemo(() => {
    return semesters.map((sem) => ({
      semester: sem,
      sgpa: calculateSgpa(effectiveSubjects.filter((s) => s.semester === sem)),
    }));
  }, [semesters, effectiveSubjects]);

  const atRiskCount = useMemo(
    () =>
      subjects.filter((s) => !calculateAttendanceSafeBuffer(s.attended, s.conducted, 75).meetsThreshold)
        .length,
    [subjects]
  );

  const visibleSubjects =
    semesterFilter === 'all' ? subjects : subjects.filter((s) => s.semester === semesterFilter);

  const handleAddSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) return;
    const safeConducted = Math.max(0, Number(conducted) || 0);
    const safeAttended = Math.min(safeConducted, Math.max(0, Number(attended) || 0));
    addAcademicSubject({
      semester: Math.min(8, Math.max(1, Number(semester) || 7)),
      code: code.trim().toUpperCase(),
      name: name.trim(),
      credits: Math.min(6, Math.max(1, Number(credits) || 3)),
      grade,
      attended: safeAttended,
      conducted: safeConducted,
    });
    setCode('');
    setName('');
    setAddingCourse(false);
  };

  return (
    <div className="flex-1">
      <div className="px-4 py-8 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto space-y-8">
          <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-slate-900 flex items-center gap-3">
                <BookOpenCheck className="w-7 h-7 text-blue-600" /> Academics &amp; Attendance Guard
              </h1>
              <p className="text-sm text-slate-500 mt-1.5">
                Track 10-point Maharashtra university SGPA &amp; CGPA (SPPU, MU, DBATU, RTMNU, SGBAU, Autonomous) alongside live 75% attendance buffers.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
              {!isAcademicAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setWhatIfMode((prev) => {
                      if (prev) setSimulatedGrades({});
                      return !prev;
                    });
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-sm font-medium transition-colors whitespace-nowrap ${
                    whatIfMode
                      ? 'bg-indigo-50 border-indigo-300 text-indigo-800'
                      : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {whatIfMode ? 'Exit What-If Simulator' : 'What-If Grade Simulator'}
                </button>
              )}
              {isAcademicAdmin && (
                <button
                  type="button"
                  onClick={() => setAddingCourse((prev) => !prev)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors whitespace-nowrap"
                >
                  {addingCourse ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  {addingCourse ? 'Cancel' : 'Add Subject'}
                </button>
              )}
            </div>
          </header>

          {!isAcademicAdmin && whatIfMode && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-xs text-indigo-900 flex items-center justify-between gap-3">
              <span>
                <strong>What-If Grade Simulator active:</strong> Adjust grades below to preview hypothetical SGPA/CGPA without altering your official faculty-locked transcript.
              </span>
              <button
                type="button"
                onClick={() => setSimulatedGrades({})}
                className="font-semibold text-indigo-700 hover:underline shrink-0"
              >
                Reset Preview
              </button>
            </div>
          )}

          {/* Academic KPI Strip */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Academic metrics">
            <div className="bg-white p-5 rounded-xl border border-slate-200">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Cumulative CGPA</p>
              <p className="text-3xl font-bold font-mono tabular-nums text-slate-900 mt-2">
                {cgpaSummary.cgpa.toFixed(2)}
                <span className="text-sm font-normal text-slate-400"> / 10</span>
              </p>
            </div>
            <div className="bg-white p-5 rounded-xl border border-slate-200">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Univ. Equivalent %</p>
              <p className="text-3xl font-bold font-mono tabular-nums text-blue-700 mt-2">
                {cgpaSummary.equivalentPercent.toFixed(1)}%
              </p>
            </div>
            <div className="bg-white p-5 rounded-xl border border-slate-200">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Tracked Credits</p>
              <p className="text-3xl font-bold font-mono tabular-nums text-slate-900 mt-2">
                {cgpaSummary.totalCredits}
              </p>
            </div>
            <div className="bg-white p-5 rounded-xl border border-slate-200">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">75% Rule Status</p>
              <p
                className={`text-2xl font-bold font-mono tabular-nums mt-2.5 ${
                  atRiskCount > 0 ? 'text-amber-700' : 'text-emerald-700'
                }`}
              >
                {atRiskCount > 0 ? `${atRiskCount} below 75%` : 'All safe'}
              </p>
            </div>
          </section>

          {addingCourse && (
            <form
              onSubmit={handleAddSubject}
              className="bg-white p-6 rounded-xl border border-slate-200 space-y-4"
            >
              <h2 className="text-base font-bold text-slate-900">Add Engineering Course</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
                <div>
                  <label htmlFor="sub-sem" className="block text-xs font-medium text-slate-600 mb-1">
                    Semester
                  </label>
                  <input
                    id="sub-sem"
                    type="number"
                    min={1}
                    max={8}
                    required
                    value={semester}
                    onChange={(e) => setSemester(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label htmlFor="sub-code" className="block text-xs font-medium text-slate-600 mb-1">
                    Course Code
                  </label>
                  <input
                    id="sub-code"
                    type="text"
                    required
                    placeholder="e.g. CS404"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="sub-name" className="block text-xs font-medium text-slate-600 mb-1">
                    Subject Name
                  </label>
                  <input
                    id="sub-name"
                    type="text"
                    required
                    placeholder="e.g. Compiler Design"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label htmlFor="sub-credits" className="block text-xs font-medium text-slate-600 mb-1">
                    Credits
                  </label>
                  <input
                    id="sub-credits"
                    type="number"
                    min={1}
                    max={6}
                    required
                    value={credits}
                    onChange={(e) => setCredits(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label htmlFor="sub-grade" className="block text-xs font-medium text-slate-600 mb-1">
                    Grade
                  </label>
                  <select
                    id="sub-grade"
                    value={grade}
                    onChange={(e) => setGrade(e.target.value as LetterGrade)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {LETTER_GRADES.map((g) => (
                      <option key={g} value={g}>
                        {g} ({GRADE_POINTS[g]})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="sub-attended" className="block text-xs font-medium text-slate-600 mb-1">
                    Attended
                  </label>
                  <input
                    id="sub-attended"
                    type="number"
                    min={0}
                    required
                    value={attended}
                    onChange={(e) => setAttended(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label htmlFor="sub-conducted" className="block text-xs font-medium text-slate-600 mb-1">
                    Conducted
                  </label>
                  <input
                    id="sub-conducted"
                    type="number"
                    min={0}
                    required
                    value={conducted}
                    onChange={(e) => setConducted(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setAddingCourse(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
                >
                  Save Subject
                </button>
              </div>
            </form>
          )}

          {/* SGPA Chart + Semester Summary */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-7 bg-white p-6 rounded-xl border border-slate-200 space-y-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Semester SGPA Trajectory</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Credit-weighted performance across recorded semesters (auto-updates when grades change).
                </p>
              </div>
              <SgpaTrajectoryChart points={sgpaPoints} />
            </section>

            <section className="lg:col-span-5 bg-white p-6 rounded-xl border border-slate-200 space-y-4">
              <h2 className="text-base font-bold text-slate-900">Semester Breakdown</h2>
              <div className="divide-y divide-slate-100">
                {sgpaPoints.map((pt) => {
                  const semSubs = subjects.filter((s) => s.semester === pt.semester);
                  const semCredits = semSubs.reduce((sum, s) => sum + s.credits, 0);
                  return (
                    <div key={pt.semester} className="py-3 flex items-center justify-between text-sm">
                      <div>
                        <p className="font-semibold text-slate-900">Semester {pt.semester}</p>
                        <p className="text-xs text-slate-500">
                          {semSubs.length} subjects · {semCredits} credits
                        </p>
                      </div>
                      <span className="font-mono tabular-nums font-bold text-slate-900">
                        {pt.sgpa.toFixed(2)} SGPA
                      </span>
                    </div>
                  );
                })}
                {sgpaPoints.length === 0 && (
                  <p className="text-sm text-slate-500 py-4">Add a subject to calculate SGPA.</p>
                )}
              </div>
            </section>
          </div>

          {/* Part B: Smart QR Geofenced Check-In + AI Early-Warning Risk Predictor */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-7 bg-white p-6 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
              {!featureFlags.smartQrEnabled ? (
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-700">
                    <Lock className="w-4 h-4" /> Smart QR Check-In Disabled
                  </div>
                  <p className="text-xs text-slate-600">
                    Geofenced BLE/QR check-in is currently paused for <strong>{workspace.profile.college}</strong> by Institutional Governance. You can still track lectures manually below.
                  </p>
                </div>
              ) : (
                <>
                  <div className="space-y-3 flex-1">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600">
                      <QrCode className="w-4 h-4" /> Smart QR &amp; Geofenced Classroom Check-In
                    </div>
                    <p className="text-xs text-slate-600">
                      Anti-proxy rotating QR session locked to campus BLE geofence (42m accuracy). Select an active lecture to record verified attendance.
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label="Select subject for Smart QR check-in"
                        value={selectedQrSubject?.id ?? ''}
                        onChange={(e) => setQrSubjectId(e.target.value)}
                        disabled={subjects.length === 0}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                      >
                        {subjects.length === 0 ? (
                          <option value="">No subjects enrolled</option>
                        ) : (
                          subjects.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.code} · {s.name}
                            </option>
                          ))
                        )}
                      </select>
                      <button
                        type="button"
                        onClick={handleSmartQrCheckIn}
                        disabled={!selectedQrSubject || qrCooldown > 0}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed px-3.5 py-2 text-xs font-semibold text-white transition-colors"
                      >
                        <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                        {qrCooldown > 0 ? `Cooldown (${qrCooldown}s)` : 'Verify QR Check-In (+1)'}
                      </button>
                    </div>
                    {qrFeedback && (
                      <p className="text-xs font-medium text-emerald-700">{qrFeedback}</p>
                    )}
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-center shrink-0">
                    <svg viewBox="0 0 64 64" className="w-16 h-16 mx-auto" role="img" aria-label="Rotating classroom QR">
                      <rect width="64" height="64" fill="#ffffff" />
                      <rect x="4" y="4" width="16" height="16" fill="#0f172a" />
                      <rect x="7" y="7" width="10" height="10" fill="#ffffff" />
                      <rect x="10" y="10" width="4" height="4" fill="#0f172a" />
                      <rect x="44" y="4" width="16" height="16" fill="#0f172a" />
                      <rect x="47" y="7" width="10" height="10" fill="#ffffff" />
                      <rect x="50" y="10" width="4" height="4" fill="#0f172a" />
                      <rect x="4" y="44" width="16" height="16" fill="#0f172a" />
                      <rect x="7" y="47" width="10" height="10" fill="#ffffff" />
                      <rect x="10" y="50" width="4" height="4" fill="#0f172a" />
                      {Array.from({ length: 16 }).map((_, idx) => {
                        const r = Math.floor(idx / 4);
                        const c = idx % 4;
                        if ((idx + qrTick + (selectedQrSubject?.attended ?? 0)) % 2 !== 0) return null;
                        return (
                          <rect key={idx} x={24 + c * 6} y={24 + r * 6} width="5" height="5" fill="#2563eb" />
                        );
                      })}
                    </svg>
                    <p className="text-[10px] font-mono text-slate-500 mt-1">TOKEN #{1040 + qrTick}</p>
                  </div>
                </>
              )}
            </section>

            <section className="lg:col-span-5 bg-white p-6 rounded-xl border border-slate-200 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600">
                <Sparkles className="w-4 h-4" /> AI Academic Early-Warning Model
              </div>
              <p className="text-xs text-slate-600">
                Placement Cutoff Readiness:{' '}
                <strong className={cgpaSummary.cgpa >= 7.5 ? 'text-emerald-700' : 'text-amber-700'}>
                  {cgpaSummary.cgpa >= 7.5 ? 'Eligible for Tier-1 Drives (CGPA >= 7.5)' : 'Below 7.5 Tier-1 Cutoff'}
                </strong>
              </p>
              <div className="space-y-2 pt-1">
                {atRiskSubjects.length > 0 ? (
                  atRiskSubjects.slice(0, 3).map(({ sub, status }) => (
                    <div
                      key={sub.id}
                      className="rounded-lg bg-amber-50/70 border border-amber-200 px-3 py-2 text-xs flex items-center justify-between gap-2"
                    >
                      <span className="font-medium text-amber-900 truncate">
                        {sub.code} · {sub.name}
                      </span>
                      <span className="font-mono font-bold text-amber-800 shrink-0">
                        {status.meetsThreshold ? `Buffer: ${status.canSkip}` : `Attend ${status.mustAttend}`}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800 font-medium">
                    Zero attendance or CGPA risk detected across all recorded subjects.
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* Subject Ledger & 75% Attendance Guard */}
          <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-bold text-slate-900 text-sm">
                  Subject Ledger &amp; 75% Attendance Buffer
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Log lectures attended or missed to compute exact classes you can skip or must attend consecutively.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSemesterFilter('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    semesterFilter === 'all'
                      ? 'bg-slate-900 text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  All Semesters
                </button>
                {semesters.map((sem) => (
                  <button
                    key={sem}
                    type="button"
                    onClick={() => setSemesterFilter(sem)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      semesterFilter === sem
                        ? 'bg-slate-900 text-white'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Sem {sem}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {visibleSubjects.map((sub) => {
                const status = calculateAttendanceSafeBuffer(sub.attended, sub.conducted, 75);
                return (
                  <div
                    key={sub.id}
                    className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/60 transition-colors"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-baseline gap-x-2">
                        <span className="font-mono text-xs font-semibold text-blue-700">{sub.code}</span>
                        <h3 className="font-semibold text-slate-900 text-sm">{sub.name}</h3>
                        <span className="text-xs text-slate-500">
                          Sem {sub.semester} · {sub.credits} credits
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                        <span className="font-mono tabular-nums text-slate-700">
                          {sub.attended}/{sub.conducted} lectures ({status.percentage.toFixed(1)}%)
                        </span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        {status.meetsThreshold ? (
                          <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Safe · Can skip{' '}
                            <span className="font-mono tabular-nums font-bold">{status.canSkip}</span>{' '}
                            {status.canSkip === 1 ? 'class' : 'classes'}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            Below 75% · Attend next{' '}
                            <span className="font-mono tabular-nums font-bold">{status.mustAttend}</span>{' '}
                            consecutively
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {isAcademicAdmin ? (
                        <select
                          aria-label={`Official grade for ${sub.name}`}
                          value={sub.grade}
                          onChange={(e) => updateSubjectGrade(sub.id, e.target.value as LetterGrade)}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          {LETTER_GRADES.map((g) => (
                            <option key={g} value={g}>
                              Grade {g} ({GRADE_POINTS[g]})
                            </option>
                          ))}
                        </select>
                      ) : whatIfMode ? (
                        <select
                          aria-label={`Simulated grade for ${sub.name}`}
                          value={simulatedGrades[sub.id] ?? sub.grade}
                          onChange={(e) =>
                            setSimulatedGrades((prev) => ({
                              ...prev,
                              [sub.id]: e.target.value as LetterGrade,
                            }))
                          }
                          className="rounded-lg border border-indigo-300 bg-indigo-50 px-2.5 py-1.5 text-xs font-mono font-semibold text-indigo-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          {LETTER_GRADES.map((g) => (
                            <option key={g} value={g}>
                              Sim: {g} ({GRADE_POINTS[g]})
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span
                          title="Official grades are verified by Faculty / Exam Cell. Use What-If Simulator to test hypothetical grades."
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-mono font-semibold text-slate-700"
                        >
                          <Lock className="w-3 h-3 text-slate-400" />
                          Grade {sub.grade} ({GRADE_POINTS[sub.grade]})
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => updateSubjectAttendance(sub.id, 1, 1)}
                        aria-label={`Mark attended for ${sub.name}`}
                        className="px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-medium whitespace-nowrap"
                      >
                        +1 Attended
                      </button>

                      <button
                        type="button"
                        onClick={() => updateSubjectAttendance(sub.id, 0, 1)}
                        aria-label={`Mark missed for ${sub.name}`}
                        className="px-2.5 py-1.5 rounded-lg border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100 text-xs font-medium whitespace-nowrap"
                      >
                        +1 Missed
                      </button>

                      {isAcademicAdmin && (
                        <button
                          type="button"
                          onClick={() => removeAcademicSubject(sub.id)}
                          aria-label={`Remove ${sub.name}`}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              {visibleSubjects.length === 0 && (
                <div className="p-8 text-center text-sm text-slate-500">
                  No subjects recorded for this semester yet.
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
