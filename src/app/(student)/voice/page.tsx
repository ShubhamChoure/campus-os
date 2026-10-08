'use client';

import { useState } from 'react';
import { issues as demoIssues } from '@/lib/data';
import { getIssues, getMyVotes, reportIssue, toggleVote, useQuery, useUser } from '@/lib/db';
import { Megaphone, MessageSquare, ThumbsUp, Filter, Loader2, Tag, AlertCircle } from 'lucide-react';
import Link from 'next/link';

export default function VoicePage() {
  const [filter, setFilter] = useState('All');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [classifying, setClassifying] = useState(false);
  const [classification, setClassification] = useState<any>(null);

  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const { user } = useUser();
  const { data: issues, setData: setIssues } = useQuery(getIssues, demoIssues);
  const { data: myVotes, setData: setMyVotes } = useQuery(getMyVotes, new Set<string>(), [user?.id]);

  const handleSubmit = async () => {
    if (!user) return setMessage({ ok: false, text: 'Please sign in to report an issue.' });
    setSubmitting(true);
    setMessage(null);
    try {
      const issue = await reportIssue({
        title,
        description,
        category: classification?.category,
        severity: classification?.severity,
        assignedTo: classification?.suggestedDepartment,
      });
      setIssues([issue, ...issues]);
      setTitle('');
      setDescription('');
      setClassification(null);
      setMessage({ ok: true, text: 'Issue submitted. Thanks for speaking up!' });
    } catch (e: any) {
      setMessage({ ok: false, text: e.message ?? 'Could not submit issue.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleVote = async (id: string) => {
    if (!user) return setMessage({ ok: false, text: 'Please sign in to vote.' });
    const voted = myVotes.has(id);
    const next = new Set(myVotes);
    if (voted) next.delete(id); else next.add(id);
    setMyVotes(next);
    setIssues(issues.map(i => (i.id === id ? { ...i, upvotes: i.upvotes + (voted ? -1 : 1) } : i)));
    try {
      await toggleVote(id, voted);
    } catch (e: any) {
      setMyVotes(myVotes);
      setIssues(issues);
      setMessage({ ok: false, text: e.message ?? 'Vote failed.' });
    }
  };

  const filteredIssues = filter === 'All' 
    ? issues 
    : issues.filter(issue => issue.status === filter);

  const handleClassify = async () => {
    if (!title || !description) return;
    setClassifying(true);
    try {
      const res = await fetch('/api/ai/classify-issue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description })
      });
      if (res.ok) {
        const json = await res.json();
        setClassification(json.data ?? json);
      } else {
        // Fallback for demo
        setClassification({ category: 'Other', severity: 'Medium', suggestedDepartment: 'Student Affairs' });
      }
    } catch (e) {
      setClassification({ category: 'Other', severity: 'Medium', suggestedDepartment: 'Student Affairs' });
    } finally {
      setClassifying(false);
    }
  };

  const getStatusColor = (status: string) => {
    if (status === 'Open') return 'bg-red-100 text-red-700';
    if (status === 'In Progress') return 'bg-yellow-100 text-yellow-700';
    return 'bg-green-100 text-green-700';
  };

  return (
    <div className="flex-1">

      <div className="px-4 py-8 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto space-y-8">
          
          <header>
            <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
              <Megaphone className="w-8 h-8 text-blue-600" /> Student Voice
            </h1>
            <p className="text-slate-500 mt-2">Report issues, vote on priorities, and track resolutions.</p>
          </header>

          {/* Report New Issue Form */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <h2 className="text-xl font-bold mb-4">Report New Issue</h2>
            <div className="space-y-4">
              <input 
                type="text" 
                placeholder="Issue Title" 
                className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                value={title}
                onChange={e => setTitle(e.target.value)}
              />
              <textarea 
                placeholder="Describe the issue in detail..." 
                className="w-full p-3 border border-slate-300 rounded-lg h-32 resize-none focus:ring-2 focus:ring-blue-500 outline-none"
                value={description}
                onChange={e => setDescription(e.target.value)}
              ></textarea>
              
              <div className="flex gap-4 items-start">
                <button 
                  onClick={handleClassify}
                  disabled={classifying || !title || !description}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-lg font-medium flex items-center gap-2 disabled:opacity-50"
                >
                  {classifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Tag className="w-4 h-4" />}
                  Smart Triage
                </button>
                
                {classification && (
                  <div className="flex-1 bg-blue-50 border border-blue-100 p-3 rounded-lg flex flex-wrap gap-4 text-sm">
                    <div><span className="text-slate-500">Category:</span> <span className="font-semibold text-blue-900">{classification.category}</span></div>
                    <div><span className="text-slate-500">Severity:</span> <span className="font-semibold text-red-600">{classification.severity}</span></div>
                    <div><span className="text-slate-500">Department:</span> <span className="font-semibold text-blue-900">{classification.suggestedDepartment}</span></div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-4 pt-2 border-t border-slate-100">
                <p className={`text-sm ${message?.ok ? 'text-emerald-600' : 'text-red-600'}`}>{message?.text}</p>
                <button
                  onClick={handleSubmit}
                  disabled={submitting || !title || !description}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium disabled:opacity-50 flex items-center gap-2"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />} Submit Issue
                </button>
              </div>
            </div>
          </div>

          {/* Issues List */}
          <div>
            <div className="flex flex-wrap gap-3 items-center justify-between mb-6">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-slate-600" /> Recent Issues
              </h2>
              <div className="flex gap-2">
                {['All', 'Open', 'In Progress', 'Resolved'].map(f => (
                  <button 
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${filter === f ? 'bg-slate-800 text-white' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'}`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4">
              {filteredIssues.map(issue => (
                <div key={issue.id} className="bg-white p-5 sm:p-6 rounded-xl shadow-sm border border-slate-200 flex gap-4 sm:gap-6">
                  <div className="flex flex-col items-center gap-1 min-w-16">
                    <button
                      onClick={() => handleVote(issue.id)}
                      aria-pressed={myVotes.has(issue.id)}
                      className={`p-2 rounded-lg transition-colors ${myVotes.has(issue.id) ? 'bg-blue-600 text-white' : 'bg-slate-50 hover:bg-blue-50 hover:text-blue-600 text-slate-500'}`}
                    >
                      <ThumbsUp className="w-5 h-5" />
                    </button>
                    <span className="font-bold text-slate-700">{issue.upvotes}</span>
                  </div>
                  
                  <div className="flex-1">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="text-lg font-bold text-slate-900">{issue.title}</h3>
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${getStatusColor(issue.status)}`}>
                        {issue.status}
                      </span>
                    </div>
                    <p className="text-slate-600 mb-4">{issue.description}</p>
                    
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
                      <span className="bg-slate-100 px-2 py-1 rounded-md">{issue.category}</span>
                      <span>•</span>
                      <span>{issue.date}</span>
                      {issue.assignedTo && (
                        <>
                          <span>•</span>
                          <span>Assigned to: <span className="font-medium text-slate-700">{issue.assignedTo}</span></span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              {filteredIssues.length === 0 && (
                <div className="text-center p-8 text-slate-500 bg-white rounded-xl border border-slate-200">
                  No issues found for this filter.
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
