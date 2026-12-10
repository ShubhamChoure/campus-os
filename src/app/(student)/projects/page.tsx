'use client';

import { useState } from 'react';
import {
  FolderKanban,
  Briefcase,
  CheckCircle2,
  Clock,
  Circle,
  Plus,
  GitBranch,
  UserCheck,
} from 'lucide-react';
import {
  useCampusOps,
  toggleMilestoneStatus,
  addProjectMilestone,
  addInternship,
  updateInternshipStatus,
  type InternshipRecord,
} from '@/lib/campus-store';
import { calculateProjectCompletion } from '@/lib/campus-ops';
import { canManageWorkflows } from '@/lib/roles';
import { useActiveRole } from '@/lib/role-store';

export default function ProjectsAndInternshipsPage() {
  const ops = useCampusOps();
  const { role: activeRole } = useActiveRole();
  const canApproveCredits = canManageWorkflows(activeRole);
  const completion = calculateProjectCompletion(ops.milestones);

  // Add Milestone form
  const [msPhase, setMsPhase] = useState('');
  const [msDueDate, setMsDueDate] = useState('2027-03-10');
  const [msDeliverable, setMsDeliverable] = useState('');

  // Add Internship form
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [mentor, setMentor] = useState('');
  const [duration, setDuration] = useState('');
  const [stipend, setStipend] = useState('');

  const handleAddMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!msPhase.trim() || !msDeliverable.trim()) return;
    addProjectMilestone({
      phase: msPhase.trim(),
      dueDate: msDueDate,
      status: 'Pending',
      deliverable: msDeliverable.trim(),
    });
    setMsPhase('');
    setMsDeliverable('');
  };

  const handleAddInternship = (e: React.FormEvent) => {
    e.preventDefault();
    if (!company.trim() || !role.trim()) return;
    addInternship({
      company: company.trim(),
      role: role.trim(),
      mentor: mentor.trim() || 'Industry Mentor',
      duration: duration.trim() || '8 weeks',
      stipend: stipend.trim() || 'Academic Credits',
      status: 'Applied',
    });
    setCompany('');
    setRole('');
    setMentor('');
    setDuration('');
    setStipend('');
  };

  return (
    <div className="flex-1 px-4 py-8 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        <header className="border-b border-slate-200 pb-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
            BE Capstone &amp; Industrial Training
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 mt-1">
            Final-Year Project &amp; Internship Hub
          </h1>
          <p className="text-slate-600 mt-1 text-sm">
            Track capstone engineering milestones, faculty guide sign-offs, and academic-credit internships.
          </p>
        </header>

        {/* Capstone Project Header Card */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {ops.projectMeta.domain}
              </p>
              <h2 className="text-xl font-bold text-slate-900">{ops.projectMeta.title}</h2>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-600 pt-1">
                <span className="inline-flex items-center gap-1.5">
                  <UserCheck className="h-3.5 w-3.5 text-blue-600" /> Guide: {ops.projectMeta.guide}
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono">
                  <GitBranch className="h-3.5 w-3.5 text-slate-500" /> {ops.projectMeta.repoUrl}
                </span>
              </div>
              <p className="text-xs text-slate-500">Team: {ops.projectMeta.team}</p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 shrink-0 min-w-44">
              <p className="text-xs font-medium text-slate-500">Capstone Completion</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                {completion.percent}%
              </p>
              <p className="text-xs text-slate-600 mt-0.5 font-mono tabular-nums">
                {completion.completed}/{completion.total} phases done
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>Active Phase: <strong className="text-slate-900">{completion.activePhase}</strong></span>
              <span className="font-mono tabular-nums">{completion.percent}%</span>
            </div>
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 transition-all duration-300"
                style={{ width: `${completion.percent}%` }}
              />
            </div>
          </div>
        </section>

        {/* Milestones Grid */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FolderKanban className="h-5 w-5 text-blue-600" />
                <h2 className="text-base font-bold text-slate-900">Capstone Milestones &amp; Reviews</h2>
              </div>
              <span className="text-xs text-slate-500">Click status to advance</span>
            </div>
            <div className="divide-y divide-slate-200">
              {ops.milestones.map((ms) => (
                <div key={ms.id} className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">{ms.phase}</h3>
                    <p className="text-xs text-slate-600 mt-0.5">{ms.deliverable}</p>
                    <p className="text-xs font-mono text-slate-500 mt-1">Target: {ms.dueDate}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleMilestoneStatus(ms.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors shrink-0 self-start sm:self-center ${
                      ms.status === 'Completed'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                        : ms.status === 'In Progress'
                          ? 'bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100'
                          : 'bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {ms.status === 'Completed' ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : ms.status === 'In Progress' ? (
                      <Clock className="h-3.5 w-3.5" />
                    ) : (
                      <Circle className="h-3.5 w-3.5" />
                    )}
                    {ms.status}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Add Milestone Form */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 self-start">
            <h2 className="text-base font-bold text-slate-900 mb-3">Add Capstone Milestone</h2>
            <form onSubmit={handleAddMilestone} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phase Title</label>
                <input
                  type="text"
                  required
                  value={msPhase}
                  onChange={(e) => setMsPhase(e.target.value)}
                  placeholder="e.g. 06. Load Testing & Security Audit"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Deliverable</label>
                <input
                  type="text"
                  required
                  value={msDeliverable}
                  onChange={(e) => setMsDeliverable(e.target.value)}
                  placeholder="e.g. Benchmark Report & Presentation"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Due Date</label>
                <input
                  type="date"
                  required
                  value={msDueDate}
                  onChange={(e) => setMsDueDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 px-4 py-2 text-sm font-medium text-white transition-colors"
              >
                <Plus className="h-4 w-4" /> Add Milestone
              </button>
            </form>
          </div>
        </section>

        {/* Industrial Internships */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Briefcase className="h-5 w-5 text-blue-600" />
                <h2 className="text-base font-bold text-slate-900">Industrial Internships &amp; Credits</h2>
              </div>
              <span className="text-xs font-mono text-slate-500">{ops.internships.length} logged</span>
            </div>
            <div className="divide-y divide-slate-200">
              {ops.internships.map((item) => (
                <div key={item.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h3 className="font-semibold text-slate-900 text-sm">
                      {item.role} · <span className="text-blue-700">{item.company}</span>
                    </h3>
                    <p className="text-xs text-slate-600">
                      Mentor: {item.mentor} · {item.duration}
                    </p>
                    <p className="text-xs font-mono text-slate-500">{item.stipend}</p>
                  </div>
                  <select
                    aria-label={`Status for ${item.company}`}
                    value={item.status}
                    disabled={!canApproveCredits && item.status === 'Credits Approved'}
                    onChange={(e) => {
                      const next = e.target.value as InternshipRecord['status'];
                      if (next === 'Credits Approved' && !canApproveCredits) return;
                      updateInternshipStatus(item.id, next);
                    }}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-emerald-50 disabled:text-emerald-700 disabled:border-emerald-200 shrink-0"
                  >
                    <option value="Applied">Applied</option>
                    <option value="Ongoing">Ongoing</option>
                    <option value="Completed">Completed</option>
                    {(canApproveCredits || item.status === 'Credits Approved') && (
                      <option value="Credits Approved">Credits Approved</option>
                    )}
                  </select>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 self-start">
            <h2 className="text-base font-bold text-slate-900 mb-3">Log Internship</h2>
            <form onSubmit={handleAddInternship} className="space-y-3">
              <input
                type="text"
                required
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Company / Lab Name"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input
                type="text"
                required
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="Role (e.g. Backend Engineering Intern)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input
                type="text"
                value={mentor}
                onChange={(e) => setMentor(e.target.value)}
                placeholder="Industry / Faculty Mentor"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="Duration (e.g. 8 wks)"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="text"
                  value={stipend}
                  onChange={(e) => setStipend(e.target.value)}
                  placeholder="Stipend / Credits"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors"
              >
                <Plus className="h-4 w-4" /> Save Internship
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
