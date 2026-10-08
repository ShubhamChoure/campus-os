'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Users, Calendar, AlertCircle, Award, Plus, ArrowRight, Flag, ThumbsUp } from 'lucide-react';
import * as demo from '@/lib/data';
import { getClubs, getEvents, getIssues, getSkills, getMyClubIds, useQuery, useUser, displayName } from '@/lib/db';

export default function DashboardPage() {
  const { user } = useUser();
  const { data: events } = useQuery(getEvents, demo.events);
  const { data: clubs } = useQuery(getClubs, demo.clubs);
  const { data: issues } = useQuery(getIssues, demo.issues);
  const { data: skills } = useQuery(getSkills, demo.skills);
  const { data: myClubs } = useQuery(getMyClubIds, new Set<string>(), [user?.id]);

  // Computed after mount: the current time must not be baked in at prerender.
  const [today, setToday] = useState<{ date: string; greeting: string } | null>(null);
  useEffect(() => {
    const now = new Date();
    const h = now.getHours();
    setToday({
      date: now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }),
      greeting: h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening',
    });
  }, []);

  const openIssues = issues.filter(i => i.status !== 'Resolved').length;
  const stats = [
    { label: user ? 'My Clubs' : 'Clubs', value: user ? myClubs.size : clubs.length, icon: Users, color: 'text-blue-600 bg-blue-50' },
    { label: "Today's Events", value: events.length, icon: Calendar, color: 'text-emerald-600 bg-emerald-50' },
    { label: 'Skills', value: skills.length, icon: Award, color: 'text-purple-600 bg-purple-50' },
    { label: 'Open Issues', value: openIssues, icon: Flag, color: 'text-orange-600 bg-orange-50' },
  ];

  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">
              {today?.greeting ?? 'Welcome'}, {displayName(user)} 👋
            </h1>
            <p className="text-slate-500 mt-1 h-6">{today?.date}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/voice" className="inline-flex items-center px-3 py-2 border border-slate-300 shadow-sm text-sm font-medium rounded-lg text-slate-700 bg-white hover:bg-slate-50">
              <AlertCircle className="h-4 w-4 mr-2" /> Report Issue
            </Link>
            <Link href="/clubs" className="inline-flex items-center px-3 py-2 shadow-sm text-sm font-medium rounded-lg text-white bg-blue-600 hover:bg-blue-700">
              <Plus className="h-4 w-4 mr-2" /> Join Club
            </Link>
          </div>
        </div>

        {!user && (
          <div className="bg-blue-50 border border-blue-100 text-blue-800 rounded-xl px-4 py-3 text-sm">
            <Link href="/login" className="font-semibold underline">Sign in</Link> to join clubs, report issues and vote.
          </div>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className={`inline-flex p-2 rounded-lg ${color}`}><Icon className="h-5 w-5" /></div>
              <p className="text-3xl font-bold text-slate-900 mt-3">{value}</p>
              <p className="text-sm text-slate-500">{label}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <section className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
              <h2 className="font-bold text-slate-900">Your Campus Today</h2>
              <Link href="/clubs" className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center">
                View all <ArrowRight className="h-4 w-4 ml-1" />
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {events.slice(0, 4).map(event => (
                <div key={event.id} className="p-5 hover:bg-slate-50 transition-colors flex gap-4">
                  <div className="bg-blue-50 rounded-lg w-12 h-12 flex items-center justify-center text-2xl shrink-0">{event.icon}</div>
                  <div>
                    <h3 className="font-bold text-slate-900">{event.name}</h3>
                    <p className="text-sm text-slate-500 mt-0.5">{event.time} • {event.location}</p>
                    <span className="mt-2 text-xs font-medium bg-slate-100 text-slate-600 inline-block px-2 py-0.5 rounded">{event.club}</span>
                  </div>
                </div>
              ))}
              {events.length === 0 && <div className="p-6 text-center text-slate-500">No events scheduled for today.</div>}
            </div>
          </section>

          <section className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
              <h2 className="font-bold text-slate-900">Recent Issues</h2>
              <Link href="/voice" className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center">
                Campus Voice <ArrowRight className="h-4 w-4 ml-1" />
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {issues.slice(0, 4).map(issue => (
                <div key={issue.id} className="p-5">
                  <div className="flex justify-between items-start gap-3 mb-2">
                    <h3 className="font-bold text-slate-900 text-sm">{issue.title}</h3>
                    <span className={`text-xs px-2 py-1 rounded-full font-medium shrink-0 ${
                      issue.status === 'Resolved' ? 'bg-emerald-100 text-emerald-700' :
                      issue.status === 'In Progress' ? 'bg-blue-100 text-blue-700' :
                      'bg-orange-100 text-orange-700'
                    }`}>{issue.status}</span>
                  </div>
                  <div className="flex items-center text-xs text-slate-500 gap-4">
                    <span className="flex items-center"><ThumbsUp className="h-3 w-3 mr-1" /> {issue.upvotes}</span>
                    <span>{issue.category}</span>
                  </div>
                </div>
              ))}
              {issues.length === 0 && <div className="p-6 text-center text-slate-500">No recent issues reported.</div>}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
