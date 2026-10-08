'use client';

import { skills as demoSkills } from '@/lib/data';
import { getSkills, useQuery, useUser, displayName } from '@/lib/db';
import { User, Mail, MapPin, Calendar, Award, Code, Activity, Edit3, Settings } from 'lucide-react';
import Link from 'next/link';

export default function ProfilePage() {
  const { data: skills } = useQuery(getSkills, demoSkills);
  const { user } = useUser();

  const recentActivity = [
    { id: 1, type: 'issue', title: 'Reported an issue: "Wi-Fi down in Library"', date: '2 days ago', color: 'text-red-500', bg: 'bg-red-50' },
    { id: 2, type: 'club', title: 'Joined the Robotics Club', date: '1 week ago', color: 'text-blue-500', bg: 'bg-blue-50' },
    { id: 3, type: 'skill', title: 'Added new skill: "React.js" (Intermediate)', date: '2 weeks ago', color: 'text-emerald-500', bg: 'bg-emerald-50' },
    { id: 4, type: 'opportunity', title: 'Applied for "Frontend Developer Internship"', date: '1 month ago', color: 'text-purple-500', bg: 'bg-purple-50' },
  ];

  return (
    <div className="flex-1">

      <div className="px-4 py-8 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto space-y-8">
          
          {/* Profile Header */}
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-r from-blue-600 to-indigo-600"></div>
            
            <div className="relative flex flex-col md:flex-row gap-6 items-start md:items-end mt-12">
              <div className="w-32 h-32 bg-white rounded-full p-2 shadow-lg border border-slate-100 flex-shrink-0">
                <div className="w-full h-full bg-slate-200 rounded-full flex items-center justify-center text-4xl font-bold text-slate-500">
                  TS
                </div>
              </div>
              
              <div className="flex-1 pb-2">
                <h1 className="text-3xl font-bold text-slate-900 mb-1">{user?.user_metadata?.full_name || displayName(user)}</h1>
                <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600">
                  <span className="flex items-center gap-1"><Mail className="w-4 h-4" /> {user?.email ?? "Not signed in"}</span>
                  <span className="flex items-center gap-1"><MapPin className="w-4 h-4" /> PICT Pune</span>
                  <span className="flex items-center gap-1"><Calendar className="w-4 h-4" /> SE (Second Year)</span>
                </div>
              </div>
              
              <div className="flex gap-2 w-full md:w-auto">
                <button className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-medium transition-colors">
                  <Settings className="w-4 h-4" /> Settings
                </button>
                <button className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors">
                  <Edit3 className="w-4 h-4" /> Edit Profile
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {/* Stats */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex flex-col items-center justify-center text-center">
              <span className="text-3xl font-black text-blue-600 mb-1">{skills.length}</span>
              <span className="text-sm font-medium text-slate-500 uppercase tracking-wider">Skills</span>
            </div>
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex flex-col items-center justify-center text-center">
              <span className="text-3xl font-black text-emerald-600 mb-1">3</span>
              <span className="text-sm font-medium text-slate-500 uppercase tracking-wider">Clubs Joined</span>
            </div>
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex flex-col items-center justify-center text-center">
              <span className="text-3xl font-black text-orange-600 mb-1">5</span>
              <span className="text-sm font-medium text-slate-500 uppercase tracking-wider">Issues Raised</span>
            </div>
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex flex-col items-center justify-center text-center">
              <span className="text-3xl font-black text-purple-600 mb-1">12</span>
              <span className="text-sm font-medium text-slate-500 uppercase tracking-wider">Opps Applied</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Skills */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
              <h2 className="text-xl font-bold mb-6 flex items-center gap-2 text-slate-800">
                <Code className="w-5 h-5 text-blue-600" /> Technical Skills
              </h2>
              <div className="flex flex-wrap gap-2">
                {skills.map(skill => (
                  <span key={skill.id} className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 flex items-center gap-2">
                    {skill.name}
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                    <span className="text-xs text-slate-400">{skill.level}</span>
                  </span>
                ))}
              </div>
            </div>

            {/* Timeline */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
              <h2 className="text-xl font-bold mb-6 flex items-center gap-2 text-slate-800">
                <Activity className="w-5 h-5 text-emerald-600" /> Recent Activity
              </h2>
              <div className="space-y-6">
                {recentActivity.map((activity, index) => (
                  <div key={activity.id} className="relative flex gap-4 pb-6 last:pb-0">
                    {index !== recentActivity.length - 1 && (
                      <div className="absolute left-[11px] top-6 bottom-0 w-0.5 bg-slate-100"></div>
                    )}
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center z-10 flex-shrink-0 ${activity.bg} ${activity.color} ring-4 ring-white`}>
                      <div className="w-2 h-2 rounded-full bg-current"></div>
                    </div>
                    <div>
                      <p className="text-slate-800 font-medium">{activity.title}</p>
                      <p className="text-xs text-slate-500 mt-1">{activity.date}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
