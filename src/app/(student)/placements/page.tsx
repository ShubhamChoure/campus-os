'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  addPlacementDrive,
  removePlacementDrive,
  updatePlacementDriveStatus,
  updatePrepTopicProgress,
  useWorkspace,
} from '@/lib/db';
import { useActiveRole } from '@/lib/role-store';
import { canManageWorkflows } from '@/lib/roles';
import type { DriveStatus } from '@/lib/local-store';
import { calculateCgpa } from '@/lib/capstone-engine';
import {
  AlertCircle,
  CheckCircle2,
  Lock,
  Minus,
  Plus,
  Target,
  Trash2,
  X,
} from 'lucide-react';

const DRIVE_STATUSES: DriveStatus[] = ['Saved', 'Applied', 'OA Cleared', 'Interview', 'Offer'];
const STUDENT_DRIVE_STATUSES: DriveStatus[] = ['Saved', 'Applied', 'OA Cleared', 'Interview'];

export default function PlacementsPage() {
  const workspace = useWorkspace();
  const { role: activeRole } = useActiveRole();
  const isTnPAdmin = canManageWorkflows(activeRole);
  const topics = workspace.prepTopics;
  const drives = workspace.placementDrives;

  const cgpaSummary = useMemo(
    () => calculateCgpa(workspace.academicSubjects),
    [workspace.academicSubjects]
  );

  const [statusFilter, setStatusFilter] = useState<'All' | DriveStatus>('All');
  const [addingDrive, setAddingDrive] = useState(false);

  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [location, setLocation] = useState('Pune');
  const [ctcLpa, setCtcLpa] = useState('14.0');
  const [minCgpa, setMinCgpa] = useState('7.5');
  const [deadline, setDeadline] = useState('2027-01-15');
  const [notes, setNotes] = useState('');

  const totalCompleted = topics.reduce((sum, t) => sum + t.completed, 0);
  const totalTarget = topics.reduce((sum, t) => sum + t.total, 0);
  const readinessPct = totalTarget > 0 ? Math.round((totalCompleted / totalTarget) * 100) : 0;

  const eligibleDrivesCount = drives.filter((d) => cgpaSummary.cgpa >= d.minCgpa).length;
  const activeDrivesCount = drives.filter((d) => d.status !== 'Saved').length;
  const highestCtc = drives.length > 0 ? Math.max(...drives.map((d) => d.ctcLpa)) : 0;

  const visibleDrives =
    statusFilter === 'All' ? drives : drives.filter((d) => d.status === statusFilter);

  const handleAddDrive = (e: React.FormEvent) => {
    e.preventDefault();
    if (!company.trim() || !role.trim()) return;
    addPlacementDrive({
      company: company.trim(),
      role: role.trim(),
      location: location.trim() || 'Pune',
      ctcLpa: Math.max(0, Number(ctcLpa) || 0),
      minCgpa: Math.min(10, Math.max(0, Number(minCgpa) || 0)),
      deadline: deadline || '2027-01-15',
      status: 'Saved',
      notes: notes.trim() || undefined,
    });
    setCompany('');
    setRole('');
    setNotes('');
    setAddingDrive(false);
  };

  const getStatusClass = (status: DriveStatus) => {
    switch (status) {
      case 'Offer':
        return 'text-emerald-700';
      case 'Interview':
        return 'text-blue-700';
      case 'OA Cleared':
        return 'text-indigo-700';
      case 'Applied':
        return 'text-slate-800';
      default:
        return 'text-slate-500';
    }
  };

  return (
    <div className="flex-1">
      <div className="px-4 py-8 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto space-y-8">
          <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-slate-900 flex items-center gap-3">
                <Target className="w-7 h-7 text-blue-600" /> Placement Readiness &amp; Drive Tracker
              </h1>
              <p className="text-sm text-slate-500 mt-1.5">
                Track DSA and Core CS preparation alongside live campus recruitment drives and CGPA eligibility checks.
              </p>
            </div>
            {isTnPAdmin && (
              <button
                type="button"
                onClick={() => setAddingDrive((prev) => !prev)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors self-start sm:self-auto whitespace-nowrap"
              >
                {addingDrive ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                {addingDrive ? 'Cancel' : 'Add Campus Drive'}
              </button>
            )}
          </header>

          {/* KPI Strip */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Placement metrics">
            <div className="bg-white p-5 rounded-xl border border-slate-200">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Prep Readiness</p>
              <p className="text-3xl font-bold font-mono tabular-nums text-blue-700 mt-2">{readinessPct}%</p>
              <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                {totalCompleted}/{totalTarget} modules
              </p>
            </div>
            <div className="bg-white p-5 rounded-xl border border-slate-200">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Eligible Drives</p>
              <p className="text-3xl font-bold font-mono tabular-nums text-emerald-700 mt-2">
                {eligibleDrivesCount}
                <span className="text-sm font-normal text-slate-400"> / {drives.length}</span>
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                At live CGPA{' '}
                <Link href="/academics" className="font-mono font-semibold text-blue-600 hover:underline">
                  {cgpaSummary.cgpa.toFixed(2)}
                </Link>
              </p>
            </div>
            <div className="bg-white p-5 rounded-xl border border-slate-200">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Active Pipeline</p>
              <p className="text-3xl font-bold font-mono tabular-nums text-slate-900 mt-2">
                {activeDrivesCount}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">Applied or interviewing</p>
            </div>
            <div className="bg-white p-5 rounded-xl border border-slate-200">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Highest Target CTC</p>
              <p className="text-3xl font-bold font-mono tabular-nums text-slate-900 mt-2">
                ₹{highestCtc}L
              </p>
              <p className="text-xs text-slate-500 mt-0.5">Annual package (LPA)</p>
            </div>
          </section>

          {isTnPAdmin && addingDrive && (
            <form
              onSubmit={handleAddDrive}
              className="bg-white p-6 rounded-xl border border-slate-200 space-y-4"
            >
              <h2 className="text-base font-bold text-slate-900">Add Campus Recruitment Drive</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="drv-company" className="block text-xs font-medium text-slate-600 mb-1">
                    Company Name
                  </label>
                  <input
                    id="drv-company"
                    type="text"
                    required
                    placeholder="e.g. Mastercard"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label htmlFor="drv-role" className="block text-xs font-medium text-slate-600 mb-1">
                    Role
                  </label>
                  <input
                    id="drv-role"
                    type="text"
                    required
                    placeholder="e.g. Software Engineer I"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label htmlFor="drv-location" className="block text-xs font-medium text-slate-600 mb-1">
                    Location
                  </label>
                  <input
                    id="drv-location"
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label htmlFor="drv-ctc" className="block text-xs font-medium text-slate-600 mb-1">
                    CTC (LPA)
                  </label>
                  <input
                    id="drv-ctc"
                    type="number"
                    step="0.1"
                    min="0"
                    required
                    value={ctcLpa}
                    onChange={(e) => setCtcLpa(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label htmlFor="drv-cgpa" className="block text-xs font-medium text-slate-600 mb-1">
                    Min CGPA Cutoff
                  </label>
                  <input
                    id="drv-cgpa"
                    type="number"
                    step="0.1"
                    min="0"
                    max="10"
                    required
                    value={minCgpa}
                    onChange={(e) => setMinCgpa(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label htmlFor="drv-deadline" className="block text-xs font-medium text-slate-600 mb-1">
                    Application Deadline
                  </label>
                  <input
                    id="drv-deadline"
                    type="date"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <label htmlFor="drv-notes" className="block text-xs font-medium text-slate-600 mb-1">
                    Interview Notes / Prep Focus
                  </label>
                  <input
                    id="drv-notes"
                    type="text"
                    placeholder="e.g. Focus on DSA graphs, Java Spring Boot, and capstone project architecture"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setAddingDrive(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
                >
                  Save Drive
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: DSA & Core CS Readiness Matrix */}
            <section className="lg:col-span-5 bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/70">
                <h2 className="font-bold text-slate-900 text-sm">Technical Interview Prep Matrix</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Increment completed problem sets &amp; CS modules as you prepare.
                </p>
              </div>
              <div className="divide-y divide-slate-100">
                {topics.map((topic) => {
                  const pct = Math.round((topic.completed / Math.max(topic.total, 1)) * 100);
                  return (
                    <div key={topic.id} className="p-4 space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs text-slate-400 font-medium">{topic.domain}</p>
                          <p className="text-sm font-semibold text-slate-900">{topic.name}</p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => updatePrepTopicProgress(topic.id, topic.completed - 1)}
                            disabled={topic.completed <= 0}
                            aria-label={`Decrease progress for ${topic.name}`}
                            className="p-1 rounded border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="font-mono tabular-nums text-xs font-semibold text-slate-800 w-12 text-center">
                            {topic.completed}/{topic.total}
                          </span>
                          <button
                            type="button"
                            onClick={() => updatePrepTopicProgress(topic.id, topic.completed + 1)}
                            disabled={topic.completed >= topic.total}
                            aria-label={`Increase progress for ${topic.name}`}
                            className="p-1 rounded border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            pct >= 80 ? 'bg-emerald-600' : pct >= 50 ? 'bg-blue-600' : 'bg-amber-500'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Right: Campus Recruitment Drive Pipeline */}
            <section className="lg:col-span-7 bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/70 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-bold text-slate-900 text-sm">
                    Campus Recruitment Drives (
                    <span className="font-mono tabular-nums">{visibleDrives.length}</span>)
                  </h2>
                  <span className="text-xs text-slate-500">Auto-checked against your CGPA</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(['All', ...DRIVE_STATUSES] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setStatusFilter(status)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                        statusFilter === status
                          ? 'bg-slate-900 text-white'
                          : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              <div className="divide-y divide-slate-100">
                {visibleDrives.map((drive) => {
                  const eligible = cgpaSummary.cgpa >= drive.minCgpa;
                  return (
                    <article key={drive.id} className="p-5 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex items-baseline gap-2">
                            <h3 className="text-base font-bold text-slate-900">{drive.company}</h3>
                            <span className="font-mono tabular-nums text-sm font-bold text-emerald-700">
                              ₹{drive.ctcLpa} LPA
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5">
                            {drive.role} · {drive.location} · Deadline{' '}
                            <span className="font-mono tabular-nums">{drive.deadline}</span>
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {!isTnPAdmin && !eligible ? (
                            <span
                              title={`Minimum CGPA ${drive.minCgpa.toFixed(1)} required to apply`}
                              className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800"
                            >
                              <Lock className="w-3.5 h-3.5" /> Ineligible
                            </span>
                          ) : (
                            <select
                              aria-label={`Pipeline status for ${drive.company}`}
                              value={drive.status}
                              onChange={(e) => {
                                const next = e.target.value as DriveStatus;
                                if (!isTnPAdmin && next === 'Offer') return;
                                updatePlacementDriveStatus(drive.id, next);
                              }}
                              className={`rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500 ${getStatusClass(
                                drive.status
                              )}`}
                            >
                              {(isTnPAdmin ? DRIVE_STATUSES : STUDENT_DRIVE_STATUSES).map((st) => (
                                <option key={st} value={st} className="text-slate-900">
                                  {st}
                                </option>
                              ))}
                              {!isTnPAdmin && drive.status === 'Offer' && (
                                <option value="Offer" className="text-emerald-700">
                                  Offer (T&amp;P Verified)
                                </option>
                              )}
                            </select>
                          )}
                          {isTnPAdmin && (
                            <button
                              type="button"
                              onClick={() => removePlacementDrive(drive.id)}
                              aria-label={`Remove ${drive.company} drive`}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        {eligible ? (
                          <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Eligible (min CGPA {drive.minCgpa.toFixed(1)})
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                            <AlertCircle className="w-3.5 h-3.5" />
                            CGPA below {drive.minCgpa.toFixed(1)} cutoff
                          </span>
                        )}
                        {drive.notes && (
                          <>
                            <span className="text-slate-300">·</span>
                            <span className="text-slate-600">{drive.notes}</span>
                          </>
                        )}
                      </div>
                    </article>
                  );
                })}

                {visibleDrives.length === 0 && (
                  <div className="p-8 text-center text-sm text-slate-500">
                    No drives in this pipeline stage yet.
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
