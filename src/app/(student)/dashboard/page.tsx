'use client';

import Link from 'next/link';
import { useSyncExternalStore } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  BookOpenCheck,
  Check,
  FileCheck2,
  Plus,
  Scale,
  Target,
  ThumbsUp,
  Users,
} from 'lucide-react';
import { calculateCgpa } from '@/lib/capstone-engine';
import * as demo from '@/lib/data';
import {
  displayName,
  getColleges,
  getEvents,
  getIssues,
  getMyClubIds,
  isSupabaseConfigured,
  toggleEventRsvp,
  useQuery,
  useUser,
  useWorkspace,
} from '@/lib/db';
import { calculateRoiScore, getGreetingForHour } from '@/lib/helpers';
import { filterNotificationsForRole, useCampusOps } from '@/lib/campus-store';
import { calculateNoDuesProgress, computeWorkflowMetrics } from '@/lib/campus-ops';
import { canManageAdminApprovals } from '@/lib/roles';
import { useActiveRole } from '@/lib/role-store';

const emptySubscribe = () => () => {};

export default function DashboardPage() {
  const { user } = useUser();
  const { role } = useActiveRole();
  const workspace = useWorkspace();
  const ops = useCampusOps();
  const { data: events } = useQuery(getEvents, demo.events);
  const { data: issues } = useQuery(getIssues, demo.issues);
  const { data: colleges } = useQuery(getColleges, demo.colleges, [workspace.customColleges.length]);
  const { data: myClubs } = useQuery(getMyClubIds, new Set<string>(), [user?.id, workspace.joinedClubIds.length]);

  const isClient = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const today = isClient
    ? (() => {
        const now = new Date();
        return {
          date: now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }),
          greeting: getGreetingForHour(now.getHours()),
        };
      })()
    : null;

  const rsvpedSet = new Set(workspace.rsvpedEventIds);
  const openIssues = issues.filter((i) => i.status !== 'Resolved').length;
  const shortlistedColleges = colleges.filter((c) => workspace.shortlistedCollegeIds.includes(c.id));
  const cgpaSummary = calculateCgpa(workspace.academicSubjects);
  const prepCompleted = workspace.prepTopics.reduce((sum, t) => sum + t.completed, 0);
  const prepTotal = workspace.prepTopics.reduce((sum, t) => sum + t.total, 0);
  const prepPct = prepTotal > 0 ? Math.round((prepCompleted / prepTotal) * 100) : 0;

  const compareHref =
    shortlistedColleges.length >= 2
      ? `/compare?c1=${shortlistedColleges[0].id}&c2=${shortlistedColleges[1].id}${
          shortlistedColleges[2] ? `&c3=${shortlistedColleges[2].id}` : ''
        }`
      : '/compare';

  const noDuesProgress = calculateNoDuesProgress(ops.noDues);

  const stats = [
    { label: 'Live CGPA', value: cgpaSummary.cgpa.toFixed(2), href: '/academics', icon: BookOpenCheck, accent: 'text-blue-600' },
    { label: 'Placement Prep', value: `${prepPct}%`, href: '/placements', icon: Target, accent: 'text-emerald-600' },
    { label: 'No-Dues Cleared', value: `${noDuesProgress.cleared}/${noDuesProgress.total}`, href: '/documents', icon: FileCheck2, accent: 'text-indigo-600' },
    { label: 'My Clubs · Issues', value: `${myClubs.size} / ${openIssues}`, href: '/clubs', icon: Users, accent: 'text-amber-600' },
  ];

  const getStatusClass = (status: demo.Issue['status']) => {
    if (status === 'Resolved') return 'text-emerald-700';
    if (status === 'In Progress') return 'text-blue-700';
    return 'text-amber-700';
  };

  if (role === 'prospective') {
    const unreadAlerts = filterNotificationsForRole(ops.notifications, 'prospective').filter((n) => !n.read).length;
    return (
      <div className="px-4 py-8 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-8">
          <header className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 border-b border-slate-200 pb-6">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-blue-600">
                MHT-CET Admissions Workspace · {today?.date ?? ''}
              </p>
              <h1 className="text-3xl font-bold tracking-tight text-slate-900 mt-1">
                {today?.greeting ?? 'Welcome'}, {displayName(user, workspace.profile.name)}
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                Target Percentile: <span className="font-mono font-semibold text-slate-700">{workspace.profile.percentile || '96.4'}%ile</span> · Track your shortlisted Maharashtra colleges and CAP Option Form.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/cap-predictor"
                className="inline-flex items-center px-3.5 py-2 border border-slate-300 text-sm font-medium rounded-lg text-slate-700 bg-white hover:bg-slate-50 transition-colors"
              >
                <Target className="h-4 w-4 mr-2 text-blue-600" /> CAP Option Builder
              </Link>
              <Link
                href="/discover"
                className="inline-flex items-center px-3.5 py-2 text-sm font-medium rounded-lg text-white bg-blue-600 hover:bg-blue-700 transition-colors"
              >
                <Plus className="h-4 w-4 mr-2" /> Explore Maharashtra Colleges
              </Link>
            </div>
          </header>

          {isSupabaseConfigured && !user && (
            <div className="bg-blue-50 border border-blue-200 text-blue-900 rounded-xl px-4 py-3 text-sm">
              <Link href="/login" className="font-semibold underline">
                Sign in
              </Link>{' '}
              to save your shortlisted campuses and CAP option form across devices.
            </div>
          )}

          {/* Prospective KPI Strip — only prospective-allowed routes */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Admissions metrics">
            {[
              { label: 'Shortlisted Campuses', value: shortlistedColleges.length, href: '/discover', icon: Bookmark, accent: 'text-blue-600' },
              { label: 'CAP Option Choices', value: workspace.capOptionForm.length, href: '/cap-predictor', icon: Target, accent: 'text-indigo-600' },
              { label: 'Compare Side-by-Side', value: `${Math.min(shortlistedColleges.length, 3)} Ready`, href: compareHref, icon: Scale, accent: 'text-emerald-600' },
              { label: 'Admission Alerts', value: unreadAlerts, href: '/notifications', icon: AlertCircle, accent: 'text-amber-600' },
            ].map(({ label, value, href, icon: Icon, accent }) => (
              <Link
                key={label}
                href={href}
                className="bg-white p-5 rounded-xl border border-slate-200 hover:border-slate-300 transition-colors group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium uppercase tracking-wider text-slate-500">{label}</span>
                  <Icon className={`h-4 w-4 ${accent}`} />
                </div>
                <p className="text-3xl font-bold font-mono tabular-nums text-slate-900 mt-3">{value}</p>
              </Link>
            ))}
          </section>

          {/* CAP Option Form Preview */}
          <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex justify-between items-center bg-slate-50/70">
              <div>
                <h2 className="font-bold text-slate-900">Saved CAP Option Form ({workspace.capOptionForm.length})</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Your priority-ordered MHT-CET DTE preferences ready for CAP rounds.
                </p>
              </div>
              <Link
                href="/cap-predictor"
                className="text-sm text-blue-600 hover:text-blue-700 font-medium inline-flex items-center"
              >
                Edit Option Form <ArrowRight className="h-4 w-4 ml-1" />
              </Link>
            </div>
            {workspace.capOptionForm.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {workspace.capOptionForm.slice(0, 6).map((opt, idx) => (
                  <div key={opt.id} className="px-6 py-3.5 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        <span className="font-mono text-slate-500 mr-2">#{idx + 1}</span>
                        {opt.collegeName}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {opt.branch} · {opt.city} · {opt.category} Cutoff {opt.effectiveCutoff.toFixed(2)}%ile
                      </p>
                    </div>
                    <span className="font-mono text-xs font-semibold text-emerald-700 shrink-0">
                      {opt.probability}% chance
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 text-center text-sm text-slate-500">
                No CAP options saved yet.{' '}
                <Link href="/cap-predictor" className="text-blue-600 font-medium hover:underline">
                  Open the CAP Predictor
                </Link>{' '}
                to build your priority preference list.
              </div>
            )}
          </section>

          {/* Shortlisted Colleges */}
          <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap justify-between items-center gap-3 bg-slate-50/70">
              <div>
                <h2 className="font-bold text-slate-900">Shortlisted Colleges</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Track fees, placements, and reality checks for your target Maharashtra campuses.
                </p>
              </div>
              <div className="flex items-center gap-3">
                {shortlistedColleges.length >= 2 && (
                  <Link
                    href={compareHref}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 transition-colors"
                  >
                    <Scale className="h-3.5 w-3.5" /> Compare Shortlist
                  </Link>
                )}
                <Link
                  href="/discover"
                  className="text-sm text-blue-600 hover:text-blue-700 font-medium inline-flex items-center"
                >
                  Explore all <ArrowRight className="h-4 w-4 ml-1" />
                </Link>
              </div>
            </div>

            {shortlistedColleges.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {shortlistedColleges.map((college) => {
                  const roi = calculateRoiScore(college.fees, college.avgPackage);
                  return (
                    <div
                      key={college.id}
                      className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                    >
                      <div>
                        <h3 className="font-semibold text-slate-900 text-sm">{college.name}</h3>
                        <p className="text-xs text-slate-500 mt-1">
                          {college.city} · {college.type} · Reality{' '}
                          <span className="font-mono tabular-nums font-semibold text-slate-700">
                            {college.realityScore}/100
                          </span>{' '}
                          · Avg{' '}
                          <span className="font-mono tabular-nums font-semibold text-slate-700">
                            ₹{college.avgPackage}L
                          </span>{' '}
                          · 4-Yr ROI{' '}
                          <span className="font-mono tabular-nums font-semibold text-emerald-700">{roi}x</span>
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <Link
                          href={`/college/${college.id}/reality-check`}
                          className="text-xs font-medium text-blue-600 hover:text-blue-700"
                        >
                          Reality Check
                        </Link>
                        <span className="text-slate-300">|</span>
                        <Link
                          href={`/compare?c1=${college.id}`}
                          className="text-xs font-medium text-slate-600 hover:text-slate-900"
                        >
                          Compare
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-6 text-center text-sm text-slate-500">
                No colleges shortlisted yet.{' '}
                <Link href="/discover" className="text-blue-600 font-medium hover:underline">
                  Browse the catalog
                </Link>{' '}
                to bookmark campuses.
              </div>
            )}
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        <header className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500 h-4">
              {today?.date ?? ''}
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 mt-1">
              {today?.greeting ?? 'Welcome'}, {displayName(user, workspace.profile.name)}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              {workspace.profile.branch} · {workspace.profile.college} · {workspace.profile.year}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/voice"
              className="inline-flex items-center px-3.5 py-2 border border-slate-300 text-sm font-medium rounded-lg text-slate-700 bg-white hover:bg-slate-50 transition-colors"
            >
              <AlertCircle className="h-4 w-4 mr-2 text-slate-500" /> Report Issue
            </Link>
            <Link
              href="/clubs"
              className="inline-flex items-center px-3.5 py-2 text-sm font-medium rounded-lg text-white bg-blue-600 hover:bg-blue-700 transition-colors"
            >
              <Plus className="h-4 w-4 mr-2" /> Explore Clubs
            </Link>
          </div>
        </header>

        {isSupabaseConfigured && !user && (
          <div className="bg-blue-50 border border-blue-200 text-blue-900 rounded-xl px-4 py-3 text-sm">
            <Link href="/login" className="font-semibold underline">
              Sign in
            </Link>{' '}
            to sync your clubs, issues, and votes across devices.
          </div>
        )}

        {/* KPI Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Workspace metrics">
          {stats.map(({ label, value, href, icon: Icon, accent }) => (
            <Link
              key={label}
              href={href}
              className="bg-white p-5 rounded-xl border border-slate-200 hover:border-slate-300 transition-colors group"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-slate-500">{label}</span>
                <Icon className={`h-4 w-4 ${accent}`} />
              </div>
              <p className="text-3xl font-bold font-mono tabular-nums text-slate-900 mt-3">{value}</p>
            </Link>
          ))}
        </section>

        {/* Campus Operations Quick Hub */}
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3" aria-label="Campus operations modules">
          {[
            {
              title: 'Docs, Dues & Fees',
              meta: `No-Dues ${calculateNoDuesProgress(ops.noDues).cleared}/${ops.noDues.length}`,
              href: '/documents',
            },
            {
              title: 'Capstone & Interns',
              meta: `${ops.milestones.filter((m) => m.status === 'Completed').length}/${ops.milestones.length} phases`,
              href: '/projects',
            },
            {
              title: 'Forms & Workflows',
              meta: `${computeWorkflowMetrics(ops.workflows).pending} pending`,
              href: '/forms',
            },
            {
              title: 'Services & Welfare',
              meta: `${ops.serviceBookings.length} active bookings`,
              href: '/services',
            },
            canManageAdminApprovals(role)
              ? {
                  title: 'Admin Console',
                  meta: `${ops.notifications.filter((n) => !n.read).length} unread alerts`,
                  href: '/admin',
                }
              : {
                  title: 'Skill Passport & ID',
                  meta: `${ops.notifications.filter((n) => !n.read).length} unread alerts`,
                  href: '/profile',
                },
          ].map((card) => (
            <Link
              key={card.href}
              href={card.href}
              className="bg-white border border-slate-200 hover:border-blue-300 rounded-xl px-4 py-3 transition-colors flex flex-col justify-between gap-1"
            >
              <span className="text-xs font-bold text-slate-900">{card.title}</span>
              <span className="text-[11px] font-mono text-slate-500">{card.meta}</span>
            </Link>
          ))}
        </section>

        {/* Events & Issues */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <section
            id="campus-today"
            className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex justify-between items-center bg-slate-50/70">
              <div>
                <h2 className="font-bold text-slate-900">Your Campus Today</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  <span className="font-mono tabular-nums">{workspace.rsvpedEventIds.length}</span> of{' '}
                  <span className="font-mono tabular-nums">{events.length}</span> RSVP&apos;d
                </p>
              </div>
              <Link
                href="/clubs"
                className="text-sm text-blue-600 hover:text-blue-700 font-medium inline-flex items-center"
              >
                All clubs <ArrowRight className="h-4 w-4 ml-1" />
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {events.slice(0, 5).map((event) => {
                const going = rsvpedSet.has(event.id);
                return (
                  <div
                    key={event.id}
                    className="px-6 py-4 hover:bg-slate-50/70 transition-colors flex items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="bg-slate-100 rounded-lg w-10 h-10 flex items-center justify-center text-lg shrink-0">
                        {event.icon}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-semibold text-slate-900 text-sm truncate">{event.name}</h3>
                        <p className="text-xs text-slate-500 mt-1">
                          <span className="font-mono tabular-nums text-slate-700">{event.time}</span> ·{' '}
                          {event.location} · {event.club}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleEventRsvp(event.id, event.name)}
                      aria-pressed={going}
                      aria-label={going ? `Cancel RSVP for ${event.name}` : `RSVP to ${event.name}`}
                      className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors inline-flex items-center gap-1.5 ${
                        going
                          ? 'bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {going ? (
                        <>
                          <Check className="h-3.5 w-3.5" /> Going
                        </>
                      ) : (
                        'RSVP'
                      )}
                    </button>
                  </div>
                );
              })}
              {events.length === 0 && (
                <div className="p-6 text-center text-sm text-slate-500">No events scheduled for today.</div>
              )}
            </div>
          </section>

          <section className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex justify-between items-center bg-slate-50/70">
              <div>
                <h2 className="font-bold text-slate-900">Recent Issues</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  <span className="font-mono tabular-nums">{openIssues}</span> open across campus
                </p>
              </div>
              <Link
                href="/voice"
                className="text-sm text-blue-600 hover:text-blue-700 font-medium inline-flex items-center"
              >
                Campus Voice <ArrowRight className="h-4 w-4 ml-1" />
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {issues.slice(0, 5).map((issue) => (
                <div key={issue.id} className="px-6 py-4">
                  <div className="flex justify-between items-start gap-3">
                    <h3 className="font-semibold text-slate-900 text-sm">{issue.title}</h3>
                    <span className={`text-xs font-semibold shrink-0 ${getStatusClass(issue.status)}`}>
                      {issue.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1.5 flex items-center gap-2">
                    <span className="inline-flex items-center font-mono tabular-nums text-slate-700 font-medium">
                      <ThumbsUp className="h-3 w-3 mr-1 text-slate-400" />
                      {issue.upvotes}
                    </span>
                    <span>·</span>
                    <span>{issue.category}</span>
                    {issue.assignedTo && (
                      <>
                        <span>·</span>
                        <span>{issue.assignedTo}</span>
                      </>
                    )}
                  </p>
                </div>
              ))}
              {issues.length === 0 && (
                <div className="p-6 text-center text-sm text-slate-500">No recent issues reported.</div>
              )}
            </div>
          </section>
        </div>

        {/* Shortlisted Colleges */}
        <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap justify-between items-center gap-3 bg-slate-50/70">
            <div>
              <h2 className="font-bold text-slate-900">Shortlisted Colleges</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Track fees, placements, and reality checks for your target campuses.
              </p>
            </div>
            <div className="flex items-center gap-3">
              {shortlistedColleges.length >= 2 && (
                <Link
                  href={compareHref}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 transition-colors"
                >
                  <Scale className="h-3.5 w-3.5" /> Compare Shortlist
                </Link>
              )}
              <Link
                href="/discover"
                className="text-sm text-blue-600 hover:text-blue-700 font-medium inline-flex items-center"
              >
                Explore all <ArrowRight className="h-4 w-4 ml-1" />
              </Link>
            </div>
          </div>

          {shortlistedColleges.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {shortlistedColleges.map((college) => {
                const roi = calculateRoiScore(college.fees, college.avgPackage);
                return (
                  <div
                    key={college.id}
                    className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                  >
                    <div>
                      <h3 className="font-semibold text-slate-900 text-sm">{college.name}</h3>
                      <p className="text-xs text-slate-500 mt-1">
                        {college.city} · {college.type} · Reality{' '}
                        <span className="font-mono tabular-nums font-semibold text-slate-700">
                          {college.realityScore}/100
                        </span>{' '}
                        · Avg{' '}
                        <span className="font-mono tabular-nums font-semibold text-slate-700">
                          ₹{college.avgPackage}L
                        </span>{' '}
                        · 4-Yr ROI{' '}
                        <span className="font-mono tabular-nums font-semibold text-emerald-700">{roi}x</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <Link
                        href={`/college/${college.id}/reality-check`}
                        className="text-xs font-medium text-blue-600 hover:text-blue-700"
                      >
                        Reality Check
                      </Link>
                      <span className="text-slate-300">|</span>
                      <Link
                        href={`/compare?c1=${college.id}`}
                        className="text-xs font-medium text-slate-600 hover:text-slate-900"
                      >
                        Compare
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-6 text-center text-sm text-slate-500">
              No colleges shortlisted yet.{' '}
              <Link href="/discover" className="text-blue-600 font-medium hover:underline">
                Browse the catalog
              </Link>{' '}
              to bookmark campuses.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
