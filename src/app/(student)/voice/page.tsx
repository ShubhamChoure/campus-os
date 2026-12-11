'use client';

import { useState } from 'react';
import { issues as demoIssues, type Issue } from '@/lib/data';
import {
  getIssues,
  getMyVotes,
  reportIssue,
  toggleVote,
  updateIssueStatus,
  useQuery,
  useUser,
} from '@/lib/db';
import type { IssueClassification } from '@/lib/ai';
import { getErrorMessage } from '@/lib/helpers';
import { canManageWorkflows } from '@/lib/roles';
import { useActiveRole } from '@/lib/role-store';
import { Loader2, Megaphone, MessageSquare, RefreshCw, Search, Tag, ThumbsUp } from 'lucide-react';

const ISSUE_CATEGORIES: Issue['category'][] = [
  'Infrastructure',
  'Academic',
  'Hostel',
  'Canteen',
  'Transport',
  'Other',
];

const STATUS_CYCLE: Record<Issue['status'], Issue['status']> = {
  Open: 'In Progress',
  'In Progress': 'Resolved',
  Resolved: 'Open',
};

export default function VoicePage() {
  const [statusFilter, setStatusFilter] = useState<'All' | Issue['status']>('All');
  const [categoryFilter, setCategoryFilter] = useState<'All' | Issue['category']>('All');
  const [sortBy, setSortBy] = useState<'upvotes' | 'newest'>('upvotes');
  const [search, setSearch] = useState('');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<Issue['category']>('Infrastructure');
  const [classifying, setClassifying] = useState(false);
  const [classification, setClassification] = useState<IssueClassification | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const { user } = useUser();
  const { role } = useActiveRole();
  const canUpdateStatus = canManageWorkflows(role);
  const { data: issues, setData: setIssues } = useQuery(getIssues, demoIssues);
  const { data: myVotes, setData: setMyVotes } = useQuery(getMyVotes, new Set<string>(), [user?.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;
    setSubmitting(true);
    setMessage(null);
    try {
      const issue = await reportIssue({
        title: title.trim(),
        description: description.trim(),
        category: classification?.category ?? category,
        severity: classification?.severity,
        assignedTo: classification?.suggestedDepartment,
      });
      setIssues([issue, ...issues]);
      if (!user) {
        const nextVotes = new Set(myVotes);
        nextVotes.add(issue.id);
        setMyVotes(nextVotes);
      }
      setTitle('');
      setDescription('');
      setCategory('Infrastructure');
      setClassification(null);
      setMessage({
        ok: true,
        text: user
          ? 'Issue submitted and synced to Supabase campus board.'
          : 'Issue submitted and added to your campus board.',
      });
    } catch (e: unknown) {
      setMessage({ ok: false, text: getErrorMessage(e, 'Could not submit issue.') });
    } finally {
      setSubmitting(false);
    }
  };

  const handleVote = async (id: string) => {
    const voted = myVotes.has(id);
    const next = new Set(myVotes);
    if (voted) next.delete(id);
    else next.add(id);
    setMyVotes(next);
    setIssues(issues.map((i) => (i.id === id ? { ...i, upvotes: Math.max(0, i.upvotes + (voted ? -1 : 1)) } : i)));
    try {
      await toggleVote(id, voted);
    } catch (e: unknown) {
      setMyVotes(myVotes);
      setIssues(issues);
      setMessage({ ok: false, text: getErrorMessage(e, 'Vote failed.') });
    }
  };

  const handleCycleStatus = async (issue: Issue) => {
    const nextStatus = STATUS_CYCLE[issue.status];
    const previous = issues;
    setIssues(issues.map((i) => (i.id === issue.id ? { ...i, status: nextStatus } : i)));
    try {
      await updateIssueStatus(issue.id, nextStatus);
    } catch (e: unknown) {
      setIssues(previous);
      setMessage({ ok: false, text: getErrorMessage(e, 'Status update failed.') });
    }
  };

  const handleClassify = async () => {
    if (!title.trim() || !description.trim()) return;
    setClassifying(true);
    setMessage(null);
    try {
      const res = await fetch('/api/ai/classify-issue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description }),
      });
      const json = (await res.json()) as { success?: boolean; data?: IssueClassification; error?: string };
      if (res.ok && json.data) {
        setClassification(json.data);
        setCategory(json.data.category);
      } else {
        setClassification(null);
        setMessage({ ok: false, text: json.error ?? 'Auto-categorize is unavailable right now.' });
      }
    } catch {
      setClassification(null);
      setMessage({ ok: false, text: 'Could not auto-categorize right now. Select a category manually and submit.' });
    } finally {
      setClassifying(false);
    }
  };

  const query = search.trim().toLowerCase();
  const filteredIssues = issues
    .filter((issue) => {
      if (statusFilter !== 'All' && issue.status !== statusFilter) return false;
      if (categoryFilter !== 'All' && issue.category !== categoryFilter) return false;
      if (query) {
        const hay = `${issue.title} ${issue.description} ${issue.category} ${issue.assignedTo ?? ''}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'upvotes') return b.upvotes - a.upvotes;
      return b.date.localeCompare(a.date);
    });

  const getStatusClass = (status: Issue['status']) => {
    if (status === 'Open') return 'text-amber-700';
    if (status === 'In Progress') return 'text-blue-700';
    return 'text-emerald-700';
  };

  return (
    <div className="flex-1">
      <div className="px-4 py-8 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto space-y-8">
          <header className="border-b border-slate-200 pb-6">
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 flex items-center gap-3">
              <Megaphone className="w-7 h-7 text-blue-600" /> Campus Voice
            </h1>
            <p className="text-sm text-slate-500 mt-1.5">
              Report campus issues, upvote shared priorities, and track resolution status.
            </p>
          </header>

          {/* Report New Issue Form */}
          <form onSubmit={handleSubmit} className="bg-white p-6 rounded-xl border border-slate-200 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-slate-900">Report a Campus Issue</h2>
              <span className="text-xs text-slate-500">Pick a category or use Auto-Categorize</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label htmlFor="issue-title" className="block text-xs font-medium text-slate-600 mb-1">
                  Issue Title
                </label>
                <input
                  id="issue-title"
                  type="text"
                  required
                  placeholder="e.g. Library 3rd floor AC not cooling"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="issue-category" className="block text-xs font-medium text-slate-600 mb-1">
                  Category
                </label>
                <select
                  id="issue-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as Issue['category'])}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  {ISSUE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="issue-description" className="block text-xs font-medium text-slate-600 mb-1">
                Details
              </label>
              <textarea
                id="issue-description"
                required
                placeholder="Describe where the issue is and how it affects students..."
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg h-28 resize-none focus:ring-2 focus:ring-blue-500 focus:outline-none"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="flex flex-wrap gap-3 items-center">
              <button
                type="button"
                onClick={handleClassify}
                disabled={classifying || !title.trim() || !description.trim()}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-3.5 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-2 disabled:opacity-50 transition-colors"
              >
                {classifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Tag className="w-4 h-4" />}
                Auto-Categorize
              </button>

              {classification && (
                <div className="flex-1 bg-blue-50 border border-blue-200 px-3.5 py-2 rounded-lg flex flex-wrap gap-4 text-xs text-slate-700">
                  <span>
                    Category: <strong className="text-slate-900">{classification.category}</strong>
                  </span>
                  <span>
                    Severity: <strong className="text-red-700">{classification.severity}</strong>
                  </span>
                  <span>
                    Department: <strong className="text-slate-900">{classification.suggestedDepartment}</strong>
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100">
              <p className={`text-sm ${message?.ok ? 'text-emerald-700' : 'text-red-600'}`}>{message?.text}</p>
              <button
                type="submit"
                disabled={submitting || !title.trim() || !description.trim()}
                className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-lg text-sm font-medium disabled:opacity-50 inline-flex items-center gap-2 transition-colors"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />} Submit Issue
              </button>
            </div>
          </form>

          {/* Issues List & Filters */}
          <section className="space-y-4">
            <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-slate-500" />
                Reported Issues (<span className="font-mono tabular-nums">{filteredIssues.length}</span>)
              </h2>

              <div className="flex flex-wrap gap-1.5">
                {(['All', 'Open', 'In Progress', 'Resolved'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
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

            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search issues or departments..."
                  aria-label="Search issues"
                  className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as 'All' | Issue['category'])}
                aria-label="Filter by category"
                className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="All">All Categories</option>
                {ISSUE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'upvotes' | 'newest')}
                aria-label="Sort issues"
                className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="upvotes">Most Upvoted</option>
                <option value="newest">Newest First</option>
              </select>
            </div>

            <div className="grid gap-3">
              {filteredIssues.map((issue) => {
                const voted = myVotes.has(issue.id);
                return (
                  <article
                    key={issue.id}
                    className="bg-white p-5 rounded-xl border border-slate-200 flex gap-4 sm:gap-5"
                  >
                    <div className="flex flex-col items-center gap-1 min-w-12">
                      <button
                        type="button"
                        onClick={() => handleVote(issue.id)}
                        aria-pressed={voted}
                        aria-label={`Upvote ${issue.title}`}
                        className={`p-2 rounded-lg transition-colors ${
                          voted
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-50 border border-slate-200 hover:bg-blue-50 hover:text-blue-600 text-slate-600'
                        }`}
                      >
                        <ThumbsUp className="w-4 h-4" />
                      </button>
                      <span className="text-sm font-bold font-mono tabular-nums text-slate-800">{issue.upvotes}</span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap justify-between items-start gap-2 mb-1.5">
                        <h3 className="text-base font-bold text-slate-900">{issue.title}</h3>
                        {canUpdateStatus ? (
                          <button
                            type="button"
                            onClick={() => handleCycleStatus(issue)}
                            title="Click to update issue status"
                            className={`inline-flex items-center gap-1.5 text-xs font-semibold hover:underline ${getStatusClass(
                              issue.status
                            )}`}
                          >
                            {issue.status}
                            <RefreshCw className="w-3 h-3 opacity-60" />
                          </button>
                        ) : (
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs font-semibold ${getStatusClass(
                              issue.status
                            )}`}
                          >
                            {issue.status}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-slate-600 mb-3">{issue.description}</p>
                      <p className="text-xs text-slate-500">
                        <span className="font-medium text-slate-700">{issue.category}</span> ·{' '}
                        <span className="font-mono tabular-nums">{issue.date}</span>
                        {issue.assignedTo && (
                          <>
                            {' '}
                            · Assigned to <span className="font-medium text-slate-700">{issue.assignedTo}</span>
                          </>
                        )}
                      </p>
                    </div>
                  </article>
                );
              })}

              {filteredIssues.length === 0 && (
                <div className="text-center p-10 text-sm text-slate-500 bg-white rounded-xl border border-slate-200">
                  No issues match your current filters.
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
